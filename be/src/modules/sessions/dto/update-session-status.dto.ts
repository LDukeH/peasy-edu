import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, ValidateBy } from 'class-validator';
import {
  BenNghi,
  TrangThaiBuoiHocDieuChinh,
} from '../../../common/enums/lop-hoc.enum.js';

export const LY_DO_SUA_TRANG_THAI_TOI_THIEU = 5;
export const LY_DO_SUA_TRANG_THAI_TOI_DA = 500;

const CAC_TRANG_THAI_NGHI = new Set<unknown>([
  TrangThaiBuoiHocDieuChinh.NGHI_CO_PHEP,
  TrangThaiBuoiHocDieuChinh.NGHI_KHONG_PHEP,
]);

const CAC_BEN_NGHI = new Set<unknown>(Object.values(BenNghi));

function LyDoSuaTrangThaiHopLe(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoSuaTrangThaiHopLe',
    validator: {
      validate(value: unknown) {
        if (typeof value !== 'string') return false;
        const len = Array.from(value).length;
        return (
          len >= LY_DO_SUA_TRANG_THAI_TOI_THIEU &&
          len <= LY_DO_SUA_TRANG_THAI_TOI_DA
        );
      },
      defaultMessage: () =>
        `lyDo bắt buộc từ ${LY_DO_SUA_TRANG_THAI_TOI_THIEU} đến ${LY_DO_SUA_TRANG_THAI_TOI_DA} ký tự`,
    },
  });
}

function BenNghiTheoTrangThai(): PropertyDecorator {
  return ValidateBy({
    name: 'benNghiTheoTrangThai',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { trangThai?: unknown } | undefined;
        if (CAC_TRANG_THAI_NGHI.has(dto?.trangThai)) {
          return CAC_BEN_NGHI.has(value);
        }
        return value === undefined;
      },
      defaultMessage: () =>
        'benNghi bắt buộc hợp lệ khi trangThai là NGHI_CO_PHEP hoặc NGHI_KHONG_PHEP và không được gửi với các trạng thái khác',
    },
  });
}

/** Body cho PATCH /sessions/:id/status (điều phối sửa trạng thái buổi học có lý do). */
export class UpdateSessionStatusDto {
  @ApiProperty({
    enum: TrangThaiBuoiHocDieuChinh,
    enumName: 'TrangThaiBuoiHocDieuChinh',
    description:
      'Trạng thái đích (loại trừ DA_DIEN_RA – phải dùng POST /sessions/:id/attendance – và CHO_XAC_NHAN)',
    example: TrangThaiBuoiHocDieuChinh.HUY,
  })
  @IsEnum(TrangThaiBuoiHocDieuChinh)
  trangThai: TrangThaiBuoiHocDieuChinh;

  @ApiProperty({
    type: String,
    minLength: LY_DO_SUA_TRANG_THAI_TOI_THIEU,
    maxLength: LY_DO_SUA_TRANG_THAI_TOI_DA,
    description: 'Lý do sửa trạng thái (bắt buộc 5–500 ký tự Unicode, lưu NhatKyThayDoi)',
    example: 'Hủy buổi theo đề nghị của phụ huynh do lịch thi trùng đột xuất',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @LyDoSuaTrangThaiHopLe()
  lyDo: string;

  @ApiPropertyOptional({
    enum: BenNghi,
    enumName: 'BenNghi',
    description:
      'Bắt buộc khi trangThai là NGHI_CO_PHEP hoặc NGHI_KHONG_PHEP; không được gửi (kể cả null) khi CHUA_DIEN_RA hoặc HUY',
    example: BenNghi.HOC_VIEN,
  })
  @BenNghiTheoTrangThai()
  benNghi?: BenNghi;
}
