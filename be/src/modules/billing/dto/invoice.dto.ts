import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { KY_THANG_YYYY_MM } from '../../../common/dto/ngay.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { TrangThaiDiemDanh } from '../../../common/enums/lop-hoc.enum.js';
import { TrangThaiPhieuHocPhi } from '../../../common/enums/tai-chinh.enum.js';
import {
  FinanceClassRefDto,
  FinancePayerRefDto,
  FinanceSessionRefDto,
  FinanceStaffRefDto,
  FinanceStudentRefDto,
} from './finance-ref.dto.js';
import { PaymentSummaryDto } from './payment.dto.js';

/** Query lọc và phân trang danh sách phiếu học phí (GET /billing/invoices). */
export class ListInvoicesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Kỳ YYYY-MM',
    pattern: KY_THANG_YYYY_MM.source,
    example: '2026-11',
  })
  @IsOptional()
  @Matches(KY_THANG_YYYY_MM, { message: 'kyThang phải có dạng YYYY-MM' })
  kyThang?: string;

  @ApiPropertyOptional({
    enum: TrangThaiPhieuHocPhi,
    enumName: 'TrangThaiPhieuHocPhi',
    example: TrangThaiPhieuHocPhi.DA_PHAT_HANH,
  })
  @IsOptional()
  @IsEnum(TrangThaiPhieuHocPhi)
  trangThai?: TrangThaiPhieuHocPhi;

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
    description:
      'Tìm theo mã phiếu (HP-YYMM-xxxx), mã/tên/SĐT người thanh toán',
    maxLength: 100,
    example: 'HP-2611',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

/** Một dòng phiếu học phí trong danh sách (Mục 4.2.17). */
export class InvoiceSummaryDto {
  @ApiProperty({ type: 'integer', example: 41 })
  id: number;

  @ApiProperty({ description: 'Mã HP-YYMM-xxxx', example: 'HP-2611-0041' })
  ma: string;

  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({ type: FinancePayerRefDto })
  nguoiThanhToan: FinancePayerRefDto;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng tiền phải thu (VNĐ) = Σ thành tiền lớp ± điều chỉnh',
    example: 1300000,
  })
  tongTien: number;

  @ApiProperty({ type: 'integer', example: 500000 })
  daThanhToan: number;

  @ApiProperty({ type: 'integer', example: 800000 })
  conNo: number;

  @ApiProperty({
    enum: TrangThaiPhieuHocPhi,
    enumName: 'TrangThaiPhieuHocPhi',
    description:
      'QUA_HAN: đã phát hành, chưa thu đủ và đã qua hanThanhToan (giờ Việt Nam)',
    example: TrangThaiPhieuHocPhi.THANH_TOAN_MOT_PHAN,
  })
  trangThai: TrangThaiPhieuHocPhi;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-01T01:00:00.000Z',
  })
  ngayLap: string;

  @ApiProperty({
    type: String,
    format: 'date',
    description: 'Mặc định ngày 10 của tháng sau kỳ (Bảng 32)',
    example: '2026-12-10',
  })
  hanThanhToan: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-03T02:00:00.000Z',
  })
  thoiDiemPhatHanh: string | null;
}

export class InvoiceTotalsDto {
  @ApiProperty({ type: 'integer', example: 23400000 })
  tongTien: number;

  @ApiProperty({ type: 'integer', example: 15000000 })
  daThanhToan: number;

  @ApiProperty({ type: 'integer', example: 8400000 })
  conNo: number;
}

export class InvoiceListResponseDto {
  @ApiProperty({ type: [InvoiceSummaryDto] })
  items: InvoiceSummaryDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;

  @ApiProperty({
    type: InvoiceTotalsDto,
    description:
      'Cộng dồn trên toàn bộ phiếu khớp bộ lọc (mọi trang), không tính phiếu DA_HUY',
  })
  tongHop: InvoiceTotalsDto;
}

/** Một buổi được đưa vào phiếu (ChiTietPhieuHocPhi – một dòng mỗi DiemDanh). */
export class InvoiceSessionLineDto {
  @ApiProperty({ type: 'integer', example: 301 })
  chiTietId: number;

  @ApiProperty({ type: 'integer', example: 455 })
  diemDanhId: number;

  @ApiProperty({ type: FinanceSessionRefDto })
  buoiHoc: FinanceSessionRefDto;

  @ApiProperty({
    enum: TrangThaiDiemDanh,
    enumName: 'TrangThaiDiemDanh',
    example: TrangThaiDiemDanh.CO_MAT,
  })
  trangThaiDiemDanh: TrangThaiDiemDanh;

  @ApiProperty({
    type: 'integer',
    description: 'Đơn giá học phí/buổi chụp lại lúc lập phiếu (VNĐ)',
    example: 200000,
  })
  donGiaSnapshot: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Hệ số % theo Bảng 18, một trong 100 / 50 / 0: 100 có mặt hoặc học thử ĐẠT, 50 vắng không phép, 0 vắng có phép hoặc học thử KHÔNG ĐẠT',
    example: 100,
  })
  heSoTinhPhi: number;

  @ApiProperty({
    type: 'integer',
    description: 'Math.floor(donGiaSnapshot × heSoTinhPhi / 100)',
    example: 200000,
  })
  thanhTien: number;
}

/** Chi tiết theo lớp – học viên: số buổi có mặt, vắng không phép, đơn giá, thành tiền (Mục 4.2.17). */
export class InvoiceClassLineDto {
  @ApiProperty({ type: FinanceClassRefDto })
  lopHoc: FinanceClassRefDto;

  @ApiProperty({ type: FinanceStudentRefDto })
  hocVien: FinanceStudentRefDto;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi tính 100% (có mặt, kể cả học thử ĐẠT)',
    example: 6,
  })
  soBuoiCoMat: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi vắng không phép (50%)',
    example: 1,
  })
  soBuoiVangKhongPhep: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi 0% vẫn liệt kê để phụ huynh đối chiếu (vắng có phép, học thử không đạt)',
    example: 1,
  })
  soBuoiKhongTinhPhi: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description:
      'Đơn giá/buổi nếu mọi buổi trong kỳ cùng giá; null nếu trong kỳ đổi giá (xem từng buổi)',
    example: 200000,
  })
  donGia: number | null;

  @ApiProperty({
    type: 'integer',
    description: 'Σ thanhTien các buổi – ví dụ (6 + 0,5) × 200.000 = 1.300.000',
    example: 1300000,
  })
  thanhTien: number;

  @ApiProperty({ type: [InvoiceSessionLineDto] })
  buoi: InvoiceSessionLineDto[];
}

/** Chi tiết một phiếu học phí (GET /billing/invoices/:id và kết quả các thao tác). */
export class InvoiceDetailDto extends InvoiceSummaryDto {
  @ApiProperty({ type: FinanceStaffRefDto })
  nguoiLap: FinanceStaffRefDto;

  @ApiProperty({
    type: 'integer',
    description: 'Σ thanhTien các lớp, trước điều chỉnh',
    example: 1300000,
  })
  tongThanhTienLop: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Khoản điều chỉnh (VNĐ): âm = giảm trừ, dương = truy thu',
    example: null,
  })
  dieuChinh: number | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoDieuChinh: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  thoiDiemHuy: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoHuy: string | null;

  @ApiProperty({ type: [InvoiceClassLineDto] })
  chiTiet: InvoiceClassLineDto[];

  @ApiProperty({
    type: [PaymentSummaryDto],
    description: 'Các phiếu thu của phiếu này (cả HOP_LE và DA_HUY), mới nhất trước',
  })
  phieuThu: PaymentSummaryDto[];
}
