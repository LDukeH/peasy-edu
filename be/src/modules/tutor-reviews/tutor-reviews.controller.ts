import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiConflictResponse,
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
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TutorReviewsService } from './tutor-reviews.service.js';
import {
  CreateTutorReviewDto,
  UpdateTutorReviewDto,
} from './dto/save-tutor-review.dto.js';
import { RespondTutorReviewDto } from './dto/respond-tutor-review.dto.js';
import {
  PendingTutorReviewListDto,
  TutorReviewDto,
  TutorReviewListDto,
} from './dto/tutor-review.dto.js';
import {
  TutorWarningListDto,
  TutorWarningQueryDto,
} from './dto/tutor-warning.dto.js';

const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
};

const KHONG_CO_QUYEN = {
  type: ErrorResponseDto,
  description: 'Bạn không có quyền thực hiện thao tác này',
};

/**
 * Đánh giá gia sư hằng tháng.
 * Mọi route bắt buộc đăng nhập JWT Cookie Auth.
 */
@ApiTags('TutorReviews')
@ApiCookieAuth()
@Controller('tutor-reviews')
export class TutorReviewsController {
  constructor(private readonly service: TutorReviewsService) {}

  @Get('pending')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Danh sách lớp học chờ đánh giá gia sư trong kỳ được đánh giá (tháng liền trước)',
  })
  @ApiOkResponse({ type: PendingTutorReviewListDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  findPending(
    @CurrentUser() user: AuthUser,
  ): Promise<PendingTutorReviewListDto> {
    return this.service.findPending(user);
  }

  @Post()
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Gửi đánh giá gia sư cho kỳ được đánh giá (tháng liền trước)',
    description:
      'Chỉ được gửi khi có điểm danh CO_MAT trong kỳ cho lớp và gia sư đó. Mỗi tài khoản chỉ gửi được một đánh giá cho mỗi (lớp, gia sư, kỳ).',
  })
  @ApiCreatedResponse({ type: TutorReviewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'kyThang không phải kỳ được đánh giá (tháng liền trước)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không có điểm danh hợp lệ hoặc sai vai trò',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Đánh giá cho cặp (lớp, gia sư, kỳ) này đã tồn tại',
  })
  create(
    @Body() dto: CreateTutorReviewDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorReviewDto> {
    return this.service.create(user, dto);
  }

  @Get('mine')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({ summary: 'Danh sách đánh giá gia sư đã gửi của tôi' })
  @ApiOkResponse({ type: TutorReviewListDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  findMine(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorReviewListDto> {
    return this.service.findMine(user, query);
  }

  @Patch(':id')
  @Roles(VaiTro.PHU_HUYNH)
  @ApiOperation({
    summary: 'Sửa đánh giá trong hạn',
    description:
      'Chỉ được sửa trong vòng danh_gia_han_sua_ngay ngày kể từ lúc gửi (hạn tính inclusive).',
  })
  @ApiOkResponse({ type: TutorReviewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Dữ liệu đầu vào không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải người gửi hoặc sai vai trò',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy đánh giá',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Đánh giá đã quá hạn chỉnh sửa',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTutorReviewDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorReviewDto> {
    return this.service.update(user, id, dto);
  }

  @Get('received')
  @Roles(VaiTro.GIA_SU)
  @ApiOperation({ summary: 'Danh sách đánh giá gia sư nhận được' })
  @ApiOkResponse({ type: TutorReviewListDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Tài khoản chưa liên kết hồ sơ gia sư',
  })
  findReceived(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorReviewListDto> {
    return this.service.findReceived(user, query);
  }

  @Post(':id/response')
  @Roles(VaiTro.GIA_SU)
  @HttpCode(201)
  @ApiOperation({
    summary: 'Gia sư phản hồi đánh giá (một lần)',
    description: 'Chỉ được phản hồi một lần; lần thứ hai trả 409.',
  })
  @ApiCreatedResponse({ type: TutorReviewDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Dữ liệu đầu vào không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải gia sư của đánh giá này hoặc sai vai trò',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy đánh giá hoặc tài khoản chưa liên kết hồ sơ gia sư',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Đánh giá này đã được phản hồi',
  })
  respond(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondTutorReviewDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorReviewDto> {
    return this.service.respond(user, id, dto);
  }

  @Get('warnings')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI)
  @ApiOperation({
    summary: 'Tổng hợp cờ cảnh báo gia sư cho điều phối và quản lý',
    description:
      'Tính dựa trên các đánh giá trong soThang kỳ gần nhất. giaSuId không bắt buộc.',
  })
  @ApiOkResponse({ type: TutorWarningListDto })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_CO_QUYEN)
  findWarnings(
    @Query() query: TutorWarningQueryDto,
  ): Promise<TutorWarningListDto> {
    return this.service.findWarnings(query);
  }
}
