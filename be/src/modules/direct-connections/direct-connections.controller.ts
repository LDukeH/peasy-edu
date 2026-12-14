import {
  Body,
  Controller,
  Get,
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
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { DirectConnectionsService } from './direct-connections.service.js';
import { CreateDirectConnectionDto } from './dto/create-direct-connection.dto.js';
import {
  DirectConnectionSenderItemDto,
  DirectConnectionSenderListDto,
  DirectConnectionTutorItemDto,
  DirectConnectionTutorListDto,
} from './dto/direct-connection.dto.js';
import {
  DirectTutorDetailDto,
  DirectTutorListResponseDto,
} from './dto/direct-tutor.dto.js';
import { ListDirectConnectionsQueryDto } from './dto/list-direct-connections-query.dto.js';
import { ListDirectTutorsQueryDto } from './dto/list-direct-tutors-query.dto.js';
import { RespondDirectConnectionDto } from './dto/respond-direct-connection.dto.js';

const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
};

const KHONG_CO_QUYEN = {
  type: ErrorResponseDto,
  description: 'Bạn không có quyền thực hiện thao tác này',
};

/**
 * Kết nối trực tiếp Phụ huynh / Học viên ↔ Gia sư (Lead/Contact — không tạo lớp).
 * Mọi route bắt buộc đăng nhập JWT Cookie Auth (không gắn @Public).
 */
@ApiTags('DirectConnections')
@ApiCookieAuth()
@Controller('direct-connections')
export class DirectConnectionsController {
  constructor(private readonly service: DirectConnectionsService) {}

  @Get('tutors')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Danh sách gia sư cho phép tự kết nối trực tiếp',
    description:
      'Chỉ trả về gia sư DANG_HOAT_DONG và choPhepTuKetNoi = true. Tuyệt đối không trả SĐT, Email, Zalo hay dữ liệu nhạy cảm.',
  })
  @ApiOkResponse({ type: DirectTutorListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  listTutors(
    @Query() query: ListDirectTutorsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectTutorListResponseDto> {
    return this.service.listTutors(query, user);
  }

  @Get('tutors/:id')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Chi tiết cơ bản gia sư để tự kết nối',
    description:
      'Kèm môn dạy, lịch rảnh, trạng thái xác minh hồ sơ và lời mời đang chờ. Tuyệt đối không trả PII hay tệp giấy tờ.',
  })
  @ApiOkResponse({ type: DirectTutorDetailDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Gia sư hiện không nhận lời mời kết nối trực tiếp',
  })
  getTutorDetail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectTutorDetailDto> {
    return this.service.getTutorDetail(id, user);
  }

  @Post()
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Gửi lời mời kết nối trực tiếp tới gia sư',
    description:
      'Hạn phản hồi 48 giờ, phiMoKhoa = 0. Mỗi tài khoản giữ tối đa 5 lời mời DA_GUI cùng lúc và tối đa 1 lời mời DA_GUI cho mỗi gia sư.',
  })
  @ApiCreatedResponse({ type: DirectConnectionSenderItemDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Thiếu kênh liên hệ của người gửi, môn học gia sư không dạy hoặc hình thức học không phù hợp',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc tài khoản chưa liên kết hồ sơ phụ huynh/học viên',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Gia sư không nhận kết nối, đã gửi lời mời đang chờ cho gia sư này hoặc đã đạt tối đa 5 lời mời đang chờ',
  })
  create(
    @Body() dto: CreateDirectConnectionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectConnectionSenderItemDto> {
    return this.service.create(dto, user);
  }

  @Get('sent')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Danh sách lời mời kết nối trực tiếp đã gửi',
    description:
      'Tự động chuyển lời mời quá 48 giờ sang HET_HAN trước khi đọc. Chỉ mở khóa lienHeGiaSu và mienTruTrachNhiem khi trạng thái là DONG_Y.',
  })
  @ApiOkResponse({ type: DirectConnectionSenderListDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  listSent(
    @Query() query: ListDirectConnectionsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectConnectionSenderListDto> {
    return this.service.listSent(query, user);
  }

  @Patch(':id/cancel')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Hủy lời mời kết nối trực tiếp đang chờ',
    description:
      'Chuyển DA_GUI → DA_HUY để giải phóng ngay quota 5 lời mời. Trả 409 nếu lời mời đã quá hạn 48 giờ hoặc đã được xử lý.',
  })
  @ApiOkResponse({ type: DirectConnectionSenderItemDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Bạn không có quyền thao tác với lời mời kết nối này',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lời mời kết nối',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lời mời đã hết hạn sau 48 giờ hoặc đã được xử lý trước đó',
  })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectConnectionSenderItemDto> {
    return this.service.cancel(id, user);
  }

  @Get('received')
  @Roles(VaiTro.GIA_SU)
  @ApiOperation({
    summary: 'Danh sách lời mời kết nối trực tiếp gửi tới gia sư',
    description:
      'Tự động chuyển lời mời quá 48 giờ sang HET_HAN trước khi đọc. Chỉ mở khóa lienHeNguoiGui và mienTruTrachNhiem khi trạng thái là DONG_Y.',
  })
  @ApiOkResponse({ type: DirectConnectionTutorListDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Tài khoản chưa liên kết hồ sơ gia sư',
  })
  listReceived(
    @Query() query: ListDirectConnectionsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectConnectionTutorListDto> {
    return this.service.listReceived(query, user);
  }

  @Patch(':id/respond')
  @Roles(VaiTro.GIA_SU)
  @ApiOperation({
    summary: 'Gia sư đồng ý hoặc từ chối lời mời kết nối trực tiếp',
    description:
      'DONG_Y sẽ mở khóa thông tin liên hệ hai chiều kèm miễn trừ trách nhiệm. Trả 409 nếu quá hạn 48 giờ hoặc đã được xử lý.',
  })
  @ApiOkResponse({ type: DirectConnectionTutorItemDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Dữ liệu phản hồi không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Bạn không có quyền thao tác với lời mời kết nối này',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy lời mời kết nối',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Lời mời đã hết hạn sau 48 giờ hoặc đã được xử lý trước đó',
  })
  respond(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondDirectConnectionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DirectConnectionTutorItemDto> {
    return this.service.respond(id, dto, user);
  }
}
