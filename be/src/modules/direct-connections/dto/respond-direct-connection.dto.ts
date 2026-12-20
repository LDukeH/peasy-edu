import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { HanhDongPhanHoiKetNoi } from './direct-connection.enum.js';

export class RespondDirectConnectionDto {
  @ApiProperty({
    enum: HanhDongPhanHoiKetNoi,
    enumName: 'HanhDongPhanHoiKetNoi',
    example: HanhDongPhanHoiKetNoi.DONG_Y,
  })
  @IsEnum(HanhDongPhanHoiKetNoi)
  hanhDong: HanhDongPhanHoiKetNoi;

  @ApiPropertyOptional({
    description: 'Lý do từ chối (tùy chọn khi TU_CHOI)',
    maxLength: 500,
    example: 'Lịch tối Thứ 2 và Thứ 4 hiện đã kín',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  lyDoTuChoi?: string;
}
