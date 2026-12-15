import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min, ValidateBy } from 'class-validator';
import { PhanHoiXacNhanPhuHuynh } from '../../../common/enums/lop-hoc.enum.js';

export const NOI_DUNG_PHAN_DOI_TOI_THIEU = 5;
export const NOI_DUNG_PHAN_DOI_TOI_DA = 1000;

function NoiDungPhanDoiTheoHanhDong(): PropertyDecorator {
  return ValidateBy({
    name: 'noiDungPhanDoiTheoHanhDong',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { hanhDong?: unknown } | undefined;
        if (dto?.hanhDong === PhanHoiXacNhanPhuHuynh.PHAN_DOI) {
          if (typeof value !== 'string') return false;
          const len = Array.from(value).length;
          return (
            len >= NOI_DUNG_PHAN_DOI_TOI_THIEU &&
            len <= NOI_DUNG_PHAN_DOI_TOI_DA
          );
        }
        return value === undefined;
      },
      defaultMessage: () =>
        `noiDungPhanDoi bắt buộc ${NOI_DUNG_PHAN_DOI_TOI_THIEU}–${NOI_DUNG_PHAN_DOI_TOI_DA} ký tự khi PHAN_DOI và không được gửi khi DA_XAC_NHAN`,
    },
  });
}

/** Body cho POST /sessions/:id/confirm (phụ huynh xác nhận hoặc phản đối buổi học). */
export class ConfirmSessionDto {
  @ApiProperty({
    enum: PhanHoiXacNhanPhuHuynh,
    enumName: 'PhanHoiXacNhanPhuHuynh',
    example: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
  })
  @IsEnum(PhanHoiXacNhanPhuHuynh)
  hanhDong: PhanHoiXacNhanPhuHuynh;

  @ApiPropertyOptional({
    type: String,
    minLength: NOI_DUNG_PHAN_DOI_TOI_THIEU,
    maxLength: NOI_DUNG_PHAN_DOI_TOI_DA,
    description:
      'Bắt buộc 5–1000 ký tự Unicode khi hanhDong = PHAN_DOI; không được gửi (kể cả null hoặc chuỗi rỗng) khi hanhDong = DA_XAC_NHAN',
    example: 'Gia sư kết thúc buổi sớm 30 phút so với lịch',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @NoiDungPhanDoiTheoHanhDong()
  noiDungPhanDoi?: string;

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    description:
      'Chỉ dành cho DIEU_PHOI xác nhận hộ một người thanh toán cụ thể (bỏ trống để áp dụng cho mọi bản ghi CHUA_XAC_NHAN của buổi). PHU_HUYNH không được truyền trường này (trả 400).',
    example: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  nguoiThanhToanId?: number;
}
