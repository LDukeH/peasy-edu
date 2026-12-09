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
  AdjustPayrollDto,
  ListPayrollsQueryDto,
  PayPayrollDto,
  PayrollDetailDto,
  PayrollListResponseDto,
} from './dto/payroll.dto.js';
import { PayrollsService } from './payrolls.service.js';

const ID_BANG_THU_LAO = {
  name: 'id',
  type: Number,
  description: 'ID bảng thù lao (số nguyên dương)',
  example: 9,
};
const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};
const CHI_QUAN_LY = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò QUAN_LY (kế toán)',
};
const KHONG_TIM_THAY_BANG = {
  type: ErrorResponseDto,
  description: 'Không tìm thấy bảng thù lao',
};

/**
 * Bảng thù lao gia sư TL-YYMM-xxxx (Mục 4.2.19, 6.7, sơ đồ B4). Bảng được lập/tính lại bởi POST /billing/calculate.
 * Bảng 9 "Bảng thù lao gia sư": QUAN_LY (gộp Kế toán + Chủ TT duyệt) ✔, DIEU_PHOI Xem, GIA_SU Của mình.
 */
@ApiTags('Payrolls')
@Controller('payrolls')
export class PayrollsController {
  constructor(private readonly payrollsService: PayrollsService) {}

  @Get()
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.GIA_SU)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách bảng thù lao',
    description:
      'Phân trang, lọc theo kỳ, trạng thái, gia sư, từ khóa; kỳ mới nhất trước. QUAN_LY và DIEU_PHOI xem tất cả. GIA_SU chỉ xem bảng của chính mình, kể cả bảng NHAP để đối chiếu và phản hồi sai lệch trước khi chốt (Mục 6.7); tham số giaSuId bị bỏ qua.',
  })
  @ApiOkResponse({ type: PayrollListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc hoặc phân trang không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Vai trò không có quyền xem bảng thù lao (PHU_HUYNH)',
  })
  findAll(
    @Query() query: ListPayrollsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PayrollListResponseDto> {
    return this.payrollsService.findAll(query, user);
  }

  @Get(':id')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.GIA_SU)
  @CuaMinh('BANG_THU_LAO')
  @ApiCookieAuth()
  @ApiParam(ID_BANG_THU_LAO)
  @ApiOperation({
    summary: 'Chi tiết một bảng thù lao (bảng kê từng buổi)',
    description:
      'Trả số buổi đã dạy, buổi học viên nghỉ không phép, buổi học thử không đạt, từng buổi kèm thuLaoSnapshot, hệ số và thành tiền; điều chỉnh, khấu trừ, thực nhận và thông tin chi trả. GIA_SU chỉ xem bảng của mình (nhận 403 cả khi ID không tồn tại để chống dò dữ liệu).',
  })
  @ApiOkResponse({ type: PayrollDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc bảng không thuộc GIA_SU đang đăng nhập (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy bảng thù lao (QUAN_LY / DIEU_PHOI)',
  })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<PayrollDetailDto> {
    return this.payrollsService.findOne(id, user);
  }

  @Patch(':id/adjustment')
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_BANG_THU_LAO)
  @ApiOperation({
    summary: 'Điều chỉnh / khấu trừ bảng thù lao nháp',
    description:
      'Chỉ khi bảng NHAP. Ghi đè dieuChinh + lyDoDieuChinh (0 = bỏ), cập nhật khauTru nếu có gửi, rồi tính lại thucNhan = tongThuLao + dieuChinh − khauTru. Lần "Tính học phí & thù lao" sau vẫn giữ các khoản này. Ghi nhật ký thay đổi. MVP: QUAN_LY gộp chủ trung tâm nên điều chỉnh không cần bước duyệt riêng.',
  })
  @ApiOkResponse({ type: PayrollDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; thiếu lyDoDieuChinh khi dieuChinh khác 0; thucNhan sau điều chỉnh bị âm',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_BANG)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Bảng không ở trạng thái NHAP',
  })
  adjust(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustPayrollDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PayrollDetailDto> {
    return this.payrollsService.adjust(id, dto, user);
  }

  @Post(':id/finalize')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_BANG_THU_LAO)
  @ApiOperation({
    summary: 'Chốt bảng thù lao (NHAP → DA_CHOT)',
    description:
      'Kế toán chốt sau khi gia sư đối chiếu (Mục 6.7, ngày 3). Từ đây bảng và các buổi trong bảng bị khóa: không tính lại, không điều chỉnh. Không cần body. Ghi nhật ký thay đổi.',
  })
  @ApiOkResponse({ type: PayrollDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_BANG)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Bảng không ở trạng thái NHAP, hoặc thucNhan không lớn hơn 0',
  })
  finalize(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<PayrollDetailDto> {
    return this.payrollsService.finalize(id, user);
  }

  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.QUAN_LY)
  @ApiCookieAuth()
  @ApiParam(ID_BANG_THU_LAO)
  @ApiOperation({
    summary: 'Ghi nhận đã chi trả thù lao (DA_CHOT → DA_CHI_TRA)',
    description:
      'Chi trả bằng chuyển khoản (Mục 6.7, ngày 15). Ghi ngayChi, maGiaoDich, nguoiChi = nhân viên đang đăng nhập. Thù lao vẫn chi đủ dù phụ huynh còn nợ (rủi ro nợ do trung tâm chịu). Ghi nhật ký thay đổi.',
  })
  @ApiOkResponse({ type: PayrollDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID hoặc dữ liệu không hợp lệ; ngayChi ở tương lai',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_QUAN_LY)
  @ApiNotFoundResponse(KHONG_TIM_THAY_BANG)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Bảng không ở trạng thái DA_CHOT',
  })
  pay(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PayPayrollDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PayrollDetailDto> {
    return this.payrollsService.pay(id, dto, user);
  }
}
