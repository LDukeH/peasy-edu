import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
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
import { MatchTutorListDto } from './dto/match-tutor.dto.js';
import { MatchTutorsQueryDto } from './dto/match-tutors-query.dto.js';
import { RequestProposalsDto } from './dto/proposal.dto.js';
import { MatchingService } from './matching.service.js';
import { ProposalsService } from './proposals.service.js';

const ID_YEU_CAU = {
  name: 'id',
  type: Number,
  description: 'ID yêu cầu (số nguyên dương)',
  example: 12,
};
const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};

/**
 * Ghép gia sư theo yêu cầu (Mục 6.3, Bảng 16) và xem đề xuất của một yêu cầu.
 * Bảng 9 "Ghép gia sư, đề xuất": Chủ TT xem, NV ✔, PH chọn, GS nhận/từ chối.
 * Thao tác ghi trên đề xuất nằm ở ProposalsController (/proposals).
 */
@ApiTags('Matching')
@Controller('requests')
export class MatchingController {
  constructor(
    private readonly matching: MatchingService,
    private readonly proposals: ProposalsService,
  ) {}

  @Get(':id/match-tutors')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_YEU_CAU)
  @ApiOperation({
    summary: 'Gợi ý gia sư đủ tiêu chí cứng cho yêu cầu',
    description:
      'Chỉ gia sư DANG_HOAT_DONG thỏa đủ tiêu chí cứng (Bảng 16, phạm vi MVP): dạy môn của YC ở đúng cấp học; hình thức khớp (CA_HAI khớp cả hai); TAI_NHA thì địa điểm học thuộc khu vực nhận dạy; dạy được ít nhất soBuoiMoiTuan khung giờ mong muốn (khung nằm trọn trong lịch rảnh, không trùng lịch dạy hiện có, tính đệm di chuyển 30 phút giữa hai buổi tại nhà khác địa điểm); số lớp đang hoạt động < soLopToiDa (mặc định 5). Loại gia sư đã có đề xuất ở YC này (PH từ chối, GS từ chối hoặc quá hạn, hoặc đang chờ trong đợt hiện tại) để không gợi ý lặp. Mức thù lao là tiêu chí mềm: chỉ gắn cờ vuotNganSach, không loại. Sắp diemPhuHop giảm dần, rồi soLopDangDay tăng dần, rồi id tăng dần. Gọi được khi YC ở MOI, DA_TU_VAN, DANG_TIM_GS, DA_DE_XUAT; chỉ DANG_TIM_GS mới gửi được đợt đề xuất. Không trả SĐT, email, CCCD, địa chỉ của gia sư.',
  })
  @ApiOkResponse({ type: MatchTutorListDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID hoặc tham số lọc/phân trang không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò QUAN_LY hoặc DIEU_PHOI',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy yêu cầu',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Yêu cầu đang ở DANG_HOC_THU, THANH_CONG hoặc HUY',
  })
  matchTutors(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: MatchTutorsQueryDto,
  ): Promise<MatchTutorListDto> {
    return this.matching.matchTutors(id, query);
  }

  @Get(':id/proposals')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @CuaMinh('YEU_CAU')
  @ApiParam(ID_YEU_CAU)
  @ApiOperation({
    summary: 'Các đợt đề xuất gia sư của một yêu cầu',
    description:
      'Đợt mới nhất trước, hồ sơ trong đợt theo thuTu. Đợt cũ giữ lại làm lịch sử. PH chỉ xem YC sở hữu. Hồ sơ gia sư chỉ gồm họ tên, ảnh (signed URL), trình độ, trường, kinh nghiệm; lienHeGiaSu chỉ có sau khi gia sư NHAN. MVP không có cron: lời mời quá hanPhanHoiGiaSu được server ghi QUA_HAN khi đọc hoặc ghi đề xuất của YC.',
  })
  @ApiOkResponse({ type: RequestProposalsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc YC không thuộc PH đang đăng nhập; PH nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy yêu cầu (NV/Chủ TT)',
  })
  findRequestProposals(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestProposalsDto> {
    return this.proposals.findByRequest(id, user);
  }
}
