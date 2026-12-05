import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateBy,
  type ValidationArguments,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { TrangThaiYeuCau } from '../../../common/enums/yeu-cau.enum.js';
/** ngayTiepNhan desc, id desc; PH luôn bị giới hạn dữ liệu thuộc tài khoản. */
export class ListRequestsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Tìm theo mã yêu cầu, không phân biệt hoa thường',
    example: 'YC00001',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
  @ApiPropertyOptional({ enum: TrangThaiYeuCau, enumName: 'TrangThaiYeuCau' })
  @IsOptional()
  @IsEnum(TrangThaiYeuCau)
  trangThai?: TrangThaiYeuCau;
  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  monHocId?: number;
  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nguoiThanhToanId?: number;
  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nhanVienPhuTrachId?: number;
  @ApiPropertyOptional({
    description: 'Lọc các yêu cầu chưa có nhân viên phụ trách (nhanVienPhuTrachId = null)',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' || value === true
      ? true
      : value === 'false' || value === false
        ? false
        : value,
  )
  @IsBoolean()
  @ValidateBy({
    name: 'khongLocTrungChuaPhanCongVaNhanVien',
    validator: {
      validate(value: unknown, args?: ValidationArguments) {
        const obj = args?.object as ListRequestsQueryDto | undefined;
        return !(value === true && obj?.nhanVienPhuTrachId !== undefined);
      },
      defaultMessage: () =>
        'Không thể lọc đồng thời nhanVienPhuTrachId và chuaPhanCong=true',
    },
  })
  chuaPhanCong?: boolean;
}
