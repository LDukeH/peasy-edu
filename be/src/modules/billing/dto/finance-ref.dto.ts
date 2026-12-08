import { ApiProperty } from '@nestjs/swagger';
import {
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { LoaiNguoiThanhToan } from '../../../common/enums/tai-chinh.enum.js';

/** Người thanh toán của phiếu học phí (Mục 4.2.17): phụ huynh hoặc học viên tự đứng tên. */
export class FinancePayerRefDto {
  @ApiProperty({
    type: 'integer',
    description: 'ID NguoiThanhToan (không phải ID phụ huynh/học viên)',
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
    example: 'PH00015',
  })
  ma: string;

  @ApiProperty({ example: 'Nguyễn Thị Lan' })
  hoTen: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'SĐT liên hệ thanh toán; null nếu học viên tự đứng tên chưa có SĐT',
    example: '0912000001',
  })
  soDienThoai: string | null;
}

/** Nhân viên lập phiếu / ghi nhận thu / chi trả thù lao. */
export class FinanceStaffRefDto {
  @ApiProperty({ type: 'integer', example: 3 })
  id: number;

  @ApiProperty({ example: 'NV003' })
  ma: string;

  @ApiProperty({ example: 'Lê Thu Trang' })
  hoTen: string;
}

export class FinanceTutorRefDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;
}

export class FinanceStudentRefDto {
  @ApiProperty({ type: 'integer', example: 5 })
  id: number;

  @ApiProperty({ example: 'HV00005' })
  ma: string;

  @ApiProperty({ example: 'Nguyễn Gia Bảo' })
  hoTen: string;
}

export class FinanceClassRefDto {
  @ApiProperty({ type: 'integer', example: 12 })
  id: number;

  @ApiProperty({ example: 'LP00012' })
  ma: string;

  @ApiProperty({ example: 'Toán' })
  tenMonHoc: string;
}

/** Buổi học được tính tiền (chỉ buổi đã xác nhận – Mục 6.6, 6.7). */
export class FinanceSessionRefDto {
  @ApiProperty({ type: 'integer', example: 201 })
  id: number;

  @ApiProperty({ example: 'BH000201' })
  ma: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-03T11:00:00.000Z',
  })
  thoiGianBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-03T12:30:00.000Z',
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
}
