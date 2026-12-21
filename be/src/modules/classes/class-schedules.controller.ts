import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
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
import { ClassSchedulesService } from './class-schedules.service.js';
import {
  ClassSchedulesResponseDto,
  GenerateSessionsDto,
  GenerateSessionsResponseDto,
  ListSchedulesQueryDto,
  ReplaceClassSchedulesDto,
  ReplaceSchedulesResponseDto,
} from './dto/fixed-schedule.dto.js';
import { ScheduleConflictErrorDto } from './dto/schedule-conflict.dto.js';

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
 * Lịch cố định hằng tuần và sinh buổi học 4 tuần của lớp (Mục 6.5, S05).
 * Quy ước thu theo chuẩn ISO: 1 = Thứ Hai … 6 = Thứ Bảy, 7 = Chủ nhật (đồng bộ LichRanh).
 */
@ApiTags('Class Schedules')
@Controller('classes')
export class ClassSchedulesController {
  constructor(
    private readonly classSchedulesService: ClassSchedulesService,
  ) {}

  @Get(':id/schedules')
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
    summary: 'Xem lịch cố định hằng tuần của lớp',
    description:
      'Mặc định chỉ trả các dòng lịch cố định đang hiệu lực (hieuLucDenNgay = null), lớp KET_THUC/HUY trả rỗng; truyền baoGomLichSu=true để xem thêm lịch sử lịch cũ. GIA_SU/PHU_HUYNH chỉ xem lớp của mình (nhận 403 cả khi ID không tồn tại).',
  })
  @ApiOkResponse({ type: ClassSchedulesResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID hoặc tham số truy vấn không hợp lệ',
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
  findSchedules(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: ListSchedulesQueryDto,
  ): Promise<ClassSchedulesResponseDto> {
    return this.classSchedulesService.findSchedules(id, query);
  }

  @Put(':id/schedules')
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Thiết lập hoặc thay thế nguyên bộ lịch cố định hằng tuần',
    description:
      'Thay toàn bộ bộ lịch cố định đang hiệu lực từ hieuLucTuNgay (múi giờ Asia/Ho_Chi_Minh). Số phần tử lichHoc phải khớp soBuoiMoiTuan của lớp, thời lượng từng khung khớp thoiLuongPhut, gioKetThuc > gioBatDau cùng ngày và không chồng giờ cùng thu (chuẩn ISO 1–7). Khi đổi lịch: đóng hieuLucDenNgay cho bộ lịch cũ, tạo bộ mới, hủy các buổi tương lai CHUA_DIEN_RA từ hieuLucTuNgay trở đi và ghi nhật ký. Sau khi lưu, gọi POST /classes/:id/schedules/generate để sinh buổi 4 tuần và kiểm tra trùng lịch S05.',
  })
  @ApiOkResponse({ type: ReplaceSchedulesResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Khung giờ không hợp lệ, số buổi không khớp soBuoiMoiTuan, sai thời lượng thoiLuongPhut, chồng giờ cùng thứ hoặc hieuLucTuNgay không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lớp học',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lớp đã KET_THUC hoặc HUY nên không thể thay đổi lịch cố định',
  })
  replaceSchedules(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceClassSchedulesDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReplaceSchedulesResponseDto> {
    return this.classSchedulesService.replaceSchedules(id, dto, user);
  }

  @Post(':id/schedules/generate')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_LOP_HOC)
  @ApiOperation({
    summary: 'Sinh buổi học tự động theo lịch cố định (mặc định 4 tuần, idempotent)',
    description:
      'Sinh các BuoiHoc (loai = THUONG) trong cửa sổ [tuNgay, tuNgay + soTuan tuần) theo múi giờ Asia/Ho_Chi_Minh từ lịch cố định đang hiệu lực của lớp đang DANG_HOC. Idempotent: các slot đã tồn tại (theo (lichHocCoDinhId, thoiGianBatDauGoc) hoặc (lopHocId, thoiGianBatDau)) được bỏ qua và đếm vào soBuoiDaTonTai. Kiểm tra trùng lịch S05 cho cả gia sư chính lẫn học viên đang ghi danh (rollback toàn bộ và trả 409 ScheduleConflictErrorDto nếu có bất kỳ buổi nào trùng cứng hoặc gặp PostgreSQL 23P01). Các buổi TAI_NHA khác địa điểm cách nhau < 30 phút không chặn lưu mà trả trong canhBao[].',
  })
  @ApiOkResponse({ type: GenerateSessionsResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID, tuNgay hoặc soTuan (1–8) không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lớp học',
  })
  @ApiConflictResponse({
    type: ScheduleConflictErrorDto,
    description:
      'Lớp không ở DANG_HOC hoặc chưa có lịch cố định / phân công chính (TRANG_THAI_KHONG_HOP_LE); hoặc có buổi dự kiến bị trùng lịch gia sư/học viên S05 (LICH_TRUNG / LICH_TRUNG_DB)',
  })
  generateSessions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: GenerateSessionsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<GenerateSessionsResponseDto> {
    return this.classSchedulesService.generateSessions(id, dto, user);
  }
}
