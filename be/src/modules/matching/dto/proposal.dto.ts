import { ApiProperty } from '@nestjs/swagger';
import {
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../../common/enums/de-xuat.enum.js';
import { GioiTinh } from '../../../common/enums/gia-su.enum.js';
import { TrangThaiYeuCau } from '../../../common/enums/yeu-cau.enum.js';

/**
 * Hồ sơ gia sư gửi phụ huynh (Mục 6.3): họ tên, ảnh, trình độ, trường,
 * kinh nghiệm. Không có SĐT, email, CCCD, địa chỉ của gia sư.
 */
export class ProposalTutorProfileDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;

  @ApiProperty({ enum: GioiTinh, enumName: 'GioiTinh', example: GioiTinh.NU })
  gioiTinh: GioiTinh;

  @ApiProperty({
    description:
      'Signed URL ảnh chân dung, hết hạn sau 5 phút (PH không gọi được /storage/signed-url); null khi tệp không có trên Storage (vd. dữ liệu seed)',
    type: String,
    nullable: true,
    example:
      'https://project-ref.supabase.co/storage/v1/object/sign/peasy-private/ung-tuyen/...',
  })
  anhChanDungUrl: string | null;

  @ApiProperty({ example: 'Sinh viên' })
  trinhDo: string;

  @ApiProperty({ example: 'ĐH Sư phạm TP.HCM' })
  truongDaoTao: string;

  @ApiProperty({ example: 'Sư phạm Toán' })
  chuyenNganh: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2 năm dạy kèm Toán lớp 6–9',
  })
  kinhNghiem: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Kiên nhẫn, dạy chắc kiến thức nền.',
  })
  gioiThieu: string | null;
}

/** Liên hệ của gia sư, chỉ mở sau khi gia sư nhận lớp. */
export class LienHeGiaSuDto {
  @ApiProperty({ example: '0903826154' })
  soDienThoai: string;

  @ApiProperty({ example: 'han.vu@example.com' })
  email: string;
}

/** Một hồ sơ trong đợt đề xuất (Mục 4.2.8) – góc nhìn NV và PH. */
export class ProposalDto {
  @ApiProperty({
    description: 'Khóa kỹ thuật, dùng cho POST /proposals/:id/parent-response',
    type: 'integer',
    example: 41,
  })
  id: number;

  @ApiProperty({
    description: 'Mã đề xuất do server sinh: <mã YC>-D<đợt>-<thứ tự>',
    example: 'YC00012-D1-1',
  })
  ma: string;

  @ApiProperty({ type: 'integer', example: 12 })
  yeuCauId: number;

  @ApiProperty({
    description: 'Đợt đề xuất, bắt đầu từ 1',
    type: 'integer',
    example: 1,
  })
  dot: number;

  @ApiProperty({
    description: 'Thứ tự ưu tiên trong đợt (1–3)',
    type: 'integer',
    example: 1,
  })
  thuTu: number;

  @ApiProperty({
    description:
      'Điểm xếp hạng lưu tại thời điểm gửi (0–100); null với vai trò PHU_HUYNH',
    type: Number,
    nullable: true,
    example: 86.5,
  })
  diemPhuHop: number | null;

  @ApiProperty({ type: ProposalTutorProfileDto })
  giaSu: ProposalTutorProfileDto;

  @ApiProperty({
    enum: PhanHoiDeXuatPhuHuynh,
    enumName: 'PhanHoiDeXuatPhuHuynh',
    example: PhanHoiDeXuatPhuHuynh.CHON,
  })
  phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
  })
  lyDoPhuHuynh: string | null;

  @ApiProperty({
    description:
      'CHUA_PHAN_HOI khi PH chưa chọn hoặc lời mời đang chờ; QUA_HAN khi quá hanPhanHoiGiaSu mà GS chưa trả lời',
    enum: PhanHoiDeXuatGiaSu,
    enumName: 'PhanHoiDeXuatGiaSu',
    example: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
  })
  phanHoiGiaSu: PhanHoiDeXuatGiaSu;

  @ApiProperty({
    description: 'Lý do gia sư từ chối lời mời; null với vai trò PHU_HUYNH',
    type: String,
    nullable: true,
    example: null,
  })
  lyDoGiaSu: string | null;

  @ApiProperty({
    description:
      'Hạn gia sư trả lời lời mời (lúc PH chọn + 24 giờ); null khi PH chưa chọn hồ sơ này',
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-02T03:00:00.000Z',
  })
  hanPhanHoiGiaSu: Date | null;

  @ApiProperty({
    description: 'Chỉ có khi phanHoiGiaSu = NHAN; trước đó luôn null',
    type: LienHeGiaSuDto,
    nullable: true,
  })
  lienHeGiaSu: LienHeGiaSuDto | null;
}

/** Một đợt gửi cho phụ huynh, tối đa 3 hồ sơ. */
export class ProposalBatchDto {
  @ApiProperty({ type: 'integer', example: 1 })
  dot: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-01T02:30:00.000Z',
  })
  thoiDiemGui: Date;

  @ApiProperty({
    description: 'Sắp theo thuTu tăng dần',
    type: [ProposalDto],
  })
  deXuat: ProposalDto[];
}

/** Toàn bộ đề xuất của một yêu cầu, đợt mới nhất đứng đầu. */
export class RequestProposalsDto {
  @ApiProperty({ type: 'integer', example: 12 })
  yeuCauId: number;

  @ApiProperty({ example: 'YC00012' })
  maYeuCau: string;

  @ApiProperty({
    enum: TrangThaiYeuCau,
    enumName: 'TrangThaiYeuCau',
    example: TrangThaiYeuCau.DA_DE_XUAT,
  })
  trangThaiYeuCau: TrangThaiYeuCau;

  @ApiProperty({
    description:
      'Các đợt đã gửi, đợt mới nhất trước; đợt cũ giữ lại làm lịch sử (Mục B1). Rỗng khi chưa gửi đợt nào.',
    type: [ProposalBatchDto],
  })
  dotDeXuat: ProposalBatchDto[];
}
