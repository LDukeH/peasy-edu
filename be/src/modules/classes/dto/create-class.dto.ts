import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { GIO_PHUT_REGEX, NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { laObjectThuan } from '../../../common/dto/object.js';
import { LoaiTaoLop } from '../../../common/enums/lop-hoc.enum.js';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';
import { ClassSessionSummaryDto } from './class-session-summary.dto.js';
import { ClassDetailDto } from './class.dto.js';
import { TravelBufferWarningDto } from './schedule-conflict.dto.js';

/**
 * buoiHocThu bắt buộc là object khi loaiTao = HOC_THU (hoặc bỏ trống);
 * phải bỏ trường này khi loaiTao = CHINH_THUC.
 */
function BuoiHocThuTheoLoaiTao(): PropertyDecorator {
  return ValidateBy({
    name: 'buoiHocThuTheoLoaiTao',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { loaiTao?: unknown } | undefined;
        const loai = dto?.loaiTao ?? LoaiTaoLop.HOC_THU;
        if (loai === LoaiTaoLop.CHINH_THUC) {
          return value === undefined;
        }
        return laObjectThuan(value);
      },
      defaultMessage: () =>
        'buoiHocThu bắt buộc khi loaiTao = HOC_THU và không được gửi khi loaiTao = CHINH_THUC',
    },
  });
}

