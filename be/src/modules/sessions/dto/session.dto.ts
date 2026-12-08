import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateBy,
} from 'class-validator';
import {
  KY_THANG_YYYY_MM,
  NGAY_YYYY_MM_DD,
} from '../../../common/dto/ngay.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import {
  BenNghi,
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { LoaiNguoiThanhToan } from '../../../common/enums/tai-chinh.enum.js';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';

function DenNgayKhongTruocTuNgay(): PropertyDecorator {
  return ValidateBy({
    name: 'denNgayKhongTruocTuNgay',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { tuNgay?: unknown } | undefined;
        if (
          typeof value !== 'string' ||
          typeof dto?.tuNgay !== 'string' ||
          !NGAY_YYYY_MM_DD.test(value) ||
          !NGAY_YYYY_MM_DD.test(dto.tuNgay)
        ) {
          return true;
        }
        return value >= dto.tuNgay;
      },
      defaultMessage: () => 'denNgay không được nhỏ hơn tuNgay',
    },
  });
}

/** Query lọc và phân trang danh sách buổi học (GET /sessions). */
export class ListSessionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description: 'Lọc theo ID lớp học',
    example: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lopHocId?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description:
      'Lọc theo ID gia sư thực dạy (chỉ áp dụng cho QUAN_LY / DIEU_PHOI; bị bỏ qua với GIA_SU và PHU_HUYNH)',
    example: 16,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description:
      'Lọc theo ID học viên; với PHU_HUYNH nếu học viên không thuộc tài khoản đang đăng nhập trả 403',
    example: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  hocVienId?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày bắt đầu lọc theo thoiGianBatDau (YYYY-MM-DD, múi giờ Asia/Ho_Chi_Minh)',
    example: '2026-12-01',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'tuNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  tuNgay?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày kết thúc lọc theo thoiGianBatDau (YYYY-MM-DD, múi giờ Asia/Ho_Chi_Minh; không được nhỏ hơn tuNgay)',
    example: '2026-12-31',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'denNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  @DenNgayKhongTruocTuNgay()
  denNgay?: string;

  @ApiPropertyOptional({
    enum: LoaiBuoiHoc,
    enumName: 'LoaiBuoiHoc',
    example: LoaiBuoiHoc.THUONG,
  })
  @IsOptional()
  @IsEnum(LoaiBuoiHoc)
  loai?: LoaiBuoiHoc;

  @ApiPropertyOptional({
    enum: TrangThaiBuoiHoc,
    enumName: 'TrangThaiBuoiHoc',
    example: TrangThaiBuoiHoc.DA_DIEN_RA,
  })
  @IsOptional()
  @IsEnum(TrangThaiBuoiHoc)
  trangThai?: TrangThaiBuoiHoc;

  @ApiPropertyOptional({
    enum: TrangThaiXacNhanBuoiHoc,
    enumName: 'TrangThaiXacNhanBuoiHoc',
    description:
      'Lọc các buổi có ít nhất 1 XacNhanBuoiHoc khớp trạng thái (với PHU_HUYNH chỉ xét bản ghi thuộc người thanh toán gắn với tài khoản đang đăng nhập)',
    example: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
  })
  @IsOptional()
  @IsEnum(TrangThaiXacNhanBuoiHoc)
  trangThaiXacNhan?: TrangThaiXacNhanBuoiHoc;

  @ApiPropertyOptional({
    description:
      'Tìm theo mã buổi (BHxxxxxx), mã lớp (LPxxxxx), tên môn học, tên gia sư hoặc tên học viên',
    maxLength: 100,
    example: 'BH000201',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SessionClassRefDto {
  @ApiProperty({ type: 'integer', example: 12 })
  id: number;

  @ApiProperty({ example: 'LP00012' })
  ma: string;

  @ApiProperty({ example: 'Toán' })
  tenMonHoc: string;

  @ApiProperty({
    enum: HinhThucHoc,
    enumName: 'HinhThucHoc',
    example: HinhThucHoc.TAI_NHA,
  })
  hinhThuc: HinhThucHoc;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '123 Nguyễn Văn Cừ, Q.5, TP.HCM',
  })
  diaDiem: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  urlHocOnline: string | null;
}

export class SessionTutorRefDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;
}

export class SessionStudentRefDto {
  @ApiProperty({ type: 'integer', example: 5 })
  id: number;

  @ApiProperty({ example: 'HV00005' })
  ma: string;

  @ApiProperty({ example: 'Nguyễn Gia Bảo' })
  hoTen: string;
}

