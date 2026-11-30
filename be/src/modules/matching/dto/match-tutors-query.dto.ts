import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { GioiTinh } from '../../../common/enums/gia-su.enum.js';

/**
 * Lọc thêm trên danh sách gợi ý. Tiêu chí cứng (Bảng 16) luôn áp dụng,
 * không tắt được qua query; muốn nới tiêu chí thì sửa nhu cầu của yêu cầu.
 */
export class MatchTutorsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Tìm theo mã GS hoặc họ tên (không phân biệt hoa thường)',
    example: 'hân',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({
    description: 'Yêu cầu riêng của PH về giới tính gia sư',
    enum: GioiTinh,
    enumName: 'GioiTinh',
  })
  @IsOptional()
  @IsEnum(GioiTinh)
  gioiTinh?: GioiTinh;
}
