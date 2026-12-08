import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { HuongXuLyPhanDoi } from '../../../common/enums/lop-hoc.enum.js';
import {
  AttendanceEntryInputDto,
  MangDiemDanhKhongTrung,
  SO_HOC_VIEN_DIEM_DANH_TOI_DA,
} from './record-attendance.dto.js';

export const LY_DO_XU_LY_PHAN_DOI_TOI_THIEU = 5;
export const LY_DO_XU_LY_PHAN_DOI_TOI_DA = 1000;

function LyDoXuLyHopLe(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoXuLyHopLe',
    validator: {
      validate(value: unknown) {
        if (typeof value !== 'string') return false;
        const len = Array.from(value).length;
        return (
          len >= LY_DO_XU_LY_PHAN_DOI_TOI_THIEU &&
          len <= LY_DO_XU_LY_PHAN_DOI_TOI_DA
        );
      },
      defaultMessage: () =>
        `lyDoXuLy bắt buộc từ ${LY_DO_XU_LY_PHAN_DOI_TOI_THIEU} đến ${LY_DO_XU_LY_PHAN_DOI_TOI_DA} ký tự`,
    },
  });
}

function DiemDanhTheoHuongXuLy(): PropertyDecorator {
  return ValidateBy({
    name: 'diemDanhTheoHuongXuLy',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { huongXuLy?: unknown } | undefined;
        if (dto?.huongXuLy === HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH) {
          return Array.isArray(value) && value.length >= 1;
        }
        return value === undefined;
      },
      defaultMessage: () =>
        'diemDanh bắt buộc có ít nhất 1 phần tử khi DIEU_CHINH_DIEM_DANH và không được gửi khi GIU_NGUYEN',
    },
  });
}

/** Body cho POST /sessions/:id/disputes/:nguoiThanhToanId/resolve (điều phối xử lý phản đối của 1 người thanh toán). */
export class ResolveDisputeDto {
  @ApiProperty({
    enum: HuongXuLyPhanDoi,
    enumName: 'HuongXuLyPhanDoi',
    description:
      'GIU_NGUYEN: giữ nguyên điểm danh hiện tại và đóng phản đối sang DA_XAC_NHAN; DIEU_CHINH_DIEM_DANH: cập nhật điểm danh cho học viên thuộc :nguoiThanhToanId rồi chuyển sang DA_XAC_NHAN',
    example: HuongXuLyPhanDoi.GIU_NGUYEN,
  })
  @IsEnum(HuongXuLyPhanDoi)
  huongXuLy: HuongXuLyPhanDoi;

  @ApiProperty({
    type: String,
    minLength: LY_DO_XU_LY_PHAN_DOI_TOI_THIEU,
    maxLength: LY_DO_XU_LY_PHAN_DOI_TOI_DA,
    description:
      'Lý do/kết quả xác minh phản đối (bắt buộc 5–1000 ký tự Unicode, lưu XacNhanBuoiHoc.lyDoXuLy và NhatKyThayDoi)',
    example: 'Đã đối chiếu với gia sư và phụ huynh, xác nhận học viên có mặt đủ giờ',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @LyDoXuLyHopLe()
  lyDoXuLy: string;

  @ApiPropertyOptional({
    type: [AttendanceEntryInputDto],
    minItems: 1,
    maxItems: SO_HOC_VIEN_DIEM_DANH_TOI_DA,
    description:
      'Bắt buộc khi huongXuLy = DIEU_CHINH_DIEM_DANH (chỉ chứa học viên thuộc :nguoiThanhToanId của buổi học); không được gửi khi GIU_NGUYEN',
  })
  @DiemDanhTheoHuongXuLy()
  @ValidateIf(
    (o: ResolveDisputeDto) =>
      o.huongXuLy === HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH ||
      o.diemDanh !== undefined,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SO_HOC_VIEN_DIEM_DANH_TOI_DA)
  @MangDiemDanhKhongTrung()
  @ValidateNested({ each: true })
  @Type(() => AttendanceEntryInputDto)
  diemDanh?: AttendanceEntryInputDto[];
}