export class SessionPayerRefDto {
  @ApiProperty({
    type: 'integer',
    description: 'ID NguoiThanhToan',
    example: 7,
  })
  id: number;

  @ApiProperty({
    enum: LoaiNguoiThanhToan,
    enumName: 'LoaiNguoiThanhToan',
    example: LoaiNguoiThanhToan.PHU_HUYNH,
  })
  loai: LoaiNguoiThanhToan;

  @ApiProperty({
    description: 'Mã phụ huynh (PHxxxxx) hoặc mã học viên (HVxxxxx)',
    example: 'PH00007',
  })
  ma: string;

  @ApiProperty({ example: 'Nguyễn Thị Lan' })
  hoTen: string;
}

export class SessionStaffRefDto {
  @ApiProperty({ type: 'integer', example: 2 })
  id: number;

  @ApiProperty({ example: 'NV002' })
  ma: string;

  @ApiProperty({ example: 'Trần Minh Anh' })
  hoTen: string;
}

/** Tóm tắt buổi gốc hoặc buổi học bù liên kết. */
export class SessionBriefRefDto {
  @ApiProperty({ type: 'integer', example: 205 })
  id: number;

  @ApiProperty({ example: 'BH000205' })
  ma: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-10T11:00:00.000Z',
  })
  thoiGianBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-10T12:30:00.000Z',
  })
  thoiGianKetThuc: string;

  @ApiProperty({
    enum: LoaiBuoiHoc,
    enumName: 'LoaiBuoiHoc',
    example: LoaiBuoiHoc.HOC_BU,
  })
  loai: LoaiBuoiHoc;

  @ApiProperty({
    enum: TrangThaiBuoiHoc,
    enumName: 'TrangThaiBuoiHoc',
    example: TrangThaiBuoiHoc.CHUA_DIEN_RA,
  })
  trangThai: TrangThaiBuoiHoc;
}

/** Một dòng điểm danh học viên trong buổi học (DiemDanh). */
export class SessionAttendanceItemDto {
  @ApiProperty({ type: 'integer', example: 455 })
  id: number;

  @ApiProperty({ type: 'integer', example: 21 })
  ghiDanhId: number;

  @ApiProperty({ type: SessionStudentRefDto })
  hocVien: SessionStudentRefDto;

  @ApiProperty({ type: 'integer', example: 7 })
  nguoiThanhToanId: number;

  @ApiProperty({
    enum: TrangThaiDiemDanh,
    enumName: 'TrangThaiDiemDanh',
    example: TrangThaiDiemDanh.CO_MAT,
  })
  trangThai: TrangThaiDiemDanh;

  @ApiProperty({ type: String, nullable: true, example: 'Học tập trung' })
  ghiChu: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Đơn giá học phí/buổi (VNĐ) chụp lại; trả về null với vai trò GIA_SU',
    example: 200000,
  })
  donGiaSnapshot: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Hệ số tính phí theo thang phần trăm (0 | 50 | 100); trả về null với vai trò GIA_SU',
    example: 100,
  })
  heSoTinhPhi: number | null;
}

/** Một dòng xác nhận buổi học theo người thanh toán (XacNhanBuoiHoc). */
export class SessionConfirmationItemDto {
  @ApiProperty({ type: 'integer', example: 88 })
  id: number;

  @ApiProperty({ type: SessionPayerRefDto })
  nguoiThanhToan: SessionPayerRefDto;

  @ApiProperty({
    enum: TrangThaiXacNhanBuoiHoc,
    enumName: 'TrangThaiXacNhanBuoiHoc',
    example: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
  })
  trangThai: TrangThaiXacNhanBuoiHoc;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  thoiDiemPhanHoi: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  noiDungPhanDoi: string | null;

  @ApiProperty({ type: SessionStaffRefDto, nullable: true })
  nhanVienXuLy: SessionStaffRefDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  thoiDiemXuLy: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoXuLy: string | null;

  @ApiProperty({
    description:
      'true khi bất kỳ DiemDanh nào của người thanh toán này trong buổi đã gắn PhieuHocPhi ở trạng thái DA_PHAT_HANH | THANH_TOAN_MOT_PHAN | DA_THANH_TOAN | QUA_HAN | DA_HUY',
    example: false,
  })
  daKhoaHocPhi: boolean;
}

/** Một dòng buổi học trong danh sách (GET /sessions). */
export class SessionSummaryDto {
  @ApiProperty({ type: 'integer', example: 201 })
  id: number;

  @ApiProperty({ example: 'BH000201' })
  ma: string;

  @ApiProperty({ type: SessionClassRefDto })
  lopHoc: SessionClassRefDto;

