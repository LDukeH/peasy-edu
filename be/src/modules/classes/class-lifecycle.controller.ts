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
import { ClassLifecycleService } from './class-lifecycle.service.js';
import {
  ClosurePreviewDto,
  ClosurePreviewQueryDto,
  CloseClassDto,
  CloseClassResponseDto,
  PauseClassDto,
  PauseClassResponseDto,
  PausePreviewDto,
  PausePreviewQueryDto,
  ResumeClassDto,
  ResumeClassResponseDto,
} from './dto/class-lifecycle.dto.js';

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
const KHONG_TIM_THAY = {
  type: ErrorResponseDto,
  description: 'Không tìm thấy lớp học',
};
const CHI_DIEU_PHOI = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò DIEU_PHOI',
};
const XEM_TRUOC = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò QUAN_LY hoặc DIEU_PHOI',
};

/**
 * Vòng đời lớp sau học thử (BL-01, sơ đồ B2): tạm dừng ≤ 30 ngày, học lại, kết thúc hoặc hủy kèm quyết toán.
 * Bảng 9 "Lớp học": DIEU_PHOI thao tác, QUAN_LY chỉ xem bản xem trước.
 */
@ApiTags('Classes')
@Controller('classes')
export class ClassLifecycleController {
  constructor(private readonly lifecycleService: ClassLifecycleService) {}

  @Get(':id/pause-preview')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Xem trước tạm dừng lớp: số ngày và các buổi sẽ bị hủy',
    description:
      'Không ghi dữ liệu. Lớp phải ở DANG_HOC. Kiểm tra tuNgay không trước hôm nay và ngayHocLai − tuNgay trong 1..lop_tam_dung_toi_da_ngay (mặc định 30). buoiSeHuy gồm buổi THUONG/HOC_BU còn CHUA_DIEN_RA, chưa bắt đầu, từ tuNgay trở đi; cờ trongThoiGianTamDung phân biệt buổi trong khoảng tạm dừng với buổi sau ngày học lại đã sinh sẵn.',
  })
  @ApiOkResponse({ type: PausePreviewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Ngày sai định dạng, tuNgay trước hôm nay, ngayHocLai không sau tuNgay hoặc vượt số ngày tối đa',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(XEM_TRUOC)
  @ApiNotFoundResponse(KHONG_TIM_THAY)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lớp không ở trạng thái DANG_HOC',
  })
  previewPause(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: PausePreviewQueryDto,
  ): Promise<PausePreviewDto> {
    return this.lifecycleService.previewPause(id, query);
  }

  @Post(':id/pause')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Tạm dừng lớp (DANG_HOC → TAM_DUNG)',
    description:
      'Quy tắc như pause-preview. Trong một giao dịch: chuyển các buổi trong buoiSeHuy sang HUY (không tính học phí, không thù lao), LopHoc → TAM_DUNG, lưu lyDoTamDungHoacHuy, ghi nhật ký kèm nhomLyDo/tuNgay/ngayHocLaiDuKien. Buổi trước tuNgay giữ nguyên, gia sư vẫn điểm danh được. Thông tin đợt tạm dừng hiện ở GET /classes/:id (trường tamDung).',
  })
  @ApiOkResponse({ type: PauseClassResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu không hợp lệ: thiếu lyDo/nhomLyDo, tuNgay trước hôm nay, ngayHocLai không sau tuNgay hoặc vượt số ngày tối đa',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse(KHONG_TIM_THAY)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lớp không ở trạng thái DANG_HOC',
  })
  pause(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PauseClassDto,
    @CurrentUser() user: AuthUser,
  ): Promise<PauseClassResponseDto> {
    return this.lifecycleService.pause(id, dto, user);
  }

  @Post(':id/resume')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Học lại sau tạm dừng (TAM_DUNG → DANG_HOC)',
    description:
      'Dùng khi học viên quay lại hoặc phụ huynh đã thanh toán nợ. ngayHocLai không trước hôm nay (bỏ trường = hôm nay). Xóa lyDoTamDungHoacHuy, ghi nhật ký. Không tự sinh buổi: khi coTheSinhBuoi = true, FE gọi tiếp POST /classes/:id/schedules/generate với tuNgay = ngayHocLai (buổi THUONG đã hủy lúc tạm dừng được kích hoạt lại, có kiểm tra trùng lịch S05).',
  })
  @ApiOkResponse({ type: ResumeClassResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ngayHocLai sai định dạng hoặc trước hôm nay; ghiChu rỗng/quá 500 ký tự',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse(KHONG_TIM_THAY)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lớp không ở trạng thái TAM_DUNG',
  })
  resume(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResumeClassDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ResumeClassResponseDto> {
    return this.lifecycleService.resume(id, dto, user);
  }

  @Get(':id/closure-preview')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Xem trước kết thúc/hủy lớp: quyết toán đến buổi cuối',
    description:
      'Không ghi dữ liệu, xem được ở mọi trạng thái (loaiDongDuocPhep rỗng nếu không đóng được). Gom buổi bắt đầu trước hết ngayHocCuoi theo 6 nhóm Bảng 18 với học phí tạm tính từ điểm danh chưa vào phiếu đã phát hành (học viên nghỉ không phép chưa có điểm danh: tính mọi ghi danh hiệu lực × 50%). buoiSeHuy: buổi CHUA_DIEN_RA chưa bắt đầu sau ngayHocCuoi. buoiChuaChot và lyDoKhongTheDong nêu điều chặn đóng lớp.',
  })
  @ApiOkResponse({ type: ClosurePreviewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ngayHocCuoi sai định dạng hoặc sau max(hôm nay, ngayHocCuoiGoiY)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(XEM_TRUOC)
  @ApiNotFoundResponse(KHONG_TIM_THAY)
  previewClosure(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: ClosurePreviewQueryDto,
  ): Promise<ClosurePreviewDto> {
    return this.lifecycleService.previewClosure(id, query);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Kết thúc hoặc hủy lớp (DANG_HOC → KET_THUC/HUY, TAM_DUNG → HUY)',
    description:
      'Quy tắc như closure-preview; bị chặn 409 khi coTheDong = false. Trong một giao dịch: buổi trong buoiSeHuy → HUY; GhiDanh DANG_HOC → DA_ROI với hieuLucDenNgay = ngayHocCuoi + 1 (khoảng nửa mở, buổi ngày cuối vẫn tính tiền); PhanCong và lịch cố định còn hiệu lực đóng cùng mốc (PhanCong ghi lyDoKetThuc), lịch cố định có hiệu lực từ sau mốc và chưa phát sinh buổi bị xóa; lớp đã đóng không còn phanCongHienTai/lichCoDinhHienTai; LopHoc lưu lyDoTamDungHoacHuy; ghi nhật ký kèm nhomLyDo, ngayHocCuoi, tongHocPhi. Không đổi trạng thái YeuCau. Phiếu học phí/bảng thù lao tháng vẫn lập qua POST /billing/calculate.',
  })
  @ApiOkResponse({ type: CloseClassResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu không hợp lệ: nhomLyDo không khớp loai, thiếu lyDo, ngayHocCuoi sai định dạng hoặc quá muộn',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse(KHONG_TIM_THAY)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Trạng thái lớp không cho phép loai đã chọn, còn buổi chưa chốt đến ngày học cuối, hoặc có buổi đã tính tiền sau ngày học cuối',
  })
  close(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CloseClassDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CloseClassResponseDto> {
    return this.lifecycleService.close(id, dto, user);
  }
}
