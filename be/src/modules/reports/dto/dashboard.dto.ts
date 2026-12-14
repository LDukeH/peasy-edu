import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { KY_THANG_YYYY_MM } from '../../../common/dto/ngay.js';

export const SO_THANG_BIEU_DO_MAC_DINH = 6;
export const SO_THANG_BIEU_DO_TOI_DA = 12;

/** Query cho GET /reports/dashboard. */
export class DashboardQueryDto {
  @ApiPropertyOptional({
    description:
      'Kỳ YYYY-MM để tính số liệu tài chính; mặc định tháng hiện tại theo giờ Việt Nam. Không được là tháng trong tương lai.',
    pattern: KY_THANG_YYYY_MM.source,
    example: '2026-11',
  })
  @IsOptional()
  @Matches(KY_THANG_YYYY_MM, { message: 'kyThang phải có dạng YYYY-MM' })
  kyThang?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: SO_THANG_BIEU_DO_TOI_DA,
    default: SO_THANG_BIEU_DO_MAC_DINH,
    description: 'Số tháng của biểu đồ doanh thu, kết thúc ở kyThang',
    example: SO_THANG_BIEU_DO_MAC_DINH,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SO_THANG_BIEU_DO_TOI_DA)
  soThang?: number = SO_THANG_BIEU_DO_MAC_DINH;
}

/** Số liệu kết nối trực tiếp (tách riêng khỏi lớp học và tài chính). */
export class DashboardDirectConnectionsDto {
  @ApiProperty({
    type: 'integer',
    description:
      'Số lượt kết nối trực tiếp đã mở khóa (DONG_Y) trong kỳ kyThang theo giờ Việt Nam',
    example: 6,
  })
  daMoKhoaTrongKy: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng số lượt kết nối trực tiếp đã mở khóa lũy kế',
    example: 14,
  })
  tongDaMoKhoa: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số lời mời kết nối trực tiếp đang ở trạng thái DA_GUI (chưa quá hạn 48h)',
    example: 3,
  })
  dangChoPhanHoi: number;
}

/** Số liệu vận hành tại thời điểm xem (trừ daMoKhoaTrongKy tính theo kyThang). */
export class DashboardOperationsDto {
  @ApiProperty({
    type: 'integer',
    description:
      'Số học viên khác nhau có ghi danh DANG_HOC trong lớp HOC_THU hoặc DANG_HOC',
    example: 28,
  })
  soHocVienDangHoc: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số gia sư ở trạng thái DANG_HOAT_DONG',
    example: 25,
  })
  soGiaSuDangHoatDong: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số lớp DANG_HOC',
    example: 18,
  })
  soLopDangHoc: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số lớp HOC_THU',
    example: 2,
  })
  soLopHocThu: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số yêu cầu đang xử lý (MOI, DA_TU_VAN, DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU)',
    example: 6,
  })
  soYeuCauDangXuLy: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi CHO_XAC_NHAN: đã quá giờ kết thúc mà gia sư chưa cập nhật',
    example: 1,
  })
  soBuoiChoGiaSuCapNhat: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số buổi DA_DIEN_RA còn ít nhất một xác nhận CHUA_XAC_NHAN của phụ huynh',
    example: 5,
  })
  soBuoiChoPhuHuynhXacNhan: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số buổi có xác nhận PHAN_DOI chưa được nhân viên xử lý',
    example: 1,
  })
  soBuoiPhanDoi: number;

  @ApiProperty({
    type: DashboardDirectConnectionsDto,
    description:
      'Số liệu kết nối trực tiếp ngoài hệ thống lớp học (tách riêng khỏi tài chính)',
  })
  ketNoiTrucTiep: DashboardDirectConnectionsDto;
}

/** Một điểm trên biểu đồ doanh thu phát sinh và thực thu theo tháng. */
export class DashboardRevenuePointDto {
  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({ type: 'integer', example: 23400000 })
  doanhThuPhatSinh: number;

  @ApiProperty({ type: 'integer', example: 15000000 })
  thucThu: number;
}

/** Số liệu tài chính (Bảng 9: báo cáo tài chính chỉ dành cho QUAN_LY – gộp Chủ TT + Kế toán). */
export class DashboardFinanceDto {
  @ApiProperty({
    type: 'integer',
    description:
      'Σ tongTien phiếu học phí của kyThang đã phát hành trở đi (không tính NHAP, DA_HUY)',
    example: 23400000,
  })
  doanhThuPhatSinh: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Σ soTien phiếu thu HOP_LE có ngayThanhToan thuộc tháng kyThang (giờ Việt Nam), bất kể phiếu của kỳ nào',
    example: 15000000,
  })
  thucThu: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Công nợ hiện tại: Σ conNo phiếu DA_PHAT_HANH, THANH_TOAN_MOT_PHAN, QUA_HAN (mọi kỳ)',
    example: 8400000,
  })
  congNo: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số phiếu QUA_HAN hiện tại (mọi kỳ)',
    example: 2,
  })
  soPhieuQuaHan: number;

  @ApiProperty({
    type: 'integer',
    description: 'Σ thucNhan bảng thù lao của kyThang ở DA_CHOT hoặc DA_CHI_TRA',
    example: 17800000,
  })
  thuLaoPhatSinh: number;

  @ApiProperty({
    type: 'integer',
    description: 'Σ thucNhan bảng thù lao của kyThang ở DA_CHI_TRA',
    example: 0,
  })
  thuLaoDaChi: number;

  @ApiProperty({
    type: [DashboardRevenuePointDto],
    description: 'soThang điểm liên tiếp, cũ → mới, điểm cuối là kyThang',
  })
  bieuDoDoanhThu: DashboardRevenuePointDto[];
}

/** Kết quả GET /reports/dashboard. */
export class DashboardDto {
  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-07T08:30:00.000Z',
  })
  thoiDiemTinh: string;

  @ApiProperty({ type: DashboardOperationsDto })
  nghiepVu: DashboardOperationsDto;

  @ApiProperty({
    type: DashboardFinanceDto,
    nullable: true,
    description: 'null với DIEU_PHOI (Bảng 9: nhân viên chỉ xem báo cáo nghiệp vụ)',
  })
  taiChinh: DashboardFinanceDto | null;
}
