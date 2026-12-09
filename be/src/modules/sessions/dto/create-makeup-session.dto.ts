import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsISO8601,
  Matches,
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { GIO_PHUT_REGEX, NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { TravelBufferWarningDto } from '../../classes/dto/schedule-conflict.dto.js';
import { SessionDetailDto } from './session.dto.js';

function GioKetThucSauGioBatDau(): PropertyDecorator {
  return ValidateBy({
    name: 'gioKetThucSauGioBatDau',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { gioBatDau?: unknown } | undefined;
        if (
          typeof value !== 'string' ||
          typeof dto?.gioBatDau !== 'string' ||
          !GIO_PHUT_REGEX.test(value) ||
          !GIO_PHUT_REGEX.test(dto.gioBatDau)
        ) {
          return true;
        }
        return value > dto.gioBatDau;
      },
      defaultMessage: () => 'gioKetThuc phải lớn hơn gioBatDau',
    },
  });
}

/** Body cho POST /sessions/:id/makeup (điều phối tạo buổi học bù từ buổi thường đã nghỉ). */
export class CreateMakeupSessionDto {
  @ApiProperty({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description: 'Ngày học bù (YYYY-MM-DD, giờ Việt Nam)',
    example: '2026-12-12',
  })
  @Matches(NGAY_YYYY_MM_DD, { message: 'ngay phải có dạng YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  ngay: string;

  @ApiProperty({
    description: 'Giờ bắt đầu buổi học bù HH:mm (giờ Việt Nam)',
    pattern: GIO_PHUT_REGEX.source,
    example: '18:00',
  })
  @Matches(GIO_PHUT_REGEX, { message: 'gioBatDau phải có dạng HH:mm' })
  gioBatDau: string;

  @ApiPropertyOptional({
    description:
      'Giờ kết thúc HH:mm (giờ Việt Nam; phải lớn hơn gioBatDau). Nếu bỏ trống, server tự cộng LopHoc.thoiLuongPhut.',
    pattern: GIO_PHUT_REGEX.source,
    example: '19:30',
  })
  @ValidateIf((_, value) => value !== undefined)
  @Matches(GIO_PHUT_REGEX, { message: 'gioKetThuc phải có dạng HH:mm' })
  @GioKetThucSauGioBatDau()
  gioKetThuc?: string;
}

/** Phản hồi 201 Created của POST /sessions/:id/makeup. */
export class CreateMakeupSessionResponseDto {
  @ApiProperty({ type: SessionDetailDto })
  buoiHoc: SessionDetailDto;

  @ApiProperty({
    type: [TravelBufferWarningDto],
    description:
      'Cảnh báo mềm khi hai buổi TAI_NHA khác địa điểm của cùng gia sư cách nhau < 30 phút (không chặn lưu)',
  })
  canhBao: TravelBufferWarningDto[];
}
