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
import { CreateProposalBatchDto } from './dto/create-proposal-batch.dto.js';
import { RequestProposalsDto } from './dto/proposal.dto.js';
import {
  ParentRespondProposalDto,
  TutorRespondProposalDto,
} from './dto/respond-proposal.dto.js';
import {
  ListInvitationsQueryDto,
  TutorInvitationDto,
  TutorInvitationListDto,
} from './dto/tutor-invitation.dto.js';
import { ProposalsService } from './proposals.service.js';

const ID_DE_XUAT = {
  name: 'id',
  type: Number,
  description: 'ID đề xuất (số nguyên dương)',
  example: 41,
};
const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};
const KHONG_PHAI_LOI_MOI_CUA_MINH = {
  type: ErrorResponseDto,
  description:
    'Không phải vai trò GIA_SU, hoặc không phải lời mời của gia sư đang đăng nhập (kể cả ID không tồn tại hoặc PH chưa chọn hồ sơ này) để tránh dò dữ liệu',
};

/**
 * Luồng đề xuất hai phía (Mục 6.3, sơ đồ B1):
 * NV gửi đợt <= 3 hồ sơ → PH chọn/từ chối → GS nhận/từ chối lời mời
 * → mở thông tin liên hệ. Đợt cũ giữ lại để không gợi ý lặp.
 */
