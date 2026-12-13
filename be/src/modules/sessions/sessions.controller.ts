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
import { ScheduleConflictErrorDto } from '../classes/dto/schedule-conflict.dto.js';
import { ConfirmSessionDto } from './dto/confirm-session.dto.js';
import {
  CreateMakeupSessionDto,
  CreateMakeupSessionResponseDto,
} from './dto/create-makeup-session.dto.js';
import { RecordAttendanceDto } from './dto/record-attendance.dto.js';
import { ReportLeaveDto } from './dto/report-leave.dto.js';
import { ResolveDisputeDto } from './dto/resolve-dispute.dto.js';
import {
  ListSessionsQueryDto,
  SessionDetailDto,
  SessionListResponseDto,
} from './dto/session.dto.js';
import { UpdateSessionStatusDto } from './dto/update-session-status.dto.js';
import { SessionsService } from './sessions.service.js';

const ID_BUOI_HOC = {
  name: 'id',
  type: Number,
  description: 'ID buổi học (số nguyên dương)',
  example: 201,
};

const ID_NGUOI_THANH_TOAN = {
  name: 'nguoiThanhToanId',
  type: Number,
  description: 'ID NguoiThanhToan của bản ghi XacNhanBuoiHoc đang phản đối',
  example: 7,
};

const CHUA_DANG_NHAP = {
  type: ErrorResponseDto,
  description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
};

const CHI_DIEU_PHOI = {
  type: ErrorResponseDto,
  description: 'Không phải vai trò DIEU_PHOI',
};

const KHONG_TIM_THAY_BUOI = {
  type: ErrorResponseDto,
  description: 'Không tìm thấy buổi học (QUAN_LY / DIEU_PHOI)',
};

/**
 * Quản lý buổi học, điểm danh, xác nhận/phản đối hai phía, báo nghỉ, học bù & điều chỉnh trạng thái.
 * Bảng 9: QUAN_LY Xem, DIEU_PHOI thao tác, GIA_SU và PHU_HUYNH trên tài nguyên của mình (@CuaMinh('BUOI_HOC')).
 */