/** Thời gian buổi học thử kèm theo khi mở lớp ở chế độ HOC_THU. */
export class TrialSessionInputDto {
  @ApiProperty({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description: 'Ngày học thử (YYYY-MM-DD, giờ Việt Nam)',
    example: '2026-12-05',
  })
  @Matches(NGAY_YYYY_MM_DD, { message: 'ngay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  ngay: string;

  @ApiProperty({
    description: 'Giờ bắt đầu buổi học thử HH:mm (giờ Việt Nam)',
    pattern: GIO_PHUT_REGEX.source,
    example: '18:00',
  })
  @Matches(GIO_PHUT_REGEX, { message: 'gioBatDau phải có dạng HH:mm' })
  gioBatDau: string;

  @ApiPropertyOptional({
    description:
      'Giờ kết thúc HH:mm (giờ Việt Nam). Nếu bỏ trống, server tự tính gioBatDau + thoiLuongPhut.',
    pattern: GIO_PHUT_REGEX.source,
    example: '19:30',
  })
  @IsOptional()
  @Matches(GIO_PHUT_REGEX, { message: 'gioKetThuc phải có dạng HH:mm' })
  gioKetThuc?: string;
}

/**
 * Body cho POST /classes (Mục 6.4).
 * Yêu cầu gốc phải ở DANG_HOC_THU (sau khi gia sư NHAN lời mời ở W3-C1).
 */
export class CreateClassDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'ID yêu cầu gốc (phải ở trạng thái DANG_HOC_THU)',
    example: 12,
  })
  @IsInt()
  @Min(1)
  yeuCauId: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'ID gia sư chính phụ trách lớp (khớp đề xuất đã NHAN)',
    example: 16,
  })
  @IsInt()
  @Min(1)
  giaSuId: number;

  @ApiPropertyOptional({
    enum: LoaiTaoLop,
    enumName: 'LoaiTaoLop',
    default: LoaiTaoLop.HOC_THU,
    description:
      'HOC_THU (mặc định): mở lớp học thử kèm 1 buổi thử; CHINH_THUC: mở thẳng DANG_HOC và chuyển YC sang THANH_CONG',
    example: LoaiTaoLop.HOC_THU,
  })
  @IsOptional()
  @IsEnum(LoaiTaoLop)
  loaiTao?: LoaiTaoLop = LoaiTaoLop.HOC_THU;

  @ApiProperty({
    type: 'integer',
    minimum: 1000,
    maximum: 2147483647,
    description:
      'Học phí mỗi buổi (VNĐ), áp dụng chung cho mọi học viên thuộc yêu cầu (MVP)',
    example: 250000,
  })
  @IsInt()
  @Min(1000)
  @Max(2_147_483_647)
  hocPhiMoiBuoi: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1000,
    maximum: 2147483647,
    description:
      'Thù lao gia sư mỗi buổi (VNĐ); phải thỏa bất biến thuLaoMoiBuoi <= hocPhiMoiBuoi * soHocVien',
    example: 180000,
  })
  @IsInt()
  @Min(1000)
  @Max(2_147_483_647)
  thuLaoMoiBuoi: number;

  @ApiPropertyOptional({
    enum: HinhThucHoc,
    enumName: 'HinhThucHoc',
    description: 'Hình thức học (mặc định kế thừa từ yêu cầu gốc)',
    example: HinhThucHoc.TAI_NHA,
  })
  @IsOptional()
  @IsEnum(HinhThucHoc)
  hinhThuc?: HinhThucHoc;

  @ApiPropertyOptional({
    description:
      'Địa điểm học (bắt buộc khi TAI_NHA nếu yêu cầu gốc chưa có hoặc cần ghi đè)',
    maxLength: 300,
    example: '123 Nguyễn Văn Cừ, Q.5, TP.HCM',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  diaDiem?: string;

  @ApiPropertyOptional({
    description: 'Đường dẫn phòng học trực tuyến (bắt buộc khi hinhThuc = ONLINE)',
    maxLength: 500,
    example: 'https://meet.google.com/abc-defg-hij',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  urlHocOnline?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 7,
    description: 'Số buổi/tuần (mặc định kế thừa từ yêu cầu gốc)',
    example: 2,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  soBuoiMoiTuan?: number;

  @ApiPropertyOptional({
    type: 'integer',
    enum: [60, 90, 120, 150, 180],
    description:
      'Thời lượng mỗi buổi (phút; mặc định kế thừa từ yêu cầu gốc, trả 400 nếu bỏ trống mà thoiLuongPhut của yêu cầu gốc nằm ngoài [60, 90, 120, 150, 180])',
    example: 90,
  })
  @IsOptional()
  @IsInt()
  @IsIn([60, 90, 120, 150, 180])
  thoiLuongPhut?: number;

  @ApiProperty({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description: 'Ngày bắt đầu lớp (YYYY-MM-DD)',
    example: '2026-12-05',
  })
  @Matches(NGAY_YYYY_MM_DD, { message: 'ngayBatDau phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  ngayBatDau: string;

  @ApiPropertyOptional({
    maxLength: 2000,
    example: 'Củng cố kiến thức hình học lớp 8',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  mucTieu?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 500,
    example: 24,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  soBuoiDuKien?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    example: '2027-03-01',
  })
  @IsOptional()
  @Matches(NGAY_YYYY_MM_DD, {
    message: 'ngayKetThucDuKien phải có dạng YYYY-MM-DD',
  })
  @IsISO8601({ strict: true })
  ngayKetThucDuKien?: string;

  @ApiPropertyOptional({
    type: TrialSessionInputDto,
    description:
      'Bắt buộc khi loaiTao = HOC_THU (mặc định); phải bỏ trường này khi loaiTao = CHINH_THUC',
  })
  @BuoiHocThuTheoLoaiTao()
  @ValidateIf(
    (o: CreateClassDto) =>
      o.buoiHocThu !== undefined ||
      (o.loaiTao ?? LoaiTaoLop.HOC_THU) === LoaiTaoLop.HOC_THU,
  )
  @ValidateNested()
  @Type(() => TrialSessionInputDto)
  buoiHocThu?: TrialSessionInputDto;
}

/** Phản hồi 201 Created của POST /classes. */
export class CreateClassResponseDto {
  @ApiProperty({ type: ClassDetailDto })
  lopHoc: ClassDetailDto;

  @ApiProperty({
    type: ClassSessionSummaryDto,
    nullable: true,
    description: 'Buổi học thử vừa tạo (null nếu loaiTao = CHINH_THUC)',
  })
  buoiHocThu: ClassSessionSummaryDto | null;

  @ApiProperty({
    type: [TravelBufferWarningDto],
    description: 'Cảnh báo đệm di chuyển < 30 phút cho buổi học thử (nếu có)',
  })
  canhBao: TravelBufferWarningDto[];
}
