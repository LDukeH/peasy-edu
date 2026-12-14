import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { TrangThaiLoiMoiKetNoi } from './direct-connection.enum.js';

export class ListDirectConnectionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: TrangThaiLoiMoiKetNoi,
    enumName: 'TrangThaiLoiMoiKetNoi',
  })
  @IsOptional()
  @IsEnum(TrangThaiLoiMoiKetNoi)
  trangThai?: TrangThaiLoiMoiKetNoi;
}
