import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  Matches,
  Max,
  Min,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { ClassSessionSummaryDto } from './class-session-summary.dto.js';
import { TravelBufferWarningDto } from './schedule-conflict.dto.js';

/** Giờ dạng HH:mm (24 giờ), giờ Việt Nam. */
export const GIO_PHUT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function laObjectThuan(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Chặn mảng lồng, null hoặc giá trị nguyên thủy trong mảng DTO lồng nhau. */
function PhanTuLaObject(): PropertyDecorator {
  return ValidateBy({
    name: 'phanTuLaObject',
    validator: {
      validate(value: unknown) {
        return Array.isArray(value) && value.every(laObjectThuan);
      },
      defaultMessage: () => 'Mỗi phần tử trong lichHoc phải là một object hợp lệ',
    },
  });
}

/** Một dòng lịch cố định hằng tuần của lớp (Mục 4.2.12). */
export class FixedScheduleDto {
  @ApiProperty({ type: 'integer', example: 51 })
  id: number;

  @ApiProperty({ example: 'LP00012-LC1-1800-1930' })
  ma: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 7,
    description: 'Thứ trong tuần theo ISO: 1 = Thứ Hai … 6 = Thứ Bảy, 7 = Chủ nhật',
    example: 2,
  })
  thu: number;

  @ApiProperty({ description: 'Giờ bắt đầu HH:mm (giờ Việt Nam)', example: '18:00' })
  gioBatDau: string;

  @ApiProperty({ description: 'Giờ kết thúc HH:mm (giờ Việt Nam)', example: '19:30' })
  gioKetThuc: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  hieuLucTuNgay: string;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'null nếu lịch đang còn hiệu lực',
    example: null,
  })
  hieuLucDenNgay: string | null;
}

/** Đầu vào một khung giờ cố định hằng tuần. */
export class FixedScheduleInputDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 7,
    description: 'Thứ trong tuần theo ISO: 1 = Thứ Hai … 6 = Thứ Bảy, 7 = Chủ nhật',
    example: 2,
  })
  @IsInt()
  @Min(1)
  @Max(7)
  thu: number;

  @ApiProperty({
    description: 'Giờ bắt đầu HH:mm (giờ Việt Nam)',
    pattern: GIO_PHUT_REGEX.source,
    example: '18:00',
  })
  @Matches(GIO_PHUT_REGEX, { message: 'gioBatDau phải có dạng HH:mm' })
  gioBatDau: string;

  @ApiProperty({
    description:
      'Giờ kết thúc HH:mm (giờ Việt Nam), phải sau gioBatDau trong cùng ngày và khớp thoiLuongPhut của lớp',
    pattern: GIO_PHUT_REGEX.source,
    example: '19:30',
  })
  @Matches(GIO_PHUT_REGEX, { message: 'gioKetThuc phải có dạng HH:mm' })
  gioKetThuc: string;
}

/** Query cho GET /classes/:id/schedules. */
export class ListSchedulesQueryDto {
  @ApiPropertyOptional({
    type: Boolean,
    default: false,
    description: 'true để trả thêm các dòng lịch cố định đã đóng hiệu lực (hieuLucDenNgay != null)',
    example: false,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  baoGomLichSu?: boolean = false;
}

/** Phản hồi GET /classes/:id/schedules. */
export class ClassSchedulesResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({ type: 'integer', example: 2 })
  soBuoiMoiTuan: number;

  @ApiProperty({ type: 'integer', example: 90 })
  thoiLuongPhut: number;

  @ApiProperty({
    type: [FixedScheduleDto],
    description: 'Sắp theo lịch đang hiệu lực trước, rồi thu tăng dần, gioBatDau tăng dần',
  })
  lichCoDinh: FixedScheduleDto[];
}

/** Body cho PUT /classes/:id/schedules (thay thế nguyên bộ lịch cố định). */
export class ReplaceClassSchedulesDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày bắt đầu áp dụng bộ lịch mới (YYYY-MM-DD, giờ Việt Nam). Mặc định max(hôm nay, ngayBatDau của lớp).',
    example: '2026-12-07',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'hieuLucTuNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  hieuLucTuNgay?: string;

  @ApiProperty({
    type: [FixedScheduleInputDto],
    minItems: 1,
    maxItems: 5,
    description:
      'Toàn bộ khung giờ cố định hằng tuần (1–5 buổi/tuần, số phần tử phải khớp soBuoiMoiTuan của lớp, không chồng giờ cùng thứ)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @PhanTuLaObject()
  @ValidateNested({ each: true })
  @Type(() => FixedScheduleInputDto)
  lichHoc: FixedScheduleInputDto[];
}

/** Phản hồi PUT /classes/:id/schedules. */
export class ReplaceSchedulesResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  hieuLucTuNgay: string;

  @ApiProperty({ type: [FixedScheduleDto] })
  lichHieuLuc: FixedScheduleDto[];

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi tương lai CHUA_DIEN_RA từ hieuLucTuNgay trở đi đã bị hủy do đổi lịch',
    example: 6,
  })
  soBuoiTuongLaiDaHuy: number;
}

/** Body cho POST /classes/:id/schedules/generate (sinh buổi idempotent). */
export class GenerateSessionsDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày bắt đầu cửa sổ sinh buổi (YYYY-MM-DD, giờ Việt Nam). Mặc định max(hôm nay, ngayBatDau của lớp).',
    example: '2026-12-07',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, { message: 'tuNgay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  tuNgay?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 8,
    default: 4,
    description: 'Số tuần sinh buổi trước (mặc định 4 tuần theo Báo cáo Mục 6.5)',
    example: 4,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8)
  soTuan?: number = 4;
}

/** Phản hồi POST /classes/:id/schedules/generate. */
export class GenerateSessionsResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-07' })
  tuNgay: string;

  @ApiProperty({ type: String, format: 'date', example: '2027-01-03' })
  denNgay: string;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi mới được tạo trong lần gọi này',
    example: 8,
  })
  soBuoiTaoMoi: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi đã tồn tại từ trước và được bỏ qua (idempotent)',
    example: 0,
  })
  soBuoiDaTonTai: number;

  @ApiProperty({ type: [ClassSessionSummaryDto] })
  buoiMoi: ClassSessionSummaryDto[];

  @ApiProperty({
    type: [TravelBufferWarningDto],
    description: 'Cảnh báo đệm di chuyển < 30 phút giữa các buổi tại nhà khác địa điểm (nếu có)',
  })
  canhBao: TravelBufferWarningDto[];
}
