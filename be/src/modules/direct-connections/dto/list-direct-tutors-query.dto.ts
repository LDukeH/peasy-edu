import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { HinhThucDay } from '../../../common/enums/gia-su.enum.js';

function transformOptionalBoolean({ value }: { value: unknown }): unknown {
  if (value === undefined || value === null || value === '') return undefined;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

export class ListDirectTutorsQueryDto {
  @ApiPropertyOptional({
    description: 'Lọc gia sư dạy môn học này',
    type: 'integer',
    minimum: 1,
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monHocId?: number;

  @ApiPropertyOptional({
    description: 'Lọc theo cấp học / cấp lớp trong môn dạy (vd. THCS, THPT)',
    maxLength: 50,
    example: 'THCS',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  capLop?: string;

  @ApiPropertyOptional({
    description: 'TAI_NHA hoặc ONLINE cũng khớp gia sư CA_HAI',
    enum: HinhThucDay,
    enumName: 'HinhThucDay',
  })
  @IsOptional()
  @IsEnum(HinhThucDay)
  hinhThucDay?: HinhThucDay;

  @ApiPropertyOptional({
    description: 'Khu vực nhận dạy (khớp phần tử trong khuVucNhanDay)',
    maxLength: 100,
    example: 'Bình Thạnh',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  khuVuc?: string;

  @ApiPropertyOptional({
    description: 'true: chỉ gia sư có ≥ 1 hồ sơ năng lực đã xác minh',
    type: Boolean,
    example: true,
  })
  @IsOptional()
  @Transform(transformOptionalBoolean)
  @IsBoolean()
  daXacMinh?: boolean;

  @ApiPropertyOptional({
    description: 'Mức thù lao mong muốn tối đa (VND/buổi)',
    type: 'integer',
    minimum: 0,
    example: 250000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  thuLaoToiDa?: number;

  @ApiPropertyOptional({
    description: 'Tìm không phân biệt hoa thường theo họ tên, trường đào tạo, chuyên ngành',
    maxLength: 100,
    example: 'Sư phạm',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tuKhoa?: string;

  @ApiPropertyOptional({
    type: 'integer',
    description: 'Trang, bắt đầu từ 1',
    default: 1,
    minimum: 1,
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    type: 'integer',
    description: 'Số gia sư mỗi trang (tối đa 50)',
    default: 12,
    minimum: 1,
    maximum: 50,
    example: 12,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = 12;
}
