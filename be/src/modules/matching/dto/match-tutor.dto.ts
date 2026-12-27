import { ApiProperty } from '@nestjs/swagger';
import { GioiTinh, HinhThucDay } from '../../../common/enums/gia-su.enum.js';
import { KhungGioMongMuonDto } from '../../requests/dto/khung-gio-mong-muon.dto.js';

/**
 * Một gia sư đủ tiêu chí cứng cho yêu cầu (Mục 6.3, Bảng 16).
 * Chỉ NV xem; không có SĐT, email, CCCD, địa chỉ, tài khoản ngân hàng.
 */
export class MatchTutorDto {
  @ApiProperty({
    description: 'id gia sư, dùng trong giaSuIds khi tạo đợt đề xuất',
    type: 'integer',
    example: 16,
  })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;

  @ApiProperty({ enum: GioiTinh, enumName: 'GioiTinh', example: GioiTinh.NU })
  gioiTinh: GioiTinh;

  @ApiProperty({
    description:
      'Đường dẫn ảnh chân dung trong Storage; xem ảnh qua POST /storage/signed-url',
    example: 'ung-tuyen/3f2c9a1e-7b4d-4e8a-9c1f-2d6b8e0a5c71/chan-dung.jpg',
  })
  anhChanDung: string;

  @ApiProperty({ example: 'Sinh viên' })
  trinhDo: string;

  @ApiProperty({ example: 'ĐH Sư phạm TP.HCM' })
  truongDaoTao: string;

  @ApiProperty({ example: 'Sư phạm Toán' })
  chuyenNganh: string;

  @ApiProperty({
    enum: HinhThucDay,
    enumName: 'HinhThucDay',
    example: HinhThucDay.CA_HAI,
  })
  hinhThucDay: HinhThucDay;

  @ApiProperty({ type: [String], example: ['Bình Thạnh', 'Phú Nhuận'] })
  khuVucNhanDay: string[];

  @ApiProperty({
    description: 'VND/buổi; null nếu gia sư chưa khai báo',
    type: 'integer',
    nullable: true,
    example: 200000,
  })
  thuLaoMongMuon: number | null;

  @ApiProperty({
    description:
      'Tiêu chí mềm: true khi thù lao mong muốn > thù lao tính từ ngân sách PH (= ngân sách × (1 − tỷ lệ phí dịch vụ)); null khi YC không có ngân sách hoặc GS chưa khai thù lao. NV vẫn được đề xuất.',
    type: Boolean,
    nullable: true,
    example: false,
  })
  vuotNganSach: boolean | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2 năm dạy kèm Toán lớp 6–9',
  })
  kinhNghiem: string | null;

  @ApiProperty({
    description:
      'Số lớp đang hoạt động của gia sư (Mục 6.2); trạng thái lớp nào được tính do W3-BE1 chốt',
    type: 'integer',
    example: 2,
  })
  soLopDangDay: number;

  @ApiProperty({
    description:
      'Giới hạn lớp áp dụng cho gia sư (riêng của GS, mặc định tham số gia_su_so_lop_hoat_dong_toi_da = 5); luôn > soLopDangDay',
    type: 'integer',
    example: 5,
  })
  soLopToiDa: number;

  @ApiProperty({
    description:
      'Các khung giờ mong muốn của YC mà gia sư dạy được (nằm trọn trong lịch rảnh, không trùng lịch dạy hiện có, đã tính đệm di chuyển); ít nhất soBuoiMoiTuan khung',
    type: [KhungGioMongMuonDto],
  })
  khungGioKhop: KhungGioMongMuonDto[];

  @ApiProperty({
    description:
      'Điểm xếp hạng 0–100 do server tính để sắp thứ tự gợi ý; lưu lại vào đề xuất khi NV gửi. MVP dùng công thức rút gọn trên dữ liệu đang có (công thức 5 trọng số Bảng 16 thuộc backlog).',
    type: 'number',
    minimum: 0,
    maximum: 100,
    example: 86.5,
  })
  diemPhuHop: number;
}

export class MatchTutorListDto {
  @ApiProperty({ type: [MatchTutorDto] })
  items: MatchTutorDto[];

  @ApiProperty({
    description: 'Số gia sư đủ tiêu chí (sau bộ lọc q, gioiTinh)',
    type: 'integer',
    example: 6,
  })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;

  @ApiProperty({
    description:
      'Số gia sư DANG_HOAT_DONG đã xét, để FE hiển thị "N gia sư → total hồ sơ đủ điều kiện"',
    type: 'integer',
    example: 15,
  })
  soGiaSuDaXet: number;

  @ApiProperty({
    description:
      'Tỷ lệ phí dịch vụ (%) dùng để tính trần thù lao gia sư từ ngân sách phụ huynh',
    type: 'number',
    example: 20,
  })
  phiDichVuPhanTram: number;

  @ApiProperty({
    description:
      'Trần thù lao tối đa mỗi buổi cho gia sư (= ngân sách PH × (1 − phí dịch vụ %)); null nếu YC không có ngân sách',
    type: 'integer',
    nullable: true,
    example: 200000,
  })
  tranThuLaoMoiBuoi: number | null;
}
