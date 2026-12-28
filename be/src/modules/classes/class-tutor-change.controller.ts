import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiCookieAuth,
  ApiOperation,
  ApiOkResponse,
  ApiConflictResponse,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
  ApiNotFoundResponse,
  ApiParam,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { ClassTutorChangeService } from './class-tutor-change.service.js';
import {
  ConfirmTutorChangeDto,
  PreviewTutorChangeDto,
  RecordTutorSelectionDto,
  TutorChangeQueryDto,
  TutorChangeResultDto,
  TutorSelectionDto,
  TutorChangePreviewDto,
  TutorCandidatesDto,
} from './dto/tutor-change.dto.js';

@ApiTags('Class Tutor Change')
@ApiCookieAuth()
@ApiParam({ name: 'id', type: Number, description: 'ID lớp học' })
@ApiConflictResponse({
  type: ErrorResponseDto,
  description: 'Không đủ điều kiện đổi gia sư hoặc dữ liệu đã thay đổi',
})
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@Controller('classes/:id/tutor-change')
export class ClassTutorChangeController {
  constructor(private readonly service: ClassTutorChangeService) {}
  @Get('candidates')
  @Roles(VaiTro.DIEU_PHOI)
  @ApiOperation({ summary: 'Tìm gia sư thay thế, ưu tiên khớp lịch cố định' })
  @ApiOkResponse({ type: TutorCandidatesDto })
  candidates(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: TutorChangeQueryDto,
  ) {
    return this.service.candidates(id, query.ngayCuoi);
  }
  @Post('selection')
  @HttpCode(200)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiOperation({
    summary: 'Điều phối viên ghi nhận lựa chọn mới nhất của phụ huynh',
  })
  @ApiOkResponse({ type: TutorSelectionDto })
  selection(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordTutorSelectionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.selection(id, dto, user);
  }
  @Post('preview')
  @HttpCode(200)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiOperation({
    summary: 'Kiểm tra từng buổi tương lai trước khi đổi gia sư',
  })
  @ApiOkResponse({ type: TutorChangePreviewDto })
  preview(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PreviewTutorChangeDto,
  ) {
    return this.service.preview(id, dto);
  }
  @Post('confirm')
  @HttpCode(200)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiOperation({
    summary:
      'Chuyển phân công chính và các buổi chưa diễn ra từ ngày sau ngayCuoi',
  })
  @ApiOkResponse({ type: TutorChangeResultDto })
  confirm(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConfirmTutorChangeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.confirm(id, dto, user);
  }
}
