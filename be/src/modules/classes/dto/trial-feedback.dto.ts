import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, ValidateBy } from 'class-validator';
import { KetQuaHocThu } from '../../../common/enums/lop-hoc.enum.js';
import { LY_DO_HOC_THU_TOI_DA } from './trial-result.dto.js';

function LyDoPhanHoiKhiKhongDat(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoPhanHoiKhiKhongDat',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { ketQua?: unknown } | undefined;
        return dto?.ketQua === KetQuaHocThu.KHONG_DAT
          ? typeof value === 'string' &&
              /\S/.test(value) &&
              Array.from(value.trim()).length <= LY_DO_HOC_THU_TOI_DA
          : value === undefined;
      },
      defaultMessage: () =>
        'lyDo bắt buộc 1–500 ký tự có nội dung khi KHONG_DAT; không gửi khi DAT',
    },
  });
}

function GhiChuPhanHoiKhiDat(): PropertyDecorator {
  return ValidateBy({
    name: 'ghiChuPhanHoiKhiDat',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { ketQua?: unknown } | undefined;
        if (value === undefined) return true;
        if (dto?.ketQua !== KetQuaHocThu.DAT) return false;
        return (
          typeof value === 'string' &&
          Array.from(value.trim()).length <= LY_DO_HOC_THU_TOI_DA
        );
      },
      defaultMessage: () =>
        'ghiChu tối đa 500 ký tự và chỉ được gửi khi ketQua = DAT',
    },
  });
}

/** Body cho POST /classes/:id/trial-feedback (phụ huynh gửi phản hồi sau buổi học thử). */
export class SubmitTrialFeedbackDto {
  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    description:
      'DAT: đồng ý học chính thức; KHONG_DAT: chưa phù hợp, muốn đổi gia sư',
    example: KetQuaHocThu.DAT,
  })
  @IsEnum(KetQuaHocThu)
  ketQua: KetQuaHocThu;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: LY_DO_HOC_THU_TOI_DA,
    description:
      'Bắt buộc 1–500 ký tự khi KHONG_DAT; không gửi khi DAT',
    example: 'Học viên chưa hợp cách giảng của gia sư',
  })
  @LyDoPhanHoiKhiKhongDat()
  lyDo?: string;

  @ApiPropertyOptional({
    type: String,
    maxLength: LY_DO_HOC_THU_TOI_DA,
    description: 'Ghi chú tùy chọn (tối đa 500 ký tự) khi DAT',
    example: 'Bé rất thích, muốn học tiếp theo lịch thứ 3 và thứ 5',
  })
  @GhiChuPhanHoiKhiDat()
  ghiChu?: string;
}

/** Phản hồi học thử mới nhất của phụ huynh (lưu trong NhatKyThayDoi). */
export class TrialParentFeedbackDto {
  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    example: KetQuaHocThu.DAT,
  })
  ketQua: KetQuaHocThu;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Lý do chưa phù hợp (khi KHONG_DAT)',
    example: null,
  })
  lyDo: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Ghi chú thêm của phụ huynh (khi DAT)',
    example: 'Bé rất thích, muốn học tiếp theo lịch dự kiến',
  })
  ghiChu: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Thời điểm phụ huynh gửi/cập nhật phản hồi gần nhất',
    example: '2026-12-08T13:15:00.000Z',
  })
  thoiDiem: string;
}
