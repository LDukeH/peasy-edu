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
} from 'class-validator';
import { KY_THANG_YYYY_MM, NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { KetQuaHocThu } from '../../../common/enums/lop-hoc.enum.js';
import { TrangThaiBangThuLao } from '../../../common/enums/tai-chinh.enum.js';
import {
  FinanceClassRefDto,
  FinanceSessionRefDto,
  FinanceStaffRefDto,
  FinanceTutorRefDto,
} from './finance-ref.dto.js';
import {
  LY_DO_TAI_CHINH_TOI_DA,
  LyDoKhiCoDieuChinh,
  MA_GIAO_DICH_TOI_DA,
  SO_TIEN_TOI_DA,
} from './tai-chinh.validators.js';

/** Query lọc và phân trang danh sách bảng thù lao (GET /payrolls). */
export class ListPayrollsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Kỳ YYYY-MM',
    pattern: KY_THANG_YYYY_MM.source,
    example: '2026-11',
  })
  @IsOptional()
  @Matches(KY_THANG_YYYY_MM, { message: 'kyThang phải có dạng YYYY-MM' })
  kyThang?: string;

  @ApiPropertyOptional({
    enum: TrangThaiBangThuLao,
    enumName: 'TrangThaiBangThuLao',
    example: TrangThaiBangThuLao.NHAP,
  })
  @IsOptional()
  @IsEnum(TrangThaiBangThuLao)
  trangThai?: TrangThaiBangThuLao;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description: 'Chỉ QUAN_LY / DIEU_PHOI',
    example: 16,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId?: number;

  @ApiPropertyOptional({
    description: 'Tìm theo mã bảng (TL-YYMM-xxxx), mã hoặc tên gia sư',
    maxLength: 100,
    example: 'TL-2611',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

/** Một dòng bảng thù lao trong danh sách (Mục 4.2.19). */
export class PayrollSummaryDto {
  @ApiProperty({ type: 'integer', example: 9 })
  id: number;

  @ApiProperty({ description: 'Mã TL-YYMM-xxxx', example: 'TL-2611-0009' })
  ma: string;

  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({ type: FinanceTutorRefDto })
  giaSu: FinanceTutorRefDto;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi gia sư thực dạy được tính 100% (kể cả dạy thay, học thử ĐẠT)',
    example: 8,
  })
  soBuoiDaDay: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi học viên nghỉ không phép được tính 50% thù lao',
    example: 1,
  })
  soBuoiHvNghiKhongPhep: number;

  @ApiProperty({
    type: 'integer',
    description: 'Σ thành tiền các buổi, trước điều chỉnh và khấu trừ (VNĐ)',
    example: 1360000,
  })
  tongThuLao: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Điều chỉnh (VNĐ): âm = giảm, dương = cộng thêm',
    example: null,
  })
  dieuChinh: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Khấu trừ (VNĐ, ví dụ thuế TNCN) – để sẵn theo Mục 6.7',
    example: null,
  })
  khauTru: number | null;

  @ApiProperty({
    type: 'integer',
    description: 'tongThuLao + dieuChinh − khauTru (không âm)',
    example: 1360000,
  })
  thucNhan: number;

  @ApiProperty({
    enum: TrangThaiBangThuLao,
    enumName: 'TrangThaiBangThuLao',
    example: TrangThaiBangThuLao.NHAP,
  })
  trangThai: TrangThaiBangThuLao;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: null,
  })
  ngayChi: string | null;
}

export class PayrollTotalsDto {
  @ApiProperty({ type: 'integer', example: 17800000 })
  tongThuLao: number;

  @ApiProperty({ type: 'integer', example: 17800000 })
  thucNhan: number;
}

export class PayrollListResponseDto {
  @ApiProperty({ type: [PayrollSummaryDto] })
  items: PayrollSummaryDto[];

