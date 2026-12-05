import { ApiProperty } from '@nestjs/swagger';
import {
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
} from '../../../common/enums/lop-hoc.enum.js';

/** Tóm tắt một buổi học trả về từ tạo lớp học thử, chi tiết lớp hoặc sinh buổi 4 tuần. */
export class ClassSessionSummaryDto {
  @ApiProperty({ type: 'integer', example: 201 })
  id: number;

  @ApiProperty({ example: 'BH000201' })
  ma: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T11:00:00.000Z',
  })
  thoiGianBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T12:30:00.000Z',
  })
  thoiGianKetThuc: string;

  @ApiProperty({
    enum: LoaiBuoiHoc,
    enumName: 'LoaiBuoiHoc',
    example: LoaiBuoiHoc.THUONG,
  })
  loai: LoaiBuoiHoc;

  @ApiProperty({
    enum: TrangThaiBuoiHoc,
    enumName: 'TrangThaiBuoiHoc',
    example: TrangThaiBuoiHoc.CHUA_DIEN_RA,
  })
  trangThai: TrangThaiBuoiHoc;

  @ApiProperty({
    enum: KetQuaHocThu,
    enumName: 'KetQuaHocThu',
    nullable: true,
    description: 'Chỉ có giá trị ở buổi HOC_THU sau khi ghi nhận kết quả',
    example: null,
  })
  ketQuaHocThu: KetQuaHocThu | null;
}
