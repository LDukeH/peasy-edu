import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import {
  LY_DO_TAI_CHINH_TOI_DA,
  LyDoBatBuoc,
  LyDoKhiCoDieuChinh,
  SO_TIEN_TOI_DA,
} from './tai-chinh.validators.js';

/** Body cho PATCH /billing/invoices/:id/adjustment – chỉ khi phiếu NHAP (Mục 4.2.17). */
export class AdjustInvoiceDto {
  @ApiProperty({
    type: 'integer',
    minimum: -SO_TIEN_TOI_DA,
    maximum: SO_TIEN_TOI_DA,
    description:
      'Khoản điều chỉnh (VNĐ): âm = giảm trừ, dương = truy thu, 0 = bỏ điều chỉnh. Ghi đè khoản cũ; tongTien sau điều chỉnh không được âm.',
    example: -100000,
  })
  @IsInt()
  @Min(-SO_TIEN_TOI_DA)
  @Max(SO_TIEN_TOI_DA)
  dieuChinh: number;

  @ApiPropertyOptional({
    description: 'Bắt buộc khi dieuChinh khác 0; không gửi khi dieuChinh = 0',
    maxLength: LY_DO_TAI_CHINH_TOI_DA,
    example: 'Giảm trừ phần trả thừa kỳ 2026-10',
  })
  @LyDoKhiCoDieuChinh()
  lyDoDieuChinh?: string;
}

/** Body cho POST /billing/invoices/:id/issue – kế toán rà soát và phát hành. */
export class IssueInvoiceDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'Đổi hạn thanh toán khi phát hành (YYYY-MM-DD, không trước hôm nay theo giờ Việt Nam). Bỏ trống = giữ hạn đã lập (ngày 10 tháng sau kỳ).',
    example: '2026-12-10',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, {
    message: 'hanThanhToan phải có dạng YYYY-MM-DD',
  })
  @IsISO8601({ strict: true })
  hanThanhToan?: string;
}

/** Body cho POST /billing/invoices/:id/cancel. */
export class CancelInvoiceDto {
  @ApiProperty({
    description: 'Lý do hủy phiếu (1–500 ký tự)',
    example: 'Phụ huynh được miễn học phí tháng này theo quyết định của chủ trung tâm',
  })
  @LyDoBatBuoc()
  lyDoHuy: string;
}
