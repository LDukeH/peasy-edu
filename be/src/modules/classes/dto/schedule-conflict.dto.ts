import { ApiProperty } from '@nestjs/swagger';
import {
  DoiTuongTrungLich,
  LoaiCanhBaoLich,
  MaLoiTrungLich,
} from '../../../common/enums/lop-hoc.enum.js';

/** Chi tiết một xung đột lịch cứng S05 (Mục 6.5, Bảng 17). */
export class ScheduleConflictItemDto {
  @ApiProperty({
    enum: DoiTuongTrungLich,
    enumName: 'DoiTuongTrungLich',
    example: DoiTuongTrungLich.GIA_SU,
  })
  doiTuong: DoiTuongTrungLich;

  @ApiProperty({ type: 'integer', example: 16 })
  doiTuongId: number;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  tenDoiTuong: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'ID buổi học đang trùng; null nếu rơi vào fallback DB 23P01',
    example: 123,
  })
  buoiHocId: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'BH000123',
  })
  maBuoiHoc: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 12,
  })
  lopHocId: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'LP00012',
  })
  maLopHoc: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Thời điểm bắt đầu của buổi dự kiến bị trùng',
    example: '2026-12-07T11:00:00.000Z',
  })
  thoiGianDeXuatBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Thời điểm kết thúc của buổi dự kiến bị trùng',
    example: '2026-12-07T12:30:00.000Z',
  })
  thoiGianDeXuatKetThuc: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Thời điểm bắt đầu của buổi đang trùng',
    example: '2026-12-07T11:30:00.000Z',
  })
  thoiGianTrungBatDau: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Thời điểm kết thúc của buổi đang trùng',
    example: '2026-12-07T13:00:00.000Z',
  })
  thoiGianTrungKetThuc: string | null;
}

/**
 * Phản hồi lỗi 409 Conflict mở rộng từ ErrorResponseDto cho màn hình trùng lịch S05.
 * Giữ nguyên statusCode/message/error để tương thích error handler chung của FE.
 */
export class ScheduleConflictErrorDto {
  @ApiProperty({ type: 'integer', example: 409 })
  statusCode: number;

  @ApiProperty({
    description: 'Thông báo lỗi tổng quát cho xung đột lịch hoặc sai trạng thái',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Buổi học dự kiến bị trùng lịch gia sư',
  })
  message: string | string[];

  @ApiProperty({ example: 'Conflict' })
  error: string;

  @ApiProperty({
    enum: MaLoiTrungLich,
    enumName: 'MaLoiTrungLich',
    description:
      'LICH_TRUNG: ứng dụng phát hiện trùng; LICH_TRUNG_DB: race condition PostgreSQL 23P01; TRANG_THAI_KHONG_HOP_LE: sai trạng thái YC/lớp',
    example: MaLoiTrungLich.LICH_TRUNG,
  })
  code: MaLoiTrungLich;

  @ApiProperty({
    type: [ScheduleConflictItemDto],
    description:
      'Danh sách các ca trùng (gia sư và/hoặc học viên). Mảng rỗng khi lỗi trạng thái (TRANG_THAI_KHONG_HOP_LE); khi rơi vào fallback DB 23P01 (LICH_TRUNG_DB) có thể rỗng hoặc chỉ chứa khung đề xuất (các trường buổi đang trùng = null).',
  })
  chiTietTrung: ScheduleConflictItemDto[];
}

/**
 * Cảnh báo mềm khi hai buổi TAI_NHA khác địa điểm của cùng gia sư cách nhau < 30 phút (Bảng 17).
 * Không chặn lưu; trả trong mảng canhBao của phản hồi 200/201.
 */
export class TravelBufferWarningDto {
  @ApiProperty({
    enum: LoaiCanhBaoLich,
    enumName: 'LoaiCanhBaoLich',
    example: LoaiCanhBaoLich.DEM_DI_CHUYEN_NGAN,
  })
  loai: LoaiCanhBaoLich;

  @ApiProperty({ type: 'integer', example: 16 })
  giaSuId: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T12:45:00.000Z',
  })
  buoiMoiBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T14:15:00.000Z',
  })
  buoiMoiKetThuc: string;

  @ApiProperty({ example: '123 Nguyễn Văn Cừ, Q.5, TP.HCM' })
  diaDiemMoi: string;

  @ApiProperty({ type: 'integer', example: 120 })
  buoiLienKeId: number;

  @ApiProperty({ example: 'BH000120' })
  maBuoiLienKe: string;

  @ApiProperty({ example: 'LP00009' })
  maLopLienKe: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T11:00:00.000Z',
  })
  buoiLienKeBatDau: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T12:30:00.000Z',
  })
  buoiLienKeKetThuc: string;

  @ApiProperty({ example: '45 Lý Tự Trọng, Q.1, TP.HCM' })
  diaDiemLienKe: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 29,
    description: 'Khoảng cách giữa hai buổi tại nhà khác địa điểm (phút)',
    example: 15,
  })
  khoangCachPhut: number;
}
