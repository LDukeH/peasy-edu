import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsISO8601,
  Matches,
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import {
  KetQuaHocThu,
  TrangThaiLopHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { TrangThaiYeuCau } from '../../../common/enums/yeu-cau.enum.js';

export const LY_DO_HOC_THU_TOI_DA = 500;

function LyDoKhiKhongDat(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoKhiKhongDat',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { ketQua?: unknown } | undefined;
        return dto?.ketQua === KetQuaHocThu.KHONG_DAT
          ? typeof value === 'string' &&
              /\S/.test(value) &&
              Array.from(value).length <= LY_DO_HOC_THU_TOI_DA
          : value === undefined;
      },
      defaultMessage: () =>
        'lyDo bắt buộc 1–500 ký tự có nội dung khi KHONG_DAT; không gửi khi DAT',
    },
  });
}

function NgayBatDauChiKhiDat(): PropertyDecorator {
  return ValidateBy({
    name: 'ngayBatDauChiKhiDat',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { ketQua?: unknown } | undefined;
        if (dto?.ketQua === KetQuaHocThu.KHONG_DAT) {
          return value === undefined;
        }
        return true;
      },
      defaultMessage: () =>
        'ngayBatDauChinhThuc chỉ được gửi khi ketQua = DAT',
    },
  });
}

/** Body cho POST /classes/:id/trial-result (Mục 6.4, Bảng 18). */
export class RecordTrialResultDto {
  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    example: KetQuaHocThu.DAT,
  })
  @IsEnum(KetQuaHocThu)
  ketQua: KetQuaHocThu;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: LY_DO_HOC_THU_TOI_DA,
    description:
      'Bắt buộc có nội dung khi KHONG_DAT (lưu vào lyDoTamDungHoacHuy); phải bỏ trường này khi DAT',
    example: 'Học viên chưa hợp phong cách giảng dạy',
  })
  @LyDoKhiKhongDat()
  lyDo?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày bắt đầu học chính thức (tùy chọn khi DAT để cập nhật ngayBatDau); không gửi khi KHONG_DAT',
    example: '2026-12-09',
  })
  @ValidateIf(
    (o: RecordTrialResultDto) => o.ngayBatDauChinhThuc !== undefined,
  )
  @NgayBatDauChiKhiDat()
  @Matches(NGAY_YYYY_MM_DD, {
    message: 'ngayBatDauChinhThuc phải có dạng YYYY-MM-DD',
  })
  @IsISO8601({ strict: true })
  ngayBatDauChinhThuc?: string;
}

/** Phản hồi 200 OK của POST /classes/:id/trial-result. */
export class TrialResultResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    description: 'DANG_HOC khi DAT; HUY khi KHONG_DAT',
    example: TrangThaiLopHoc.DANG_HOC,
  })
  trangThaiLopHoc: TrangThaiLopHoc;

  @ApiProperty({ type: 'integer', example: 12 })
  yeuCauId: number;

  @ApiProperty({ example: 'YC00012' })
  maYeuCau: string;

  @ApiProperty({
    enum: TrangThaiYeuCau,
    enumName: 'TrangThaiYeuCau',
    description: 'THANH_CONG khi DAT; DANG_TIM_GS khi KHONG_DAT',
    example: TrangThaiYeuCau.THANH_CONG,
  })
  trangThaiYeuCau: TrangThaiYeuCau;

  @ApiProperty({ type: 'integer', example: 201 })
  buoiHocThuId: number;

  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    example: KetQuaHocThu.DAT,
  })
  ketQuaHocThu: KetQuaHocThu;

  @ApiProperty({
    type: 'integer',
    enum: [0, 100],
    description: 'Tỷ lệ học phí buổi thử: 100% khi DAT, 0% khi KHONG_DAT (Bảng 18)',
    example: 100,
  })
  tyLeHocPhiApDung: number;

  @ApiProperty({
    type: 'integer',
    enum: [50, 100],
    description: 'Tỷ lệ thù lao gia sư buổi thử: 100% khi DAT, 50% khi KHONG_DAT (Bảng 18)',
    example: 100,
  })
  tyLeThuLaoApDung: number;
}
