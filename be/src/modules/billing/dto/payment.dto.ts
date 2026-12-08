import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import {
  PhuongThucThanhToan,
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
} from '../../../common/enums/tai-chinh.enum.js';
import { FinancePayerRefDto, FinanceStaffRefDto } from './finance-ref.dto.js';
import {
  LyDoBatBuoc,
  MA_GIAO_DICH_TOI_DA,
  SO_TIEN_TOI_DA,
} from './tai-chinh.validators.js';

/** Body cho POST /payments – lập phiếu thu PTxxxxx (Mục 4.2.18). */
export class CreatePaymentDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 41 })
  @IsInt()
  @Min(1)
  phieuHocPhiId: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: SO_TIEN_TOI_DA,
    description: 'Số tiền thu (VNĐ), > 0 và không vượt conNo hiện tại của phiếu',
    example: 1300000,
  })
  @IsInt()
  @Min(1)
  @Max(SO_TIEN_TOI_DA)
  soTien: number;

  @ApiProperty({
    type: String,
    format: 'date',
    description:
      'Ngày phụ huynh trả tiền (YYYY-MM-DD, giờ Việt Nam); không ở tương lai',
    example: '2026-12-05',
  })
  @Matches(NGAY_YYYY_MM_DD, {
    message: 'ngayThanhToan phải có dạng YYYY-MM-DD',
  })
  @IsISO8601({ strict: true })
  ngayThanhToan: string;

  @ApiProperty({
    enum: PhuongThucThanhToan,
    enumName: 'PhuongThucThanhToan',
    example: PhuongThucThanhToan.CHUYEN_KHOAN,
  })
  @IsEnum(PhuongThucThanhToan)
  phuongThuc: PhuongThucThanhToan;

  @ApiPropertyOptional({
    description: 'Mã giao dịch ngân hàng – bắt buộc khi CHUYEN_KHOAN',
    maxLength: MA_GIAO_DICH_TOI_DA,
    example: 'FT26339123456',
  })
  @ValidateIf(
    (o: CreatePaymentDto) =>
      o.phuongThuc === PhuongThucThanhToan.CHUYEN_KHOAN ||
      o.maGiaoDich !== undefined,
  )
  @IsString()
  @Matches(/\S/, { message: 'maGiaoDich không được để trống' })
  @MaxLength(MA_GIAO_DICH_TOI_DA)
  maGiaoDich?: string;
}

/** Body cho POST /payments/:id/cancel – hủy phiếu thu ghi sai (không xóa). */
export class CancelPaymentDto {
  @ApiProperty({
    description: 'Lý do hủy phiếu thu (1–500 ký tự)',
    example: 'Ghi nhầm số tiền, sẽ lập lại phiếu thu đúng',
  })
  @LyDoBatBuoc()
  lyDoHuy: string;
}

export class PaymentInvoiceRefDto {
  @ApiProperty({ type: 'integer', example: 41 })
  id: number;

  @ApiProperty({ example: 'HP-2611-0041' })
  ma: string;

  @ApiProperty({ example: '2026-11' })
  kyThang: string;
}

/** Một phiếu thu (dòng trong danh sách và trong chi tiết phiếu học phí). */
export class PaymentSummaryDto {
  @ApiProperty({ type: 'integer', example: 57 })
  id: number;

  @ApiProperty({ example: 'PT00057' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 1300000 })
  soTien: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-05' })
  ngayThanhToan: string;

  @ApiProperty({
    enum: PhuongThucThanhToan,
    enumName: 'PhuongThucThanhToan',
    example: PhuongThucThanhToan.CHUYEN_KHOAN,
  })
  phuongThuc: PhuongThucThanhToan;

  @ApiProperty({ type: String, nullable: true, example: 'FT26339123456' })
  maGiaoDich: string | null;

  @ApiProperty({
    enum: TrangThaiPhieuThu,
    enumName: 'TrangThaiPhieuThu',
    example: TrangThaiPhieuThu.HOP_LE,
  })
  trangThai: TrangThaiPhieuThu;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoHuy: string | null;

  @ApiProperty({ type: FinanceStaffRefDto })
  nguoiGhiNhan: FinanceStaffRefDto;
}

/** Phiếu thu kèm phiếu học phí và người thanh toán (GET /payments). */
export class PaymentDto extends PaymentSummaryDto {
  @ApiProperty({ type: PaymentInvoiceRefDto })
  phieuHocPhi: PaymentInvoiceRefDto;

  @ApiProperty({ type: FinancePayerRefDto })
  nguoiThanhToan: FinancePayerRefDto;
}

/** Số liệu phiếu học phí sau khi ghi hoặc hủy phiếu thu (hệ thống tự tính). */
export class InvoicePaymentStatusDto {
  @ApiProperty({ type: 'integer', example: 41 })
  id: number;

  @ApiProperty({ example: 'HP-2611-0041' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 1300000 })
  tongTien: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng soTien các phiếu thu HOP_LE',
    example: 1300000,
  })
  daThanhToan: number;

  @ApiProperty({ type: 'integer', example: 0 })
  conNo: number;

  @ApiProperty({
    enum: TrangThaiPhieuHocPhi,
    enumName: 'TrangThaiPhieuHocPhi',
    example: TrangThaiPhieuHocPhi.DA_THANH_TOAN,
  })
  trangThai: TrangThaiPhieuHocPhi;
}

/** Kết quả POST /payments và POST /payments/:id/cancel. */
export class PaymentResultDto {
  @ApiProperty({ type: PaymentDto })
  phieuThu: PaymentDto;

  @ApiProperty({ type: InvoicePaymentStatusDto })
  phieuHocPhi: InvoicePaymentStatusDto;
}

/** Query lọc và phân trang danh sách phiếu thu (GET /payments). */
export class ListPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 41 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  phieuHocPhiId?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description: 'ID NguoiThanhToan (chỉ QUAN_LY / DIEU_PHOI)',
    example: 7,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nguoiThanhToanId?: number;

  @ApiPropertyOptional({
    enum: PhuongThucThanhToan,
    enumName: 'PhuongThucThanhToan',
    example: PhuongThucThanhToan.TIEN_MAT,
  })
  @IsOptional()
  @IsEnum(PhuongThucThanhToan)
  phuongThuc?: PhuongThucThanhToan;

  @ApiPropertyOptional({
    enum: TrangThaiPhieuThu,
    enumName: 'TrangThaiPhieuThu',
    example: TrangThaiPhieuThu.HOP_LE,
  })
  @IsOptional()
  @IsEnum(TrangThaiPhieuThu)
  trangThai?: TrangThaiPhieuThu;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Lọc ngayThanhToan từ ngày (YYYY-MM-DD, tính cả ngày này)',
    example: '2026-12-01',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'tuNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  tuNgay?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'Lọc ngayThanhToan đến ngày (YYYY-MM-DD, tính cả ngày này); không nhỏ hơn tuNgay',
    example: '2026-12-31',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'denNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  denNgay?: string;

  @ApiPropertyOptional({
    description:
      'Tìm theo mã phiếu thu, mã phiếu học phí, mã giao dịch hoặc tên người thanh toán',
    maxLength: 100,
    example: 'PT00057',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class PaymentListResponseDto {
  @ApiProperty({ type: [PaymentDto] })
  items: PaymentDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng soTien các phiếu thu HOP_LE khớp bộ lọc (mọi trang)',
    example: 1300000,
  })
  tongSoTienHopLe: number;
}