  @ApiProperty({ type: 'integer', example: 1 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;

  @ApiProperty({
    type: PayrollTotalsDto,
    description: 'Cộng dồn trên toàn bộ bảng khớp bộ lọc (mọi trang)',
  })
  tongHop: PayrollTotalsDto;
}

/** Một buổi được tính thù lao (ChiTietBangThuLao – một dòng mỗi BuoiHoc). */
export class PayrollSessionLineDto {
  @ApiProperty({ type: 'integer', example: 120 })
  chiTietId: number;

  @ApiProperty({ type: FinanceSessionRefDto })
  buoiHoc: FinanceSessionRefDto;

  @ApiProperty({ type: FinanceClassRefDto })
  lopHoc: FinanceClassRefDto;

  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    nullable: true,
    description: 'Chỉ có với buổi HOC_THU',
    example: null,
  })
  ketQuaHocThu: KetQuaHocThu | null;

  @ApiProperty({
    type: 'integer',
    description: 'Thù lao/buổi chụp lại lúc lập bảng (VNĐ)',
    example: 160000,
  })
  thuLaoSnapshot: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Hệ số % theo Bảng 18, một trong 100 / 50: 100 buổi đã dạy hoặc học thử ĐẠT, 50 học viên nghỉ không phép hoặc học thử KHÔNG ĐẠT',
    example: 100,
  })
  heSoThuLao: number;

  @ApiProperty({
    type: 'integer',
    description: 'Math.floor(thuLaoSnapshot × heSoThuLao / 100)',
    example: 160000,
  })
  thanhTien: number;
}

/** Chi tiết một bảng thù lao (GET /payrolls/:id và kết quả các thao tác). */
export class PayrollDetailDto extends PayrollSummaryDto {
  @ApiProperty({
    type: 'integer',
    description: 'Số buổi học thử KHÔNG ĐẠT được tính 50% thù lao',
    example: 0,
  })
  soBuoiHocThuKhongDat: number;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoDieuChinh: string | null;

  @ApiProperty({ type: FinanceStaffRefDto, nullable: true })
  nguoiChi: FinanceStaffRefDto | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  maGiaoDich: string | null;

  @ApiProperty({ type: [PayrollSessionLineDto] })
  chiTiet: PayrollSessionLineDto[];
}

/** Body cho PATCH /payrolls/:id/adjustment – chỉ khi bảng NHAP. */
export class AdjustPayrollDto {
  @ApiProperty({
    type: 'integer',
    minimum: -SO_TIEN_TOI_DA,
    maximum: SO_TIEN_TOI_DA,
    description:
      'Điều chỉnh (VNĐ): âm = giảm, dương = cộng thêm, 0 = bỏ điều chỉnh. Ghi đè khoản cũ.',
    example: 50000,
  })
  @IsInt()
  @Min(-SO_TIEN_TOI_DA)
  @Max(SO_TIEN_TOI_DA)
  dieuChinh: number;

  @ApiPropertyOptional({
    description: 'Bắt buộc khi dieuChinh khác 0; không gửi khi dieuChinh = 0',
    maxLength: LY_DO_TAI_CHINH_TOI_DA,
    example: 'Bổ sung phụ cấp đi lại buổi học bù xa',
  })
  @LyDoKhiCoDieuChinh()
  lyDoDieuChinh?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: SO_TIEN_TOI_DA,
    description: 'Khấu trừ (VNĐ). Bỏ trống = giữ nguyên; 0 = bỏ khấu trừ.',
    example: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(SO_TIEN_TOI_DA)
  khauTru?: number;
}

/** Body cho POST /payrolls/:id/pay – chi trả bằng chuyển khoản (Mục 6.7, ngày 15). */
export class PayPayrollDto {
  @ApiProperty({
    type: String,
    format: 'date',
    description: 'Ngày chi (YYYY-MM-DD, giờ Việt Nam); không ở tương lai',
    example: '2026-12-15',
  })
  @Matches(NGAY_YYYY_MM_DD, { message: 'ngayChi phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  ngayChi: string;

  @ApiProperty({
    description: 'Mã giao dịch chuyển khoản',
    maxLength: MA_GIAO_DICH_TOI_DA,
    example: 'FT26349876543',
  })
  @IsString()
  @Matches(/\S/, { message: 'maGiaoDich không được để trống' })
  @MaxLength(MA_GIAO_DICH_TOI_DA)
  maGiaoDich: string;
}
