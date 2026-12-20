import { ApiProperty } from '@nestjs/swagger';
import { GioiTinh, HinhThucDay } from '../../../common/enums/gia-su.enum.js';
import { LichRanhDto } from '../../tutors/dto/lich-ranh.dto.js';
import { MonDayDto } from '../../tutors/dto/mon-day.dto.js';
import { TrangThaiLoiMoiKetNoi } from './direct-connection.enum.js';

/** Thông tin cơ bản gia sư cho cổng Tự kết nối — tuyệt đối không chứa PII. */
export class DirectTutorSummaryDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;

  @ApiProperty({ enum: GioiTinh, enumName: 'GioiTinh', example: GioiTinh.NU })
  gioiTinh: GioiTinh;

  @ApiProperty({ example: 'ung-tuyen/0903826154/chan-dung.jpg' })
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
    description: 'VND/buổi',
    type: 'integer',
    nullable: true,
    example: 200000,
  })
  thuLaoMongMuon: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2 năm dạy kèm Toán lớp 6–9',
  })
  kinhNghiem: string | null;

  @ApiProperty({ type: [MonDayDto] })
  monDay: MonDayDto[];

  @ApiProperty({
    description: 'true khi gia sư có ≥ 1 hồ sơ năng lực trạng thái DA_XAC_MINH',
    example: true,
  })
  daXacMinhHoSo: boolean;

  @ApiProperty({ type: 'integer', example: 2 })
  soHoSoDaXacMinh: number;

  @ApiProperty({
    description:
      'Trạng thái lời mời gần nhất giữa tài khoản đang đăng nhập và gia sư này; null nếu chưa từng gửi',
    enum: TrangThaiLoiMoiKetNoi,
    enumName: 'TrangThaiLoiMoiKetNoi',
    nullable: true,
    example: null,
  })
  trangThaiLoiMoiHienTai: TrangThaiLoiMoiKetNoi | null;
}

export class DirectTutorListResponseDto {
  @ApiProperty({ type: [DirectTutorSummaryDto] })
  items: DirectTutorSummaryDto[];

  @ApiProperty({ type: 'integer', example: 12 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 12 })
  pageSize: number;
}

/** Chi tiết cơ bản gia sư cho cổng Tự kết nối — tuyệt đối không chứa PII hay tệp giấy tờ. */
export class DirectTutorDetailDto extends DirectTutorSummaryDto {
  @ApiProperty({ example: '2022–2026' })
  nienKhoa: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  donViCongTac: string | null;

  @ApiProperty({ type: Boolean, nullable: true, example: null })
  laGiaoVienCongLap: boolean | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Chia nhỏ kiến thức, luyện tập từng bước để học viên hiểu bản chất.',
  })
  gioiThieu: string | null;

  @ApiProperty({ type: [LichRanhDto] })
  lichRanh: LichRanhDto[];

  @ApiProperty({
    description: 'ID lời mời đang ở trạng thái DA_GUI với gia sư này (nếu có)',
    type: 'integer',
    nullable: true,
    example: null,
  })
  loiMoiDangChoId: number | null;
}
