import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  Min,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import { laObjectThuan } from '../../../common/dto/object.js';
import { TrangThaiDiemDanh } from '../../../common/enums/lop-hoc.enum.js';

export const NOI_DUNG_BUOI_TOI_DA = 2000;
export const GHI_CHU_DIEM_DANH_TOI_DA = 500;
export const SO_HOC_VIEN_DIEM_DANH_TOI_DA = 20;

function chuanHoaChuoiNullable(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function ChuoiUnicodeBatBuoc(min: number, max: number, tenTruong: string): PropertyDecorator {
  return ValidateBy({
    name: `chuoiUnicodeBatBuoc_${tenTruong}`,
    validator: {
      validate(value: unknown) {
        if (typeof value !== 'string') return false;
        const len = Array.from(value).length;
        return len >= min && len <= max;
      },
      defaultMessage: () =>
        `${tenTruong} phải là chuỗi từ ${min} đến ${max} ký tự`,
    },
  });
}

function ChuoiUnicodeNullableToiDa(max: number, tenTruong: string): PropertyDecorator {
  return ValidateBy({
    name: `chuoiUnicodeNullable_${tenTruong}`,
    validator: {
      validate(value: unknown) {
        if (value === undefined || value === null) return true;
        return typeof value === 'string' && Array.from(value).length <= max;
      },
      defaultMessage: () => `${tenTruong} phải là chuỗi tối đa ${max} ký tự hoặc null`,
    },
  });
}

/** Kiểm tra mảng điểm danh gồm các plain object và không trùng hocVienId. */
export function MangDiemDanhKhongTrung(): PropertyDecorator {
  return ValidateBy({
    name: 'mangDiemDanhKhongTrung',
    validator: {
      validate(value: unknown) {
        if (!Array.isArray(value)) return false;
        const daThay = new Set<number>();
        for (const item of value) {
          if (!laObjectThuan(item)) return false;
          const hocVienId = (item as { hocVienId?: unknown }).hocVienId;
          if (typeof hocVienId === 'number' && Number.isInteger(hocVienId)) {
            if (daThay.has(hocVienId)) return false;
            daThay.add(hocVienId);
          }
        }
        return true;
      },
      defaultMessage: () =>
        'diemDanh phải là mảng đối tượng hợp lệ và không chứa trùng hocVienId',
    },
  });
}

/** Một dòng điểm danh đầu vào cho từng học viên. */
export class AttendanceEntryInputDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 5 })
  @IsInt()
  @Min(1)
  hocVienId: number;

  @ApiProperty({
    enum: TrangThaiDiemDanh,
    enumName: 'TrangThaiDiemDanh',
    example: TrangThaiDiemDanh.CO_MAT,
  })
  @IsEnum(TrangThaiDiemDanh)
  trangThai: TrangThaiDiemDanh;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: GHI_CHU_DIEM_DANH_TOI_DA,
    description:
      'Ghi chú điểm danh cho học viên (tối đa 500 ký tự Unicode; chuỗi rỗng sau trim được chuẩn hóa thành null)',
    example: 'Học tập trung, làm bài đầy đủ',
  })
  @Transform(({ value }: { value: unknown }) => chuanHoaChuoiNullable(value))
  @ChuoiUnicodeNullableToiDa(GHI_CHU_DIEM_DANH_TOI_DA, 'ghiChu')
  ghiChu?: string | null;
}

/** Body cho POST /sessions/:id/attendance (gia sư hoặc điều phối điểm danh & ghi nội dung). */
export class RecordAttendanceDto {
  @ApiProperty({
    type: String,
    minLength: 1,
    maxLength: NOI_DUNG_BUOI_TOI_DA,
    description: 'Nội dung đã dạy trong buổi (bắt buộc 1–2000 ký tự Unicode)',
    example: 'Ôn tập phương trình bậc hai và chữa bài tập về nhà',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ChuoiUnicodeBatBuoc(1, NOI_DUNG_BUOI_TOI_DA, 'noiDungDaDay')
  noiDungDaDay: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: NOI_DUNG_BUOI_TOI_DA,
    description:
      'Bài tập về nhà (tối đa 2000 ký tự Unicode; chuỗi rỗng sau trim chuẩn hóa thành null)',
    example: 'Làm bài 1–5 trang 42 SGK',
  })
  @Transform(({ value }: { value: unknown }) => chuanHoaChuoiNullable(value))
  @ChuoiUnicodeNullableToiDa(NOI_DUNG_BUOI_TOI_DA, 'baiTap')
  baiTap?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: NOI_DUNG_BUOI_TOI_DA,
    description:
      'Nhận xét chung của gia sư về buổi học (tối đa 2000 ký tự Unicode; chuỗi rỗng sau trim chuẩn hóa thành null)',
    example: 'Học viên nắm bài tốt, cần rèn thêm tốc độ tính toán',
  })
  @Transform(({ value }: { value: unknown }) => chuanHoaChuoiNullable(value))
  @ChuoiUnicodeNullableToiDa(NOI_DUNG_BUOI_TOI_DA, 'nhanXet')
  nhanXet?: string | null;

  @ApiProperty({
    type: [AttendanceEntryInputDto],
    minItems: 1,
    maxItems: SO_HOC_VIEN_DIEM_DANH_TOI_DA,
    description:
      'Điểm danh đủ 1-1 tập học viên đang ghi danh hiệu lực tại ngày buổi học, không trùng hocVienId (giới hạn phòng thủ 20 phần tử)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SO_HOC_VIEN_DIEM_DANH_TOI_DA)
  @MangDiemDanhKhongTrung()
  @ValidateNested({ each: true })
  @Type(() => AttendanceEntryInputDto)
  diemDanh: AttendanceEntryInputDto[];
}
