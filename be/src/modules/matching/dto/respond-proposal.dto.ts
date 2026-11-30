import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, ValidateBy } from 'class-validator';
import {
  KetQuaPhanHoiGiaSu,
  KetQuaPhanHoiPhuHuynh,
} from '../../../common/enums/de-xuat.enum.js';

export const LY_DO_TOI_DA = 500;

/**
 * lyDo bắt buộc 1–500 ký tự có nội dung khi phanHoi = TU_CHOI,
 * và phải bỏ trường khi phanHoi khác (cùng quy ước lyDoHuy của /requests).
 */
function LyDoKhiTuChoi(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoKhiTuChoi',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { phanHoi?: unknown } | undefined;
        const phanHoi = dto?.phanHoi;
        return phanHoi === 'TU_CHOI'
          ? typeof value === 'string' &&
              /\S/.test(value) &&
              Array.from(value).length <= LY_DO_TOI_DA
          : value === undefined;
      },
      defaultMessage: () =>
        'lyDo bắt buộc 1–500 ký tự có nội dung khi TU_CHOI; không gửi khi chọn hoặc nhận',
    },
  });
}

/**
 * PH chọn hoặc từ chối một hồ sơ trong đợt mới nhất (Mục 6.3).
 * TU_CHOI bắt buộc lý do để NV lọc tốt hơn ở đợt sau.
 */
export class ParentRespondProposalDto {
  @ApiProperty({
    enum: KetQuaPhanHoiPhuHuynh,
    enumName: 'KetQuaPhanHoiPhuHuynh',
    example: KetQuaPhanHoiPhuHuynh.CHON,
  })
  @IsEnum(KetQuaPhanHoiPhuHuynh)
  phanHoi: KetQuaPhanHoiPhuHuynh;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: LY_DO_TOI_DA,
    description:
      'Bắt buộc có nội dung khi TU_CHOI; phải bỏ trường này khi CHON',
    example: 'Muốn gia sư nữ, có kinh nghiệm luyện thi vào lớp 10',
  })
  @LyDoKhiTuChoi()
  lyDo?: string;
}

/** Gia sư nhận hoặc từ chối lời mời trong hạn 24 giờ (Mục 6.3). */
export class TutorRespondProposalDto {
  @ApiProperty({
    enum: KetQuaPhanHoiGiaSu,
    enumName: 'KetQuaPhanHoiGiaSu',
    example: KetQuaPhanHoiGiaSu.NHAN,
  })
  @IsEnum(KetQuaPhanHoiGiaSu)
  phanHoi: KetQuaPhanHoiGiaSu;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: LY_DO_TOI_DA,
    description:
      'Bắt buộc có nội dung khi TU_CHOI; phải bỏ trường này khi NHAN',
    example: 'Trùng lịch thi cuối kỳ',
  })
  @LyDoKhiTuChoi()
  lyDo?: string;
}