  @ApiProperty({ type: SessionTutorRefDto })
  giaSuThucDay: SessionTutorRefDto;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T11:00:00.000Z',
  })
  thoiGianBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T12:30:00.000Z',
  })
  thoiGianKetThuc: string;

  @ApiProperty({
    enum: LoaiBuoiHoc,
    enumName: 'LoaiBuoiHoc',
    example: LoaiBuoiHoc.THUONG,
  })
  loai: LoaiBuoiHoc;

  @ApiProperty({
    enum: TrangThaiBuoiHoc,
    enumName: 'TrangThaiBuoiHoc',
    example: TrangThaiBuoiHoc.DA_DIEN_RA,
  })
  trangThai: TrangThaiBuoiHoc;

  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    nullable: true,
    example: null,
  })
  ketQuaHocThu: KetQuaHocThu | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'ID buổi gốc nếu đây là buổi HOC_BU',
    example: null,
  })
  buoiGocId: number | null;

  @ApiProperty({
    enum: BenNghi,
    enumName: 'BenNghi',
    nullable: true,
    example: null,
  })
  benNghi: BenNghi | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoNghi: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  thoiDiemBaoNghi: string | null;

  @ApiProperty({
    type: 'integer',
    description:
      'Số học viên CO_MAT (mặc định 0 khi chưa điểm danh; với PHU_HUYNH chỉ đếm học viên thuộc tài khoản của mình)',
    example: 1,
  })
  soHocVienCoMat: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Tổng số học viên VANG_CO_PHEP + VANG_KHONG_PHEP (mặc định 0 khi chưa điểm danh; với PHU_HUYNH chỉ đếm học viên thuộc tài khoản của mình)',
    example: 0,
  })
  soHocVienVang: number;

  @ApiProperty({
    enum: TrangThaiXacNhanBuoiHoc,
    enumName: 'TrangThaiXacNhanBuoiHoc',
    nullable: true,
    description:
      'null khi chưa có XacNhanBuoiHoc; ưu tiên PHAN_DOI → CHUA_XAC_NHAN → DA_XAC_NHAN → TU_DONG_XAC_NHAN (với PHU_HUYNH chỉ xét bản ghi thuộc tài khoản của mình)',
    example: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
  })
  trangThaiXacNhanTongHop: TrangThaiXacNhanBuoiHoc | null;
}

export class SessionListResponseDto {
  @ApiProperty({ type: [SessionSummaryDto] })
  items: SessionSummaryDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}

/** Chi tiết một buổi học (GET /sessions/:id và kết quả các thao tác cập nhật). */
export class SessionDetailDto extends SessionSummaryDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Ôn tập phương trình bậc hai và bài tập vận dụng',
  })
  noiDungDaDay: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Làm bài 1–5 trang 42 SGK',
  })
  baiTap: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Học viên nắm bài tốt, cần luyện thêm tính nhẩm',
  })
  nhanXet: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Thù lao gia sư chụp lại (VNĐ); trả về null với vai trò PHU_HUYNH',
    example: 180000,
  })
  thuLaoSnapshot: number | null;

  @ApiProperty({
    type: String,
    pattern: KY_THANG_YYYY_MM.source,
    nullable: true,
    description: 'Kỳ thù lao YYYY-MM; trả về null với vai trò PHU_HUYNH',
    example: '2026-12',
  })
  kyThuLao: string | null;

  @ApiProperty({
    description:
      'true khi buổi gắn BangThuLao (DA_CHOT | DA_CHI_TRA) hoặc có ít nhất 1 người thanh toán đã khóa học phí (daKhoaHocPhi = true)',
    example: false,
  })
  daKhoaTaiChinh: boolean;

  @ApiProperty({ type: SessionBriefRefDto, nullable: true })
  buoiGoc: SessionBriefRefDto | null;

  @ApiProperty({ type: [SessionBriefRefDto] })
  cacBuoiHocBu: SessionBriefRefDto[];

  @ApiProperty({
    type: [SessionAttendanceItemDto],
    description:
      'Danh sách điểm danh từng học viên (với PHU_HUYNH chỉ gồm học viên thuộc người thanh toán gắn với tài khoản đang đăng nhập)',
  })
  diemDanh: SessionAttendanceItemDto[];

  @ApiProperty({
    type: [SessionConfirmationItemDto],
    description:
      'Danh sách xác nhận theo từng người thanh toán (với PHU_HUYNH chỉ gồm bản ghi thuộc người thanh toán gắn với tài khoản đang đăng nhập)',
  })
  xacNhan: SessionConfirmationItemDto[];
}
