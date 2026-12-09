import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, ValidateBy, ValidateIf } from 'class-validator';
import { BenNghi } from '../../../common/enums/lop-hoc.enum.js';

export const LY_DO_NGHI_TOI_THIEU = 3;
export const LY_DO_NGHI_TOI_DA = 500;

function LyDoNghiHopLe(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoNghiHopLe',
    validator: {
      validate(value: unknown) {
        if (typeof value !== 'string') return false;
        const len = Array.from(value).length;
        return len >= LY_DO_NGHI_TOI_THIEU && len <= LY_DO_NGHI_TOI_DA;
      },
      defaultMessage: () =>
        `lyDoNghi bắt buộc từ ${LY_DO_NGHI_TOI_THIEU} đến ${LY_DO_NGHI_TOI_DA} ký tự`,
    },
  });
}

/** Body cho POST /sessions/:id/leave (gia sư, phụ huynh hoặc điều phối báo nghỉ). */
export class ReportLeaveDto {
  @ApiProperty({
    type: String,
    minLength: LY_DO_NGHI_TOI_THIEU,
    maxLength: LY_DO_NGHI_TOI_DA,
    description: 'Lý do báo nghỉ (bắt buộc 3–500 ký tự Unicode)',
    example: 'Học viên bị sốt, gia đình xin nghỉ có phép',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @LyDoNghiHopLe()
  lyDoNghi: string;

  @ApiPropertyOptional({
    enum: BenNghi,
    enumName: 'BenNghi',
    description:
      'Bắt buộc khi DIEU_PHOI gọi báo hộ; trả 400 Bad Request nếu GIA_SU hoặc PHU_HUYNH gửi trường này',
    example: BenNghi.HOC_VIEN,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(BenNghi)
  benNghi?: BenNghi;
}
