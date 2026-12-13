import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { DashboardDto, DashboardQueryDto } from './dto/dashboard.dto.js';
import { ReportsService } from './reports.service.js';

/**
 * Báo cáo tổng quan (Mục 11 – MVP chỉ 1 dashboard). Logic thuộc W4-NỀN (feat/w4-dashboard).
 * Bảng 9 "Báo cáo thống kê": Chủ TT ✔, NV Nghiệp vụ, Kế toán Tài chính → QUAN_LY xem tất cả, DIEU_PHOI chỉ nghiệp vụ.
 */
@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Số liệu tổng quan cho dashboard',
    description:
      'nghiepVu: số học viên đang học, gia sư đang hoạt động, lớp đang học / học thử, yêu cầu đang xử lý và các buổi cần xử lý (chờ gia sư cập nhật, chờ phụ huynh xác nhận, đang phản đối) tại thời điểm xem. taiChinh (chỉ QUAN_LY, null với DIEU_PHOI): doanh thu phát sinh vs thực thu của kyThang, công nợ, phiếu quá hạn, thù lao phát sinh / đã chi và biểu đồ doanh thu soThang tháng cho Recharts. Mọi ranh giới tháng theo giờ Asia/Ho_Chi_Minh.',
  })
  @ApiOkResponse({ type: DashboardDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'kyThang sai định dạng hoặc ở tương lai; soThang ngoài khoảng 1–12',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Không phải vai trò QUAN_LY hoặc DIEU_PHOI',
  })
  getDashboard(
    @Query() query: DashboardQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DashboardDto> {
    return this.reportsService.getDashboard(query, user);
  }
}
