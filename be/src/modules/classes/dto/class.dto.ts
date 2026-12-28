import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import {
  LoaiPhanCong,
  TrangThaiGhiDanh,
  TrangThaiLopHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { CapHoc } from '../../../common/enums/mon-hoc.enum.js';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';
import { ClassPauseInfoDto } from './class-lifecycle.dto.js';
import { ClassSessionSummaryDto } from './class-session-summary.dto.js';
import { FixedScheduleDto } from './fixed-schedule.dto.js';
import { TrialParentFeedbackDto } from './trial-feedback.dto.js';

/** Query lọc và phân trang danh sách lớp học (GET /classes). */
export class ListClassesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.DANG_HOC,
  })
  @IsOptional()
  @IsEnum(TrangThaiLopHoc)
  trangThai?: TrangThaiLopHoc;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monHocId?: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  yeuCauId?: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 16 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId?: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  hocVienId?: number;

  @ApiPropertyOptional({
    description: 'Tìm theo mã lớp, tên môn học, tên gia sư hoặc tên học viên',
    maxLength: 100,
    example: 'LP00012',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class ClassSubjectRefDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ example: 'MH01' })
  ma: string;

  @ApiProperty({ example: 'Toán' })
  ten: string;
}

export class ClassStaffRefDto {
  @ApiProperty({ type: 'integer', example: 2 })
  id: number;

  @ApiProperty({ example: 'NV002' })
  ma: string;

  @ApiProperty({ example: 'Trần Minh Anh' })
  hoTen: string;
}

export class ClassTutorSummaryRefDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;
}

export class ClassTutorDetailRefDto extends ClassTutorSummaryRefDto {
  @ApiProperty({
    description: 'SĐT gia sư (đã mở sau khi gia sư nhận lớp ở W3-C1)',
    example: '0903826154',
  })
  soDienThoai: string;
}

export class ClassStudentRefDto {
  @ApiProperty({ type: 'integer', example: 5 })
  id: number;

  @ApiProperty({ example: 'HV00005' })
  ma: string;

  @ApiProperty({ example: 'Nguyễn Gia Bảo' })
  hoTen: string;

  @ApiProperty({ enum: CapHoc, enumName: 'CapHoc', example: CapHoc.THCS })
  capHoc: CapHoc;

  @ApiProperty({ example: 'Lớp 8' })
  khoiLop: string;
}

/** Phân công gia sư hiện hành của lớp (Mục 4.2.11). */
export class ClassAssignmentDto {
  @ApiProperty({ type: 'integer', example: 21 })
  id: number;

  @ApiProperty({ example: 'PC00021' })
  ma: string;

  @ApiProperty({ type: ClassTutorDetailRefDto })
  giaSu: ClassTutorDetailRefDto;

  @ApiProperty({
    enum: LoaiPhanCong,
    enumName: 'LoaiPhanCong',
    example: LoaiPhanCong.CHINH,
  })
  loai: LoaiPhanCong;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  hieuLucTuNgay: string;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null })
  hieuLucDenNgay: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Thù lao mỗi buổi (VNĐ). Trả null cho vai trò PHU_HUYNH để tránh lộ biên lợi nhuận.',
    example: 180000,
  })
  thuLaoMoiBuoi: number | null;
}

/** Ghi danh một học viên trong lớp kèm học phí hiện hành (Mục 4.2.10). */
export class ClassEnrollmentDto {
  @ApiProperty({ type: 'integer', example: 31 })
  id: number;

  @ApiProperty({ example: 'GD00031' })
  ma: string;

  @ApiProperty({ type: ClassStudentRefDto })
  hocVien: ClassStudentRefDto;

  @ApiProperty({ type: 'integer', example: 4 })
  nguoiThanhToanId: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  hieuLucTuNgay: string;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null })
  hieuLucDenNgay: string | null;

  @ApiProperty({
    enum: TrangThaiGhiDanh,
    enumName: 'TrangThaiGhiDanh',
    example: TrangThaiGhiDanh.DANG_HOC,
  })
  trangThai: TrangThaiGhiDanh;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Học phí mỗi buổi hiện hành (VNĐ). Trả null cho vai trò GIA_SU để tránh lộ biên lợi nhuận.',
    example: 250000,
  })
  hocPhiMoiBuoi: number | null;
}

export class ClassPayerContactDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ type: String, nullable: true, example: 'PH00001' })
  ma: string | null;

  @ApiProperty({ example: 'Nguyễn Văn An' })
  hoTen: string;

  @ApiProperty({ type: String, nullable: true, example: '0912345678' })
  soDienThoai: string | null;
}

/** Một dòng tóm tắt lớp trong danh sách GET /classes. */
export class ClassSummaryDto {
  @ApiProperty({ type: 'integer', example: 12 })
  id: number;

  @ApiProperty({ example: 'LP00012' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 12 })
  yeuCauId: number;

