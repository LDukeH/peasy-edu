import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  CuaMinh,
  CurrentUser,
  Roles,
} from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  CalculateMonthDto,
  MonthlyCalculationResultDto,
} from './dto/calculate-month.dto.js';
import {
  AdjustInvoiceDto,
  CancelInvoiceDto,
  IssueInvoiceDto,
} from './dto/invoice-action.dto.js';
import {
  InvoiceDetailDto,
  InvoiceListResponseDto,
  ListInvoicesQueryDto,
} from './dto/invoice.dto.js';
import { BillingCalculationService } from './billing-calculation.service.js';
import { InvoicesService } from './invoices.service.js';

const ID_PHIEU_HOC_PHI = {
  name: 'id',
  type: Number,
  description: 'ID phiếu học phí (số nguyên dương)',
  example: 41,
};
const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};
const CHI_QUAN_LY = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò QUAN_LY (kế toán)',
};
const KHONG_TIM_THAY_PHIEU = {
  type: ErrorResponseDto,
  description: 'Không tìm thấy phiếu học phí',
};

/**
 * Tính học phí & thù lao tháng, phiếu học phí HP-YYMM-xxxx (Mục 4.2.17, 6.7, sơ đồ B4).
 * Bảng 9 "Phiếu học phí, thanh toán": QUAN_LY (gộp Kế toán) ✔, DIEU_PHOI Xem, PHU_HUYNH Của mình.
 */
