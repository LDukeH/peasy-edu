import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class TutorWarningQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    description: 'Lọc theo giaSuId; bỏ trống để lấy tất cả gia sư có đánh giá',
    minimum: 1,
    example: 3,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId?: number;
}

export class TutorWarningDto {
  @ApiProperty({ type: 'integer', example: 3 })
  giaSuId: number;

  @ApiProperty({ type: 'integer', example: 5 })
  soDanhGia: number;

  @ApiProperty({ example: 2.75 })
  diemTrungBinh: number;

  @ApiProperty({ type: 'integer', example: 2 })
  soDanhGiaKhongTot: number;

  @ApiProperty({ example: true })
  coCanhBao: boolean;

  @ApiProperty({ type: [String], example: ['Điểm trung bình 2,75, dưới ngưỡng 3'] })
  lyDo: string[];
}

export class TutorWarningListDto {
  @ApiProperty({
    type: [String],
    description: 'Các kỳ tháng được xét (mới trước)',
    example: ['2026-11', '2026-10', '2026-09'],
  })
  cacKy: string[];

  @ApiProperty({ type: [TutorWarningDto] })
  items: TutorWarningDto[];
}