  @ApiProperty({ example: 'YC00012' })
  maYeuCau: string;

  @ApiProperty({ type: ClassSubjectRefDto })
  monHoc: ClassSubjectRefDto;

  @ApiProperty({ enum: CapHoc, enumName: 'CapHoc', example: CapHoc.THCS })
  capHoc: CapHoc;

  @ApiProperty({ example: 'Lớp 8' })
  khoiLop: string;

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

  @ApiProperty({ type: 'integer', example: 2 })
  soBuoiMoiTuan: number;

  @ApiProperty({ type: 'integer', example: 90 })
  thoiLuongPhut: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  ngayBatDau: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.HOC_THU,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({ type: ClassTutorSummaryRefDto, nullable: true })
  giaSuHienTai: ClassTutorSummaryRefDto | null;

  @ApiProperty({
    type: ClassPayerContactDto,
    nullable: true,
    description:
      'Thông tin phụ huynh hoặc học viên tự thanh toán của lớp. Ẩn SĐT với vai trò GIA_SU.',
  })
  phuHuynh: ClassPayerContactDto | null;

  @ApiProperty({ type: 'integer', example: 1 })
  soHocVienDangHoc: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Học phí mỗi buổi đại diện (VNĐ). Trả null cho vai trò GIA_SU.',
    example: 250000,
  })
  hocPhiMoiBuoi: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Thù lao mỗi buổi hiện hành (VNĐ). Trả null cho vai trò PHU_HUYNH.',
    example: 180000,
  })
  thuLaoMoiBuoi: number | null;
}

/** Danh sách lớp phân trang (GET /classes). */
export class ClassListResponseDto {
  @ApiProperty({ type: [ClassSummaryDto] })
  items: ClassSummaryDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}

/** Chi tiết đầy đủ một lớp học (GET /classes/:id). */
export class ClassDetailDto {
  @ApiProperty({ type: 'integer', example: 12 })
  id: number;

  @ApiProperty({ example: 'LP00012' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 12 })
  yeuCauId: number;

  @ApiProperty({ example: 'YC00012' })
  maYeuCau: string;

  @ApiProperty({ type: ClassSubjectRefDto })
  monHoc: ClassSubjectRefDto;

  @ApiProperty({ type: ClassStaffRefDto })
  nhanVienPhuTrach: ClassStaffRefDto;

  @ApiProperty({
    type: ClassPayerContactDto,
    nullable: true,
    description:
      'Thông tin phụ huynh hoặc học viên tự thanh toán của lớp. Ẩn SĐT với vai trò GIA_SU.',
  })
  phuHuynh: ClassPayerContactDto | null;

  @ApiProperty({ enum: CapHoc, enumName: 'CapHoc', example: CapHoc.THCS })
  capHoc: CapHoc;

  @ApiProperty({ example: 'Lớp 8' })
  khoiLop: string;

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

  @ApiProperty({ type: 'integer', example: 2 })
  soBuoiMoiTuan: number;

  @ApiProperty({ type: 'integer', example: 90 })
  thoiLuongPhut: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  ngayBatDau: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.HOC_THU,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Củng cố kiến thức hình học lớp 8',
  })
  mucTieu: string | null;

  @ApiProperty({ type: 'integer', nullable: true, example: 24 })
  soBuoiDuKien: number | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null })
  ngayKetThucDuKien: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoTamDungHoacHuy: string | null;

  @ApiProperty({ type: ClassAssignmentDto, nullable: true })
  phanCongHienTai: ClassAssignmentDto | null;

  @ApiProperty({
    type: ClassAssignmentDto,
    nullable: true,
    description: 'Phân công tiếp theo (chỉ điều phối và quản lý)',
  })
  phanCongSapToi: ClassAssignmentDto | null;

  @ApiProperty({ type: [ClassEnrollmentDto] })
  ghiDanh: ClassEnrollmentDto[];

  @ApiProperty({ type: [FixedScheduleDto] })
  lichCoDinhHienTai: FixedScheduleDto[];

  @ApiProperty({
    type: ClassSessionSummaryDto,
    nullable: true,
    description: 'Buổi học thử của lớp (null nếu mở thẳng lớp chính thức)',
  })
  buoiHocThu: ClassSessionSummaryDto | null;

  @ApiProperty({
    type: ClassPauseInfoDto,
    nullable: true,
    description:
      'Đợt tạm dừng đang áp dụng (ngày bắt đầu, ngày dự kiến học lại, quá hạn); null khi lớp không ở TAM_DUNG',
  })
  tamDung: ClassPauseInfoDto | null;

  @ApiProperty({
    type: TrialParentFeedbackDto,
    nullable: true,
    description:
      'Phản hồi học thử mới nhất của phụ huynh (DAT/KHONG_DAT + ghi chú/lý do); trả null với GIA_SU hoặc khi chưa có phản hồi',
  })
  phanHoiHocThuPhuHuynh: TrialParentFeedbackDto | null;
}
