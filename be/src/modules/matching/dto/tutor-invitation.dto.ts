import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { PhanHoiDeXuatGiaSu } from '../../../common/enums/de-xuat.enum.js';
import { CapHoc } from '../../../common/enums/mon-hoc.enum.js';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';
import { KhungGioMongMuonDto } from '../../requests/dto/khung-gio-mong-muon.dto.js';

/**
 * Nhu cầu học gửi kèm lời mời. Không có SĐT, họ tên, địa chỉ cụ thể
 * của PH/HV cho tới khi gia sư nhận lớp (Mục 6.3).
 */
export class InvitationRequestDto {
  @ApiProperty({ example: 'YC00012' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 1 })
  monHocId: number;

  @ApiProperty({ example: 'Toán' })
  tenMonHoc: string;

  @ApiProperty({ enum: CapHoc, enumName: 'CapHoc', example: CapHoc.THCS })
  capHoc: CapHoc;

  @ApiProperty({ example: '8' })
  khoiLop: string;

  @ApiProperty({ example: 'Lấy lại gốc hình học, chuẩn bị thi vào lớp 10' })
  mucTieu: string;

  @ApiProperty({
    enum: HinhThucHoc,
    enumName: 'HinhThucHoc',
    example: HinhThucHoc.TAI_NHA,
  })
  hinhThuc: HinhThucHoc;

  @ApiProperty({
    description:
      'Khu vực nhận dạy của gia sư khớp với địa điểm học (TAI_NHA); null khi ONLINE. Địa chỉ cụ thể nằm trong lienHePhuHuynh sau khi nhận lớp.',
    type: String,
    nullable: true,
    example: 'Bình Thạnh',
  })
  khuVucHoc: string | null;

  @ApiProperty({ type: 'integer', example: 2 })
  soBuoiMoiTuan: number;

  @ApiProperty({ type: 'integer', example: 90 })
  thoiLuongPhut: number;

  @ApiProperty({ type: [KhungGioMongMuonDto] })
  khungGioMongMuon: KhungGioMongMuonDto[];

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-12-07',
  })
  ngayMuonBatDau: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Mất gốc hình học lớp 7',
  })
  hocLucHienTai: string | null;

  @ApiProperty({
    description: 'Yêu cầu riêng của PH về gia sư',
    type: String,
    nullable: true,
    example: 'Ưu tiên gia sư nữ',
  })
  tieuChiGiaSu: string | null;

  @ApiProperty({
    description: 'Số học viên trong yêu cầu (1–4)',
    type: 'integer',
    example: 1,
  })
  soHocVien: number;
}

/** Liên hệ của người đại diện, chỉ mở cho gia sư sau khi nhận lớp. */
export class LienHePhuHuynhDto {
  @ApiProperty({
    description: 'Họ tên PH, hoặc học viên nếu tự đại diện',
    example: 'Đặng Kim Chi',
  })
  hoTen: string;

  @ApiProperty({ type: String, nullable: true, example: '0906218834' })
  soDienThoai: string | null;

  @ApiProperty({
    description: 'Địa chỉ học; null khi ONLINE',
    type: String,
    nullable: true,
    example: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
  })
  diaChiHoc: string | null;
}

/**
 * Lời mời nhận lớp của gia sư: chỉ là hồ sơ PH đã chọn (phanHoiPhuHuynh = CHON).
 * Hồ sơ PH chưa chọn hoặc đã từ chối không hiện với gia sư.
 */
export class TutorInvitationDto {
  @ApiProperty({
    description: 'id đề xuất, dùng cho POST /proposals/:id/tutor-response',
    type: 'integer',
    example: 41,
  })
  id: number;

  @ApiProperty({ example: 'YC00012-D1-1' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 1 })
  dot: number;

  @ApiProperty({
    description: 'Hạn trả lời (lúc PH chọn + 24 giờ); quá hạn coi như từ chối',
    type: String,
    format: 'date-time',
    example: '2026-12-02T03:00:00.000Z',
  })
  hanPhanHoi: Date;

  @ApiProperty({
    enum: PhanHoiDeXuatGiaSu,
    enumName: 'PhanHoiDeXuatGiaSu',
    example: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
  })
  phanHoiGiaSu: PhanHoiDeXuatGiaSu;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoGiaSu: string | null;

  @ApiProperty({ type: InvitationRequestDto })
  yeuCau: InvitationRequestDto;

  @ApiProperty({
    description: 'Chỉ có khi phanHoiGiaSu = NHAN; trước đó luôn null',
    type: LienHePhuHuynhDto,
    nullable: true,
  })
  lienHePhuHuynh: LienHePhuHuynhDto | null;
}

export class TutorInvitationListDto {
  @ApiProperty({ type: [TutorInvitationDto] })
  items: TutorInvitationDto[];

  @ApiProperty({ type: 'integer', example: 3 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}

/** Lọc lời mời của gia sư đang đăng nhập. */
export class ListInvitationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'CHUA_PHAN_HOI = lời mời đang chờ trả lời',
    enum: PhanHoiDeXuatGiaSu,
    enumName: 'PhanHoiDeXuatGiaSu',
  })
  @IsOptional()
  @IsEnum(PhanHoiDeXuatGiaSu)
  phanHoiGiaSu?: PhanHoiDeXuatGiaSu;
}
