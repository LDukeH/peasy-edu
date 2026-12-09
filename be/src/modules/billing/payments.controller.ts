import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  CancelPaymentDto,
  CreatePaymentDto,
  ListPaymentsQueryDto,
  PaymentListResponseDto,
  PaymentResultDto,
} from './dto/payment.dto.js';
import { PaymentsService } from './payments.service.js';

const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};
const CHI_QUAN_LY = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò QUAN_LY (kế toán)',
};

/**
 * Phiếu thu PTxxxxx – ghi nhận từng lần phụ huynh trả tiền (Mục 4.2.18, 6.7).
 * Bảng 9 "Phiếu học phí, thanh toán": QUAN_LY (gộp Kế toán) ✔, DIEU_PHOI Xem, PHU_HUYNH Của mình.
 */
@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Lập phiếu thu (ghi nhận thanh toán)',
    description:
      'Phiếu học phí phải ở DA_PHAT_HANH, THANH_TOAN_MOT_PHAN hoặc QUA_HAN. soTien > 0 và không vượt conNo hiện tại (MVP chưa ghi số dư trả trước nên không nhận trả thừa). Sinh mã PTxxxxx, người ghi nhận = nhân viên đang đăng nhập, rồi tính lại daThanhToan = Σ phiếu thu HOP_LE, conNo = tongTien − daThanhToan và trạng thái phiếu: thu đủ → DA_THANH_TOAN; thu một phần → THANH_TOAN_MOT_PHAN (vẫn QUA_HAN nếu đã qua hạn). Khóa dòng phiếu học phí khi ghi để hai lần thu đồng thời không vượt conNo. Ghi nhật ký thay đổi.',
  })
  @ApiCreatedResponse({ type: PaymentResultDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu không hợp lệ; thiếu maGiaoDich khi CHUYEN_KHOAN; ngayThanhToan ở tương lai hoặc trước ngày phát hành phiếu',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy phiếu học phí',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Phiếu học phí không ở trạng thái thu được (NHAP / DA_THANH_TOAN / DA_HUY) hoặc soTien vượt conNo hiện tại',
  })
  create(
    @Body() dto: CreatePaymentDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentResultDto> {
    return this.paymentsService.create(dto, user);
  }

  @Get()
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách phiếu thu (lịch sử thanh toán)',
    description:
      'Phân trang, lọc theo phiếu học phí, người thanh toán, phương thức, trạng thái, khoảng ngày thanh toán, từ khóa; mới nhất trước. QUAN_LY và DIEU_PHOI xem tất cả; PHU_HUYNH chỉ xem phiếu thu của người thanh toán thuộc mình (tham số nguoiThanhToanId bị bỏ qua).',
  })
  @ApiOkResponse({ type: PaymentListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Tham số lọc hoặc phân trang không hợp lệ (kể cả denNgay < tuNgay)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Vai trò không có quyền xem phiếu thu (GIA_SU)',
  })
  findAll(
    @Query() query: ListPaymentsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentListResponseDto> {
    return this.paymentsService.findAll(query, user);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID phiếu thu (số nguyên dương)',
    example: 57,
  })
  @ApiOperation({
    summary: 'Hủy phiếu thu ghi sai (HOP_LE → DA_HUY)',
    description:
      'Không xóa phiếu thu, chỉ hủy kèm lý do (Mục 4.2.18). Tính lại daThanhToan, conNo và trạng thái phiếu học phí (về DA_PHAT_HANH / THANH_TOAN_MOT_PHAN, hoặc QUA_HAN nếu đã qua hạn). Ghi nhật ký thay đổi.',
  })
  @ApiOkResponse({ type: PaymentResultDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID không hợp lệ hoặc thiếu lyDoHuy',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy phiếu thu',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Phiếu thu đã ở trạng thái DA_HUY',
  })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelPaymentDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentResultDto> {
    return this.paymentsService.cancel(id, dto, user);
  }
}
