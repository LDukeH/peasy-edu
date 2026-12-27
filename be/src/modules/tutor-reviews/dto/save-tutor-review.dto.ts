import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateTutorReviewDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  diemChuyenMon: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  diemPhuongPhap: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  diemDungGio: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  diemThaiDo: number;

  @ApiPropertyOptional({
    description: 'Nhận xét (tối đa 1000 ký tự, khoảng trắng hai đầu tự cắt)',
    maxLength: 1000,
    example: 'Gia sư nhiệt tình, kiên nhẫn với học viên.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  nhanXet?: string;
}

export class CreateTutorReviewDto extends UpdateTutorReviewDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 7 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lopHocId: number;

  @ApiProperty({ type: 'integer', minimum: 1, example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId: number;

  @ApiProperty({
    description: 'Kỳ tháng định dạng YYYY-MM',
    pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
    example: '2026-11',
  })
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'kyThang phải có định dạng YYYY-MM hợp lệ',
  })
  kyThang: string;
}
