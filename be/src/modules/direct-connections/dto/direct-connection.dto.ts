import { ApiProperty } from '@nestjs/swagger';
import { HinhThucHoc } from '../../../common/enums/yeu-cau.enum.js';
import {
  LoaiNguoiGuiKetNoi,
  TrangThaiLoiMoiKetNoi,
} from './direct-connection.enum.js';

export class DirectConnectionSubjectDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ example: 'MH01' })
  ma: string;

  @ApiProperty({ example: 'Toán' })
  ten: string;
}

export class DirectConnectionTutorBriefDto {
  @ApiProperty({ type: 'integer', example: 16 })
  id: number;

  @ApiProperty({ example: 'GS00016' })
  ma: string;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;

  @ApiProperty({ example: 'ung-tuyen/0903826154/chan-dung.jpg' })
  anhChanDung: string;

  @ApiProperty({ example: 'Sinh viên' })
  trinhDo: string;

  @ApiProperty({ example: 'ĐH Sư phạm TP.HCM' })
  truongDaoTao: string;

  @ApiProperty({ example: true })
  daXacMinhHoSo: boolean;
}

export class UnlockedContactDto {
  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  hoTen: string;

  @ApiProperty({ type: String, nullable: true, example: '0903826154' })
  soDienThoai: string | null;

  @ApiProperty({ type: String, nullable: true, example: '0903826154' })
  zalo: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'han.vu@example.com' })
  email: string | null;
}

export class DirectConnectionSenderBriefDto {
  @ApiProperty({
    enum: LoaiNguoiGuiKetNoi,
    enumName: 'LoaiNguoiGuiKetNoi',
    example: LoaiNguoiGuiKetNoi.PHU_HUYNH,
  })
  loaiNguoiGui: LoaiNguoiGuiKetNoi;

  @ApiProperty({ example: 'Nguyễn Văn An' })
  hoTen: string;
}

export class UnlockedSenderContactDto extends UnlockedContactDto {
  @ApiProperty({
    enum: LoaiNguoiGuiKetNoi,
    enumName: 'LoaiNguoiGuiKetNoi',
    example: LoaiNguoiGuiKetNoi.PHU_HUYNH,
  })
  loaiNguoiGui: LoaiNguoiGuiKetNoi;
}

class DirectConnectionBaseItemDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ example: 'KN00001' })
  ma: string;

  @ApiProperty({
    enum: TrangThaiLoiMoiKetNoi,
    enumName: 'TrangThaiLoiMoiKetNoi',
    example: TrangThaiLoiMoiKetNoi.DA_GUI,
  })
  trangThai: TrangThaiLoiMoiKetNoi;

  @ApiProperty({ example: 'Lớp 8' })
  capLop: string;

  @ApiProperty({
    enum: HinhThucHoc,
    enumName: 'HinhThucHoc',
    example: HinhThucHoc.TAI_NHA,
  })
  hinhThuc: HinhThucHoc;

  @ApiProperty({ example: 'Tối Thứ 2, Thứ 4, Thứ 6 (18:30–20:00)' })
  khungGioMongMuon: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Cháu học khá cơ bản, muốn luyện thêm hình học.',
  })
  loiNhan: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  thoiDiemGui: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  hanPhanHoi: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  thoiDiemPhanHoi: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  thoiDiemMoKhoa: Date | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  lyDoTuChoi: string | null;

  @ApiProperty({ type: 'integer', example: 0 })
  phiMoKhoa: number;

  @ApiProperty({ type: DirectConnectionSubjectDto })
  monHoc: DirectConnectionSubjectDto;

  @ApiProperty({
    description: 'Chỉ trả về khi trạng thái là DONG_Y; ngược lại là null',
    type: String,
    nullable: true,
    example: null,
  })
  mienTruTrachNhiem: string | null;
}

export class DirectConnectionSenderItemDto extends DirectConnectionBaseItemDto {
  @ApiProperty({ type: DirectConnectionTutorBriefDto })
  giaSu: DirectConnectionTutorBriefDto;

  @ApiProperty({
    description: 'Chỉ mở khóa khi trạng thái là DONG_Y; ngược lại là null',
    type: UnlockedContactDto,
    nullable: true,
  })
  lienHeGiaSu: UnlockedContactDto | null;
}

export class DirectConnectionSenderListDto {
  @ApiProperty({
    description: 'Số lời mời đang chờ phản hồi (DA_GUI) hiện tại (0..5)',
    type: 'integer',
    example: 2,
  })
  soDangCho: number;

  @ApiProperty({
    description: 'Giới hạn số lời mời DA_GUI đồng thời',
    type: 'integer',
    example: 5,
  })
  gioiHanDangCho: number;

  @ApiProperty({ type: [DirectConnectionSenderItemDto] })
  items: DirectConnectionSenderItemDto[];

  @ApiProperty({ type: 'integer', example: 4 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}

export class DirectConnectionTutorItemDto extends DirectConnectionBaseItemDto {
  @ApiProperty({ type: DirectConnectionSenderBriefDto })
  nguoiGui: DirectConnectionSenderBriefDto;

  @ApiProperty({
    description: 'Chỉ mở khóa khi trạng thái là DONG_Y; ngược lại là null',
    type: UnlockedSenderContactDto,
    nullable: true,
  })
  lienHeNguoiGui: UnlockedSenderContactDto | null;
}

export class DirectConnectionTutorListDto {
  @ApiProperty({ type: [DirectConnectionTutorItemDto] })
  items: DirectConnectionTutorItemDto[];

  @ApiProperty({ type: 'integer', example: 4 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}