@ApiTags('Proposals')
@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposals: ProposalsService) {}

  @Post()
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Gửi một đợt đề xuất (1–3 gia sư) cho phụ huynh',
    description:
      'YC phải ở DANG_TIM_GS. Tạo đợt mới (dot = đợt lớn nhất + 1) theo thứ tự giaSuIds; server sinh mã <mã YC>-D<đợt>-<thứ tự>, lưu diemPhuHop và thoiDiemGui, chuyển YC sang DA_DE_XUAT và ghi nhật ký. Mỗi gia sư phải còn đủ tiêu chí cứng như GET /requests/:id/match-tutors (kiểm tra lại lúc gửi) và chưa có đề xuất nào ở YC này. PH thấy hồ sơ ngay; gia sư chỉ thấy lời mời sau khi PH chọn hồ sơ của mình.',
  })
  @ApiCreatedResponse({ type: RequestProposalsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu không hợp lệ: giaSuIds rỗng, vượt tham số de_xuat_so_ho_so_toi_da, trùng nhau hoặc không phải số nguyên dương',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy yêu cầu hoặc gia sư',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'YC không ở DANG_TIM_GS; hoặc có gia sư không còn đủ tiêu chí cứng / đã có đề xuất ở YC này (thông báo nêu mã gia sư)',
  })
  create(
    @Body() dto: CreateProposalBatchDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestProposalsDto> {
    return this.proposals.create(dto, user);
  }

  @Post(':id/parent-response')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.PHU_HUYNH, VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @CuaMinh('DE_XUAT')
  @ApiParam(ID_DE_XUAT)
  @ApiOperation({
    summary: 'Phụ huynh chọn hoặc từ chối một hồ sơ đề xuất',
    description:
      'Chỉ hồ sơ thuộc đợt mới nhất, khi YC ở DA_DE_XUAT và PH chưa trả lời hồ sơ này. CHON: mỗi lúc chỉ một hồ sơ trong đợt được chọn và đang chờ hoặc đã được gia sư nhận; chọn thêm khi đang có hồ sơ như vậy trả 409. Sau khi chọn, lời mời gửi gia sư với hạn 24 giờ (tham số gia_su_han_phan_hoi_loi_moi_gio). Gia sư từ chối hoặc quá hạn thì PH chọn tiếp hồ sơ còn lại trong đợt. TU_CHOI: bắt buộc lý do. Khi mọi hồ sơ trong đợt đã bị PH từ chối hoặc gia sư từ chối/quá hạn, YC tự về DANG_TIM_GS để NV gửi đợt mới. DIEU_PHOI được ghi nhận hộ khi PH trả lời qua điện thoại; nhật ký ghi người thao tác. Trả về trạng thái đề xuất mới của cả YC.',
  })
  @ApiOkResponse({ type: RequestProposalsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc phanHoi không hợp lệ; TU_CHOI thiếu lý do hoặc lý do quá 500 ký tự',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc đề xuất không thuộc YC của PH đang đăng nhập; PH nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy đề xuất (DIEU_PHOI)',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'YC không ở DA_DE_XUAT; hồ sơ thuộc đợt cũ hoặc PH đã trả lời; đang có hồ sơ khác được chọn chờ gia sư hoặc đã được nhận',
  })
  respondAsParent(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ParentRespondProposalDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestProposalsDto> {
    return this.proposals.respondAsParent(id, dto, user);
  }

  @Get('invitations')
  @Roles(VaiTro.GIA_SU)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Lời mời nhận lớp của gia sư đang đăng nhập',
    description:
      'Chỉ hồ sơ PH đã chọn (phanHoiPhuHuynh = CHON). Lời mời đang chờ trả lời đứng trước (hạn gần nhất trước), sau đó tới lời mời mới nhất. Chưa nhận lớp thì không có họ tên, SĐT, địa chỉ của PH/HV.',
  })
  @ApiOkResponse({ type: TutorInvitationListDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc hoặc phân trang không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò GIA_SU',
  })
  findMyInvitations(
    @Query() query: ListInvitationsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorInvitationListDto> {
    return this.proposals.findMyInvitations(query, user);
  }

  @Get('invitations/:id')
  @Roles(VaiTro.GIA_SU)
  @ApiCookieAuth()
  @CuaMinh('DE_XUAT')
  @ApiParam(ID_DE_XUAT)
  @ApiOperation({
    summary: 'Chi tiết một lời mời nhận lớp',
    description:
      'Nhu cầu học của YC; lienHePhuHuynh (họ tên, SĐT, địa chỉ học) chỉ có sau khi gia sư NHAN.',
  })
  @ApiOkResponse({ type: TutorInvitationDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_PHAI_LOI_MOI_CUA_MINH)
  findInvitation(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorInvitationDto> {
    return this.proposals.findInvitation(id, user);
  }

  @Post(':id/tutor-response')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.GIA_SU)
  @ApiCookieAuth()
  @CuaMinh('DE_XUAT')
  @ApiParam(ID_DE_XUAT)
  @ApiOperation({
    summary: 'Gia sư nhận hoặc từ chối lời mời',
    description:
      'Chỉ lời mời của mình, đang CHUA_PHAN_HOI và chưa quá hanPhanHoi (quá hạn trả 409 và server ghi QUA_HAN). NHAN: kiểm tra lại gia sư còn DANG_HOAT_DONG, đã khai báo tài khoản nhận thù lao, số lớp < tối đa và lịch không trùng; YC chuyển DANG_HOC_THU, mở lienHePhuHuynh cho gia sư và lienHeGiaSu cho PH; NV tạo lớp học thử qua /classes (W3-C2). TU_CHOI: bắt buộc lý do; PH chọn tiếp hồ sơ còn lại trong đợt, hết hồ sơ thì YC về DANG_TIM_GS. Ghi nhật ký.',
  })
  @ApiOkResponse({ type: TutorInvitationDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc phanHoi không hợp lệ; TU_CHOI thiếu lý do hoặc lý do quá 500 ký tự',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(KHONG_PHAI_LOI_MOI_CUA_MINH)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Đã trả lời hoặc quá hạn; YC không còn ở DA_DE_XUAT; khi NHAN: gia sư không còn hoạt động, chưa khai báo tài khoản nhận thù lao, đã đủ số lớp tối đa hoặc lịch đã bị trùng',
  })
  respondAsTutor(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TutorRespondProposalDto,
    @CurrentUser() user: AuthUser,
  ): Promise<TutorInvitationDto> {
    return this.proposals.respondAsTutor(id, dto, user);
  }
}
