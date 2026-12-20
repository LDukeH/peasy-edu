import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';

export class CreateDirectConnectionDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 16 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  giaSuId: number;

  @ApiProperty({ type: 'integer', minimum: 1, example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monHocId: number;

  @ApiProperty({
    description: 'Cấp lớp / mục tiêu lớp học (tối đa 50 ký tự)',
    maxLength: 50,
    example: 'Lớp 8',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'capLop không được chỉ chứa khoảng trắng' })
  @MaxLength(50)
  capLop: string;

  @ApiProperty({
    enum: HinhThucHoc,
    enumName: 'HinhThucHoc',
    example: HinhThucHoc.TAI_NHA,
  })
  @IsEnum(HinhThucHoc)
  hinhThuc: HinhThucHoc;

  @ApiProperty({
    description: 'Mô tả khung giờ mong muốn (tối đa 300 ký tự)',
    maxLength: 300,
    example: 'Tối Thứ 2, Thứ 4, Thứ 6 (18:30–20:00)',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'khungGioMongMuon không được chỉ chứa khoảng trắng',
  })
  @MaxLength(300)
  khungGioMongMuon: string;

  @ApiPropertyOptional({
    description: 'Lời nhắn gửi tới gia sư (tối đa 1000 ký tự)',
    maxLength: 1000,
    example: 'Cháu học khá cơ bản, muốn luyện thêm hình học.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  loiNhan?: string;
}