@ApiTags('Sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @Roles(
    VaiTro.QUAN_LY,
    VaiTro.DIEU_PHOI,
    VaiTro.GIA_SU,
    VaiTro.PHU_HUYNH,
  )
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách / lịch buổi học',
    description:
      'Phân trang và lọc theo lớp học, gia sư, học viên, khoảng ngày (thoiGianBatDau theo múi giờ Asia/Ho_Chi_Minh), loại buổi, trạng thái buổi, trạng thái xác nhận, từ khóa. QUAN_LY và DIEU_PHOI xem tất cả; GIA_SU chỉ xem buổi mình thực dạy (bỏ qua giaSuId); PHU_HUYNH chỉ xem buổi của lớp có học viên thuộc mình (bỏ qua giaSuId; gửi hocVienId không thuộc mình trả 403; soHocVienCoMat, soHocVienVang, trangThaiXacNhanTongHop chỉ tính trên học viên/người thanh toán của tài khoản đó).',
  })
  @ApiOkResponse({ type: SessionListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Tham số lọc hoặc phân trang không hợp lệ (kể cả denNgay < tuNgay)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc PHU_HUYNH lọc theo hocVienId không thuộc quyền sở hữu',
  })
  findAll(
    @Query() query: ListSessionsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionListResponseDto> {
    return this.sessionsService.findAll(query, user);
  }

  @Get(':id')
  @Roles(
    VaiTro.QUAN_LY,
    VaiTro.DIEU_PHOI,
    VaiTro.GIA_SU,
    VaiTro.PHU_HUYNH,
  )
  @CuaMinh('BUOI_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Chi tiết một buổi học',
    description:
      'Trả thông tin buổi, nội dung dạy, điểm danh từng học viên, xác nhận theo từng người thanh toán, buổi gốc/buổi bù liên kết và cờ daKhoaTaiChinh. GIA_SU và PHU_HUYNH chỉ xem buổi của mình (nhận 403 cả khi ID không tồn tại để chống dò dữ liệu). Ẩn chéo đơn giá: GIA_SU nhận donGiaSnapshot = null và heSoTinhPhi = null; PHU_HUYNH nhận thuLaoSnapshot = null, kyThuLao = null và chỉ thấy diemDanh/xacNhan của người thanh toán gắn với tài khoản đang đăng nhập.',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc buổi học không thuộc GIA_SU/PHU_HUYNH đang đăng nhập (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse(KHONG_TIM_THAY_BUOI)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.findOne(id, user);
  }

  @Post(':id/attendance')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.GIA_SU, VaiTro.DIEU_PHOI)
  @CuaMinh('BUOI_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Điểm danh học viên & ghi nội dung buổi học',
    description:
      'Gộp điểm danh từng học viên và ghi nội dung đã dạy (noiDungDaDay, baiTap, nhanXet). Áp dụng cho buổi CHUA_DIEN_RA / CHO_XAC_NHAN (kể cả HOC_THU) → chuyển sang DA_DIEN_RA và tạo XacNhanBuoiHoc(CHUA_XAC_NHAN) cho từng người thanh toán có học viên ghi danh. Danh sách diemDanh phải khớp 1-1 học viên đang ghi danh hiệu lực tại ngày buổi học (thiếu/thừa trả 400). Khi buổi đã ở DA_DIEN_RA và chưa khóa tài chính: GIA_SU chỉ được cập nhật lại nếu mọi XacNhanBuoiHoc vẫn còn CHUA_XAC_NHAN; DIEU_PHOI được cập nhật miễn buổi chưa khóa tài chính và buổi HOC_THU chưa có ketQuaHocThu.',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; danh sách diemDanh trùng hocVienId hoặc không khớp tập học viên đang ghi danh hiệu lực',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Không phải GIA_SU / DIEU_PHOI, hoặc GIA_SU thao tác buổi không do mình thực dạy (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse(KHONG_TIM_THAY_BUOI)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Buổi ở trạng thái không điểm danh được (NGHI_* / HUY), đã khóa tài chính, buổi HOC_THU đã có kết quả, hoặc GIA_SU sửa lại khi đã có XacNhanBuoiHoc rời CHUA_XAC_NHAN',
  })
  recordAttendance(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordAttendanceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.recordAttendance(id, dto, user);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.PHU_HUYNH, VaiTro.DIEU_PHOI)
  @CuaMinh('BUOI_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Phụ huynh (hoặc điều phối viên xác nhận hộ) xác nhận hoặc phản đối buổi học',
    description:
      'PHU_HUYNH hoặc DIEU_PHOI (xác nhận hộ) gửi DA_XAC_NHAN (không kèm noiDungPhanDoi) hoặc PHAN_DOI (bắt buộc noiDungPhanDoi 5–1000 ký tự). Với PHU_HUYNH, server tự xác định tập bản ghi XacNhanBuoiHoc(CHUA_XAC_NHAN) thuộc tài khoản đang đăng nhập (truyền nguoiThanhToanId trả 400; ID không tồn tại trả 403 do OwnershipGuard). Với DIEU_PHOI, có thể truyền nguoiThanhToanId hoặc bỏ trống để cập nhật mọi bản ghi CHUA_XAC_NHAN của buổi :id (ID không tồn tại trả 404).',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; PHAN_DOI thiếu noiDungPhanDoi, DA_XAC_NHAN gửi kèm noiDungPhanDoi, hoặc PHU_HUYNH truyền nguoiThanhToanId',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Không phải PHU_HUYNH/DIEU_PHOI, hoặc buổi học không thuộc quyền sở hữu của PHU_HUYNH (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Không tìm thấy buổi học (áp dụng khi DIEU_PHOI thao tác)',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Buổi không ở trạng thái DA_DIEN_RA, không còn bản ghi XacNhanBuoiHoc ở CHUA_XAC_NHAN, hoặc học phí của người thanh toán đã bị khóa',
  })
  confirm(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConfirmSessionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.confirm(id, dto, user);
  }

  @Post(':id/leave')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.GIA_SU, VaiTro.PHU_HUYNH, VaiTro.DIEU_PHOI)
  @CuaMinh('BUOI_HOC')
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Báo nghỉ buổi học',
    description:
      'Áp dụng cho buổi đang CHUA_DIEN_RA và chưa tới giờ bắt đầu. GIA_SU và PHU_HUYNH chỉ gửi lyDoNghi (gửi kèm benNghi trả 400); DIEU_PHOI báo hộ bắt buộc gửi benNghi. Server tự ghi thoiDiemBaoNghi = hiện tại và xếp NGHI_CO_PHEP hoặc NGHI_KHONG_PHEP theo ngưỡng trong ThamSoNghiepVu (12 giờ với học viên, 24 giờ với gia sư). Với lớp nhóm nhiều người thanh toán, PHU_HUYNH nhận 409 (học viên vắng cá nhân sẽ được gia sư điểm danh VANG_CO_PHEP); DIEU_PHOI được phép báo nghỉ cả buổi.',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; DIEU_PHOI thiếu benNghi hoặc GIA_SU/PHU_HUYNH gửi kèm benNghi',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc buổi học không thuộc GIA_SU/PHU_HUYNH đang đăng nhập (kể cả ID không tồn tại)',
  })
  @ApiNotFoundResponse(KHONG_TIM_THAY_BUOI)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Buổi không ở CHUA_DIEN_RA, đã quá giờ bắt đầu, hoặc PHU_HUYNH báo nghỉ trên lớp nhóm có nhiều người thanh toán',
  })
  reportLeave(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReportLeaveDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.reportLeave(id, dto, user);
  }

  @Post(':id/makeup')
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Tạo buổi học bù từ buổi thường đã nghỉ',
    description:
      'Tạo BuoiHoc (loai = HOC_BU, buoiGocId = :id) cho lớp đang DANG_HOC. Chỉ áp dụng khi buổi gốc có loai = THUONG đang ở NGHI_CO_PHEP (học viên hoặc gia sư), hoặc NGHI_KHONG_PHEP do GIA_SU nghỉ; không tạo học bù cho buổi HOC_THU hoặc học viên nghỉ không phép. Kiểm tra hạn day_bu_han_ngay (14 ngày), chưa có buổi bù đang mở, không trùng lịch cứng S05 (gia sư/học viên) và không trùng slot lớp (409 ScheduleConflictErrorDto). Trả kèm cảnh báo mềm đệm di chuyển < 30 phút trong canhBao[].',
  })
  @ApiCreatedResponse({ type: CreateMakeupSessionResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID, ngày hoặc khung giờ không hợp lệ (kể cả gioKetThuc <= gioBatDau, thời điểm ở quá khứ hoặc trước buổi gốc)',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse(KHONG_TIM_THAY_BUOI)
  @ApiConflictResponse({
    type: ScheduleConflictErrorDto,
    description:
      'Buổi gốc không đủ điều kiện tạo học bù / quá hạn 14 ngày / lớp không ở DANG_HOC (TRANG_THAI_KHONG_HOP_LE); hoặc buổi bù trùng lịch gia sư/học viên/slot lớp (LICH_TRUNG / LICH_TRUNG_DB)',
  })
  createMakeup(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateMakeupSessionDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CreateMakeupSessionResponseDto> {
    return this.sessionsService.createMakeup(id, dto, user);
  }

  @Patch(':id/status')
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiOperation({
    summary: 'Nhân viên điều phối sửa trạng thái buổi học có lý do',
    description:
      'Cho phép chuyển sang CHUA_DIEN_RA, NGHI_CO_PHEP, NGHI_KHONG_PHEP hoặc HUY kèm lyDo (ghi NhatKyThayDoi). Không chấp nhận DA_DIEN_RA (phải dùng POST /sessions/:id/attendance) hoặc CHO_XAC_NHAN; bắt buộc benNghi khi chuyển sang NGHI_CO_PHEP/NGHI_KHONG_PHEP và cấm gửi benNghi với trạng thái khác. Trả 409 nếu buổi đã khóa tài chính, buổi HOC_THU đã có kết quả, hoặc trùng trạng thái hiện tại.',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; thiếu lyDo; thiếu/thừa benNghi theo trạng thái đích',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse(KHONG_TIM_THAY_BUOI)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Buổi đã khóa tài chính, buổi HOC_THU đã có kết quả, hoặc trùng trạng thái hiện tại',
  })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSessionStatusDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.updateStatus(id, dto, user);
  }

  @Post(':id/disputes/:nguoiThanhToanId/resolve')
  @HttpCode(HttpStatus.OK)
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam(ID_BUOI_HOC)
  @ApiParam(ID_NGUOI_THANH_TOAN)
  @ApiOperation({
    summary: 'Nhân viên điều phối xử lý phản đối của một người thanh toán',
    description:
      'Xử lý bản ghi XacNhanBuoiHoc(buoiHocId = :id, nguoiThanhToanId = :nguoiThanhToanId) đang ở trạng thái PHAN_DOI. Hỗ trợ 2 hướng: GIU_NGUYEN (giữ nguyên điểm danh) hoặc DIEU_CHINH_DIEM_DANH (cập nhật diemDanh chỉ cho học viên thuộc :nguoiThanhToanId). Sau xử lý ghi nhanVienXuLyId, thoiDiemXuLy, lyDoXuLy, chuyển XacNhanBuoiHoc → DA_XAC_NHAN và ghi NhatKyThayDoi. Trả 409 nếu không ở PHAN_DOI, học phí của :nguoiThanhToanId đã khóa, hoặc bảng thù lao buổi đã chốt. Muốn hủy/chuyển nghỉ cả buổi thì dùng PATCH /sessions/:id/status.',
  })
  @ApiOkResponse({ type: SessionDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc dữ liệu không hợp lệ; thiếu/thừa diemDanh theo huongXuLy; diemDanh chứa học viên không thuộc :nguoiThanhToanId',
  })
  @ApiUnauthorizedResponse(CHUA_DANG_NHAP)
  @ApiForbiddenResponse(CHI_DIEU_PHOI)
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Không tìm thấy buổi học hoặc bản ghi XacNhanBuoiHoc tương ứng',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'XacNhanBuoiHoc không ở trạng thái PHAN_DOI, học phí của :nguoiThanhToanId đã bị khóa, hoặc bảng thù lao của buổi đã chốt',
  })
  resolveDispute(
    @Param('id', ParseIntPipe) id: number,
    @Param('nguoiThanhToanId', ParseIntPipe) nguoiThanhToanId: number,
    @Body() dto: ResolveDisputeDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SessionDetailDto> {
    return this.sessionsService.resolveDispute(id, nguoiThanhToanId, dto, user);
  }
}