@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(
    private readonly calculationService: BillingCalculationService,
    private readonly invoicesService: InvoicesService,
  ) {}

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Tính học phí & thù lao tháng (idempotent)',
    description:
      'Nút "Tính học phí & thù lao tháng" (Mục 6.7). Thứ tự: (1) chuyển các xác nhận buổi DA_DIEN_RA quá 48 giờ phụ huynh chưa phản hồi sang TU_DONG_XAC_NHAN; (2) chỉ lấy buổi có xác nhận DA_XAC_NHAN / TU_DONG_XAC_NHAN, chưa thuộc phiếu/bảng nào, thuộc kyThang theo giờ Asia/Ho_Chi_Minh; (3) lập hoặc tính lại PhieuHocPhi theo người thanh toán (@@unique nguoiThanhToanId + kyThang) và BangThuLao theo gia sư thực dạy (@@unique giaSuId + kyThang), ghi snapshot đơn giá/thù lao và hệ số Bảng 18. Phiếu/bảng đang NHAP được tính lại, ghi đè chi tiết nhưng giữ khoản điều chỉnh, khấu trừ; phiếu đã phát hành trở đi hoặc DA_HUY và bảng DA_CHOT / DA_CHI_TRA bị khóa, bỏ qua. Bấm lại nhiều lần không sinh phiếu trùng. Phiếu mới có hanThanhToan = ngày 10 của tháng sau kỳ.',
  })
  @ApiOkResponse({ type: MonthlyCalculationResultDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'kyThang sai định dạng YYYY-MM hoặc là tháng trong tương lai',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Tính lại làm tongTien của phiếu NHAP hoặc thucNhan của bảng NHAP bị âm (điều chỉnh/khấu trừ đã nhập lớn hơn số tiền mới). Không ghi gì; message nêu mã phiếu/bảng cần sửa điều chỉnh trước khi tính lại',
  })
  calculate(
    @Body() dto: CalculateMonthDto,
    @CurrentUser() user: AuthUser,
  ): Promise<MonthlyCalculationResultDto> {
    return this.calculationService.calculate(dto, user);
  }

  @Get('invoices')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách phiếu học phí',
    description:
      'Phân trang, lọc theo kỳ, trạng thái, người thanh toán, từ khóa; sắp xếp kỳ mới nhất trước. QUAN_LY và DIEU_PHOI xem tất cả. PHU_HUYNH chỉ xem phiếu của người thanh toán thuộc mình (chính phụ huynh hoặc học viên của mình) và chỉ phiếu đã từng phát hành (không thấy NHAP, không thấy phiếu bị hủy khi còn nháp); tham số nguoiThanhToanId bị bỏ qua. tongHop cộng dồn trên mọi trang.',
  })
  @ApiOkResponse({ type: InvoiceListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc hoặc phân trang không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Vai trò không có quyền xem phiếu học phí (GIA_SU)',
  })
  findAll(
    @Query() query: ListInvoicesQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<InvoiceListResponseDto> {
    return this.invoicesService.findAll(query, user);
  }

  @Get('invoices/:id')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @CuaMinh('PHIEU_HOC_PHI')
  @ApiCookieAuth()
  @ApiParam(ID_PHIEU_HOC_PHI)
  @ApiOperation({
    summary: 'Chi tiết một phiếu học phí',
    description:
      'Trả thông tin phiếu, chi tiết theo lớp – học viên (số buổi có mặt / vắng không phép / không tính phí, đơn giá, thành tiền, từng buổi kèm snapshot đơn giá và hệ số) và các phiếu thu. PHU_HUYNH chỉ xem phiếu của mình đã từng phát hành; phiếu NHAP hoặc không thuộc mình (kể cả ID không tồn tại) đều nhận 403 để chống dò dữ liệu.',
  })
  @ApiOkResponse({ type: InvoiceDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò, hoặc PHU_HUYNH xem phiếu không thuộc mình / phiếu NHAP (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy phiếu học phí (QUAN_LY / DIEU_PHOI)',
  })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    return this.invoicesService.findOne(id, user);
  }

  @Patch('invoices/:id/adjustment')
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_PHIEU_HOC_PHI)
  @ApiOperation({
    summary: 'Điều chỉnh phiếu học phí nháp (giảm trừ / truy thu kèm lý do)',
    description:
      'Chỉ khi phiếu NHAP. Ghi đè dieuChinh + lyDoDieuChinh rồi tính lại tongTien = Σ thành tiền lớp + dieuChinh và conNo; dieuChinh = 0 thì xóa điều chỉnh (lưu null). Lần "Tính học phí" sau vẫn giữ khoản điều chỉnh này. Ghi nhật ký thay đổi. MVP: QUAN_LY gộp chủ trung tâm nên không có bước duyệt giảm trừ vượt ngưỡng.',
  })
  @ApiOkResponse({ type: InvoiceDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; thiếu lyDoDieuChinh khi dieuChinh khác 0; tongTien sau điều chỉnh bị âm',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_PHIEU)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Phiếu không ở trạng thái NHAP',
  })
  adjust(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustInvoiceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    return this.invoicesService.adjust(id, dto, user);
  }

  @Post('invoices/:id/issue')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_PHIEU_HOC_PHI)
  @ApiOperation({
    summary: 'Phát hành phiếu học phí (NHAP → DA_PHAT_HANH)',
    description:
      'Kế toán rà soát rồi phát hành (Mục 6.7, ngày 3). Ghi thoiDiemPhatHanh, tùy chọn đổi hanThanhToan; từ đây phiếu và các buổi trong phiếu bị khóa (không tính lại, không sửa điều chỉnh), phụ huynh bắt đầu thấy phiếu. Body có thể rỗng. Ghi nhật ký thay đổi.',
  })
  @ApiOkResponse({ type: InvoiceDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc hanThanhToan không hợp lệ (sai định dạng, trước hôm nay)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_PHIEU)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Phiếu không ở trạng thái NHAP, hoặc tongTien bằng 0',
  })
  issue(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: IssueInvoiceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    return this.invoicesService.issue(id, dto, user);
  }

  @Post('invoices/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_PHIEU_HOC_PHI)
  @ApiOperation({
    summary: 'Hủy phiếu học phí (→ DA_HUY)',
    description:
      'Theo sơ đồ B4: hủy được phiếu NHAP, hoặc phiếu DA_PHAT_HANH chưa có phiếu thu HOP_LE. Ghi thoiDiemHuy, lyDoHuy và nhật ký thay đổi. Phiếu đã hủy vẫn giữ chỗ kỳ đó của người thanh toán (@@unique) và giữ các buổi đã gắn: lần "Tính học phí" sau bỏ qua; khoản cần thu lại đưa vào điều chỉnh phiếu kỳ sau (Mục A4: sai lệch sau chốt).',
  })
  @ApiOkResponse({ type: InvoiceDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID không hợp lệ hoặc thiếu lyDoHuy',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_PHIEU)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Phiếu đã DA_HUY, đã có phiếu thu HOP_LE, hoặc ở trạng thái không hủy được (THANH_TOAN_MOT_PHAN / DA_THANH_TOAN / QUA_HAN)',
  })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelInvoiceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    return this.invoicesService.cancel(id, dto, user);
  }
}
