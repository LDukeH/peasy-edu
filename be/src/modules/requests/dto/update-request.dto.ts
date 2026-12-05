import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsObject,
  Min,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { UpdateRequestNeedsDto } from './request-needs.dto.js';
export class UpdateRequestDto {
  @ApiPropertyOptional({ type: UpdateRequestNeedsDto })
  @ValidateIf((_o, v) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdateRequestNeedsDto)
  nhuCau?: UpdateRequestNeedsDto;
  @ApiPropertyOptional({ type: 'integer', minimum: 1, example: 2 })
  @ValidateIf((_o, v) => v !== undefined)
  @IsInt()
  @Min(1)
  nhanVienPhuTrachId?: number;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: 500,
    description:
      'Bắt buộc khi bàn giao yêu cầu đang có người phụ trách; không gửi khi chỉ sửa nhu cầu hoặc tự nhận yêu cầu chưa có người phụ trách.',
  })
  @ValidateIf((_o, v) => v !== undefined)
  @ValidateBy({
    name: 'lyDoBanGiaoHopLe',
    validator: {
      validate(value: unknown) {
        return (
          typeof value === 'string' &&
          /\S/.test(value) &&
          Array.from(value.trim()).length <= 500
        );
      },
      defaultMessage: () =>
        'Lý do bàn giao phải có nội dung và không quá 500 ký tự',
    },
  })
  lyDo?: string;
}
