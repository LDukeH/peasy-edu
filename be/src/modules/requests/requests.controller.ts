import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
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
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  CuaMinh,
  CurrentUser,
  Public,
  Roles,
} from '../../common/auth/auth.decorators.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto.js';
import { RequestListResponseDto } from './dto/request-list-response.dto.js';
import { RequestDetailDto } from './dto/request.dto.js';
import {
  SubmitRequestDto,
  SubmitRequestResultDto,
} from './dto/submit-request.dto.js';
import { UpdateRequestStatusDto } from './dto/update-request-status.dto.js';
import { UpdateRequestDto } from './dto/update-request.dto.js';
import {
  RequestSubmitThrottlerGuard,
  SUBMIT_REQUEST_KHOANG_THOI_GIAN_MS,
  SUBMIT_REQUEST_SO_LAN_TOI_DA,
} from './request-submit-throttler.guard.js';
import { RequestsService } from './requests.service.js';

@ApiTags('Requests')
@Controller('requests')
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post('submit')
  @Public()
  @UseGuards(RequestSubmitThrottlerGuard)
  @Throttle({
    default: {
      limit: SUBMIT_REQUEST_SO_LAN_TOI_DA,
      ttl: SUBMIT_REQUEST_KHOANG_THOI_GIAN_MS,
    },
  })
  @ApiOperation({
    summary: 'Gửi yêu cầu tìm gia sư lần đầu (công khai)',
    description:
      'Hai nhánh PHU_HUYNH và BAN_THAN (từ đủ 18 tuổi). Tạo nguyên tử hồ sơ, tài khoản quyền PHU_HUYNH và YC MOI; không tự đăng nhập, không trả token/cookie. SĐT là tên đăng nhập. Trùng tài khoản hoặc hồ sơ PH trả 409, yêu cầu đăng nhập hoặc liên hệ trung tâm; không tự ghép theo SĐT. Mỗi YC một môn, 1–4 HV cùng người thanh toán và địa điểm; BAN_THAN chỉ một HV và không tạo PH giả. Kênh WEBSITE, nhanVienPhuTrachId = null (chờ điều phối viên nhận xử lý). Ghi thời điểm/đồng thuận PH; BAN_THAN ghi sự kiện đồng thuận vào NhatKyThayDoi hiện có.',
  })
  @ApiCreatedResponse({ type: SubmitRequestResultDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu DTO, query hoặc ID không hợp lệ. Nhu cầu: môn phải tồn tại, đang dùng và áp dụng đúng cấp (tiểu học chỉ nhóm năng khiếu/kỹ năng); địa chỉ bắt buộc khi tại nhà; kết thúc sau bắt đầu cùng ngày, khung giờ không chồng nhau. Quan hệ người thanh toán/học viên và tuổi/đồng thuận phải hợp lệ.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Trùng SĐT/tài khoản/hồ sơ PH, không có NV tiếp nhận, nguồn/trạng thái hiện tại không cho phép thao tác hoặc chuyển trạng thái không hợp lệ (kể cả lặp cùng trạng thái).',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Gửi form quá nhiều lần, vui lòng chờ.',
  })
  submit(@Body() dto: SubmitRequestDto): Promise<SubmitRequestResultDto> {
    return this.requests.submit(dto);
  }

  @Post()
  @Roles(VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Tạo yêu cầu từ hồ sơ có sẵn',
    description:
      'Người thanh toán trỏ đúng một PH hoặc HV tự đại diện; tất cả 1–4 hocVienIds không trùng, cùng người thanh toán. Tự đại diện chỉ chọn chính mình. PH chỉ dùng hồ sơ sở hữu; gửi NV/kênh tiếp nhận trả 403. PH được server gán kênh WEBSITE và nhanVienPhuTrachId = null (chờ điều phối viên nhận xử lý). NV nhập hộ phải ghi kênh, có thể chọn NV hợp lệ hoặc mặc định chính mình. Server sinh YCxxxxx, ngày tiếp nhận và trạng thái MOI.',
  })
  @ApiCreatedResponse({ type: RequestDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu DTO không hợp lệ; môn ngừng sử dụng/không áp dụng đúng cấp, quan hệ người thanh toán/học viên hoặc NV phụ trách không hợp lệ; địa chỉ tại nhà hoặc khung giờ không hợp lệ.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc không có quyền sở hữu; PH trên route có CuaMinh nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Bản ghi hoặc ID tham chiếu không tồn tại khi được phép tra cứu; PH có CuaMinh có thể nhận 403 trước handler.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Trùng SĐT/tài khoản/hồ sơ PH, không có NV tiếp nhận, nguồn/trạng thái hiện tại không cho phép thao tác hoặc chuyển trạng thái không hợp lệ (kể cả lặp cùng trạng thái).',
  })
  create(
    @Body() dto: CreateRequestDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestDetailDto> {
    return this.requests.create(dto, user);
  }

  @Get()
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Danh sách yêu cầu theo trạng thái và bộ lọc',
    description:
      'PH chỉ thấy YC thuộc người thanh toán của mình; query ID không mở rộng quyền. Filter dùng đủ 7 trạng thái Prisma; tìm mã không phân biệt hoa thường. Sắp ngayTiepNhan desc rồi id desc.',
  })
  @ApiOkResponse({ type: RequestListResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Tham số lọc hoặc phân trang không hợp lệ.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc không có quyền sở hữu; PH trên route có CuaMinh nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu.',
  })
  findAll(
    @Query() query: ListRequestsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestListResponseDto> {
    return this.requests.findAll(query, user);
  }

  @Get(':id')
  @Roles(VaiTro.QUAN_LY, VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @CuaMinh('YEU_CAU')
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID số nguyên dương',
    example: 1,
  })
  @ApiOperation({
    summary: 'Chi tiết yêu cầu tìm gia sư',
    description:
      'PH chỉ xem YC sở hữu; trả nhu cầu, ID học viên và người thanh toán, không lộ thông tin tài khoản.',
  })
  @ApiOkResponse({ type: RequestDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ID đường dẫn không hợp lệ.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc không có quyền sở hữu; PH trên route có CuaMinh nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Bản ghi hoặc ID tham chiếu không tồn tại khi được phép tra cứu; PH có CuaMinh có thể nhận 403 trước handler.',
  })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<RequestDetailDto> {
    return this.requests.findOne(id);
  }

  @Patch(':id')
  @Roles(VaiTro.DIEU_PHOI)
  @ApiCookieAuth()
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID số nguyên dương',
    example: 1,
  })
  @ApiOperation({
    summary: 'Sửa nhu cầu hoặc nhân viên phụ trách',
    description:
      'Chỉ MOI, DA_TU_VAN, DANG_TIM_GS; trạng thái khác trả 409. Body nhuCau lồng, từng trường optional. Điều phối viên có thể tự nhận yêu cầu chưa có người phụ trách; chỉ người đang phụ trách được bàn giao yêu cầu đã phân công và phải gửi lyDo (1–500 ký tự). Không đổi người thanh toán, học viên, kênh, mã, ngày tiếp nhận hoặc trạng thái. Kiểm tra sau merge: TAI_NHA phải có địa chỉ hợp lệ kể cả địa chỉ cũ; không bắt gửi lại khi PATCH. Thay đổi người phụ trách ghi nhật ký.',
  })
  @ApiOkResponse({ type: RequestDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Dữ liệu DTO, query hoặc ID không hợp lệ. Nhu cầu: môn phải tồn tại, đang dùng và áp dụng đúng cấp (tiểu học chỉ nhóm năng khiếu/kỹ năng); địa chỉ bắt buộc khi tại nhà; kết thúc sau bắt đầu cùng ngày, khung giờ không chồng nhau.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc không có quyền sở hữu; PH trên route có CuaMinh nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Bản ghi hoặc ID tham chiếu không tồn tại khi được phép tra cứu; PH có CuaMinh có thể nhận 403 trước handler.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Trùng SĐT/tài khoản/hồ sơ PH, không có NV tiếp nhận, nguồn/trạng thái hiện tại không cho phép thao tác hoặc chuyển trạng thái không hợp lệ (kể cả lặp cùng trạng thái).',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRequestDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestDetailDto> {
    return this.requests.update(id, dto, user);
  }

  @Patch(':id/status')
  @Roles(VaiTro.DIEU_PHOI, VaiTro.PHU_HUYNH)
  @ApiCookieAuth()
  @CuaMinh('YEU_CAU')
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID số nguyên dương',
    example: 1,
  })
  @ApiOperation({
    summary: 'Cập nhật trạng thái yêu cầu giai đoạn đầu',
    description:
      'DIEU_PHOI: MOI → DA_TU_VAN → DANG_TIM_GS; DIEU_PHOI hoặc PH sở hữu: từ bất kỳ trạng thái đang xử lý nào (MOI, DA_TU_VAN, DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU) → HUY, bắt buộc lý do (nếu đang có lớp HOC_THU mở sẽ tự hủy đồng bộ). PH chuyển tiến trả 403. Đích chỉ DA_TU_VAN/DANG_TIM_GS/HUY; enum sai hoặc lý do không hợp lệ trả 400. Nhảy bước, chuyển ngược, lặp chính trạng thái, mở lại HUY hoặc nguồn THANH_CONG/HUY trả 409. Auth/quyền sở hữu kiểm tra trước chuyển trạng thái; thay đổi được ghi nhật ký.',
  })
  @ApiOkResponse({ type: RequestDetailDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'ID hoặc trạng thái đích không hợp lệ; HUY thiếu lý do, lý do chỉ có khoảng trắng/quá 500 ký tự, hoặc gửi lý do ở đích khác HUY.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Chưa đăng nhập hoặc access token không hợp lệ/hết hạn',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description:
      'Sai vai trò hoặc không có quyền sở hữu; PH trên route có CuaMinh nhận 403 cả khi ID không tồn tại để tránh dò dữ liệu.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Bản ghi hoặc ID tham chiếu không tồn tại khi được phép tra cứu; PH có CuaMinh có thể nhận 403 trước handler.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'Trùng SĐT/tài khoản/hồ sơ PH, không có NV tiếp nhận, nguồn/trạng thái hiện tại không cho phép thao tác hoặc chuyển trạng thái không hợp lệ (kể cả lặp cùng trạng thái).',
  })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRequestStatusDto,
    @CurrentUser() user: AuthUser,
  ): Promise<RequestDetailDto> {
    return this.requests.updateStatus(id, dto, user);
  }
}
