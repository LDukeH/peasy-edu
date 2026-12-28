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
import {
  CuaMinh,
  CurrentUser,
  Roles,
} from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ClassesService } from './classes.service.js';
import {
  ClassDetailDto,
  ClassListResponseDto,
  ListClassesQueryDto,
} from './dto/class.dto.js';
import {
  CreateClassDto,
  CreateClassResponseDto,
} from './dto/create-class.dto.js';
import { ScheduleConflictErrorDto } from './dto/schedule-conflict.dto.js';
import {
  SubmitTrialFeedbackDto,
  TrialParentFeedbackDto,
} from './dto/trial-feedback.dto.js';
import {
  RecordTrialResultDto,
  TrialResultResponseDto,
} from './dto/trial-result.dto.js';

const ID_LOP_HOC = {
  name: 'id',
  type: Number,
  description: 'ID lớp học (số nguyên dương)',
  example: 12,
};
const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};

/**
 * Quản lý lớp học: mở lớp học thử/chính thức, danh sách, chi tiết và ghi nhận kết quả học thử (Mục 6.4).
 * Bảng 9 "Lớp học, lịch cố định": QUAN_LY Xem, DIEU_PHOI ✔, GIA_SU Của mình, PHU_HUYNH Của mình.
 */
@ApiTags('Classes')
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Tạo lớp học mới (học thử hoặc chính thức) từ yêu cầu đã ghép gia sư',
    description:
      'Yêu cầu gốc phải ở trạng thái DANG_HOC_THU (sau khi gia sư NHAN lời mời ở W3-C1) và chưa có lớp đang mở (HOC_THU/DANG_HOC). Tạo nguyên tử LopHoc (mã LPxxxxx), GhiDanh + GiaGhiDanh (cùng mức hocPhiMoiBuoi cho mọi học viên trong yêu cầu), PhanCong (CHINH) thỏa bất biến thuLaoMoiBuoi <= hocPhiMoiBuoi * soHocVien. Khi loaiTao = HOC_THU (mặc định): bắt buộc buoiHocThu, tạo kèm 1 BuoiHoc (loai = HOC_THU) sau khi kiểm tra trùng lịch S05 (409) và đệm di chuyển < 30 phút (canhBao); yêu cầu giữ DANG_HOC_THU. Khi loaiTao = CHINH_THUC: không gửi buoiHocThu, mở thẳng LopHoc ở DANG_HOC và chuyển YeuCau sang THANH_CONG. Bắt buộc có diaDiem khi TAI_NHA và urlHocOnline khi ONLINE.',
  })
  @ApiCreatedResponse({ type: CreateClassResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu không hợp lệ, thiếu diaDiem/urlHocOnline theo hình thức, thiếu/thừa buoiHocThu theo loaiTao, thoiLuongPhut kế thừa từ yêu cầu gốc nằm ngoài [60, 90, 120, 150, 180], hoặc vi phạm thuLaoMoiBuoi <= tổng học phí',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy yêu cầu gốc hoặc gia sư',
  })
  @ApiConflictResponse({
    type: ScheduleConflictErrorDto,
    description:
      'Yêu cầu không ở DANG_HOC_THU / đã có lớp mở / gia sư không khớp đề xuất đã NHAN (TRANG_THAI_KHONG_HOP_LE); hoặc buổi học thử bị trùng lịch gia sư/học viên S05 (LICH_TRUNG / LICH_TRUNG_DB)',
  })
  create(
    @Body() dto: CreateClassDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CreateClassResponseDto> {
    return this.classesService.create(dto, user);
  }

  @Get()
  @Roles(
    VaiTro.QUAN_LY,
    VaiTro.DIEU_PHOI,
    VaiTro.GIA_SU,
    VaiTro.PHU_HUYNH,
  )
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách lớp học',
    description:
      'Phân trang và lọc theo trạng thái, môn học, yêu cầu, gia sư, học viên, từ khóa. QUAN_LY và DIEU_PHOI xem tất cả; GIA_SU chỉ xem các lớp được phân công; PHU_HUYNH chỉ xem các lớp có học viên thuộc quyền sở hữu. Trường hocPhiMoiBuoi trả null với GIA_SU; thuLaoMoiBuoi trả null với PHU_HUYNH.',
  })
  @ApiOkResponse({ type: ClassListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc hoặc phân trang không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Vai trò không có quyền xem danh sách lớp học',
  })
  findAll(
    @Query() query: ListClassesQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ClassListResponseDto> {
    return this.classesService.findAll(query, user);
  }

  @Get(':id')
  @Roles(
    VaiTro.QUAN_LY,
    VaiTro.DIEU_PHOI,
    VaiTro.GIA_SU,
    VaiTro.PHU_HUYNH,
  )
  @CuaMinh('LOP_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Chi tiết một lớp học',
    description:
      'Trả thông tin lớp, phân công hiện hành, danh sách ghi danh + học phí hiện hành, lịch cố định đang hiệu lực và buổi học thử (nếu có). GIA_SU/PHU_HUYNH chỉ xem lớp của mình (nhận 403 cả khi ID không tồn tại để chống dò dữ liệu). Ẩn chéo đơn giá: GIA_SU nhận hocPhiMoiBuoi = null; PHU_HUYNH nhận thuLaoMoiBuoi = null.',
  })
  @ApiOkResponse({ type: ClassDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc lớp không thuộc GIA_SU/PHU_HUYNH đang đăng nhập (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lớp học (QUAN_LY / DIEU_PHOI)',
  })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<ClassDetailDto> {
    return this.classesService.findOne(id, user);
  }

  @Post(':id/trial-feedback')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.PHU_HUYNH)
  @CuaMinh('LOP_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Phụ huynh gửi phản hồi sau buổi học thử (ĐẠT / KHÔNG ĐẠT)',
    description:
      'Chỉ áp dụng khi lớp ở trạng thái HOC_THU, buổi HOC_THU đã DA_DIEN_RA và điều phối chưa chốt kết quả (ketQuaHocThu = null). Lưu append-only vào NhatKyThayDoi để điều phối xem và chốt kết quả; cho phép phụ huynh cập nhật lại miễn chưa chốt. KHONG_DAT bắt buộc lyDo (1–500 ký tự); DAT cho phép ghiChu tùy chọn (tối đa 500 ký tự).',
  })
  @ApiOkResponse({ type: TrialParentFeedbackDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; KHONG_DAT thiếu lyDo hoặc gửi kèm ghiChu; DAT gửi kèm lyDo',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Không phải vai trò PHU_HUYNH hoặc lớp không thuộc phụ huynh đang đăng nhập',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lớp học hoặc buổi học thử',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Lớp không ở HOC_THU, buổi học thử chưa DA_DIEN_RA hoặc điều phối đã chốt kết quả',
  })
  submitTrialFeedback(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitTrialFeedbackDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TrialParentFeedbackDto> {
    return this.classesService.submitTrialFeedback(id, dto, user);
  }

  @Post(':id/trial-result')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Ghi nhận kết quả buổi học thử (ĐẠT / KHÔNG ĐẠT)',
    description:
      'Chỉ áp dụng khi lớp ở trạng thái HOC_THU và buổi HOC_THU chưa có kết quả. DAT: cập nhật BuoiHoc.ketQuaHocThu = DAT (100% học phí, 100% thù lao), chuyển LopHoc → DANG_HOC (tùy chọn cập nhật ngayBatDau theo ngayBatDauChinhThuc) và YeuCau → THANH_CONG. KHONG_DAT: bắt buộc lyDo, cập nhật ketQuaHocThu = KHONG_DAT (0% học phí, 50% thù lao), chuyển LopHoc → HUY (lưu lyDoTamDungHoacHuy) và đưa YeuCau về DANG_TIM_GS để ghép gia sư khác. Ghi nhật ký thay đổi.',
  })
  @ApiOkResponse({ type: TrialResultResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; KHONG_DAT thiếu lyDo hoặc gửi kèm ngayBatDauChinhThuc; DAT gửi kèm lyDo',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lớp học hoặc buổi học thử',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Lớp không ở trạng thái HOC_THU hoặc buổi học thử đã được ghi nhận kết quả trước đó',
  })
  recordTrialResult(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordTrialResultDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TrialResultResponseDto> {
    return this.classesService.recordTrialResult(id, dto, user);
  }
}
