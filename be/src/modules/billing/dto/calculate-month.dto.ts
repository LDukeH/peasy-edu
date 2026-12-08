import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { KY_THANG_YYYY_MM } from '../../../common/dto/ngay.js';

/** Body cho POST /billing/calculate – nút "Tính học phí & thù lao tháng" (Mục 6.7). */
export class CalculateMonthDto {
  @ApiProperty({
    description:
      'Kỳ cần tính, dạng YYYY-MM theo giờ Việt Nam. Không được là tháng trong tương lai.',
    pattern: KY_THANG_YYYY_MM.source,
    example: '2026-11',
  })
  @Matches(KY_THANG_YYYY_MM, { message: 'kyThang phải có dạng YYYY-MM' })
  kyThang: string;
}

export class TuitionCalculationSummaryDto {
  @ApiProperty({
    type: 'integer',
    description: 'Số phiếu học phí NHAP được tạo mới trong lần tính này',
    example: 18,
  })
  soPhieuTaoMoi: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số phiếu đang NHAP được tính lại (ghi đè chi tiết, giữ nguyên khoản điều chỉnh)',
    example: 2,
  })
  soPhieuTinhLai: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số phiếu của kỳ đã khóa nên bỏ qua (đã phát hành trở đi hoặc DA_HUY)',
    example: 0,
  })
  soPhieuDaKhoa: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng tongTien (VNĐ) của các phiếu NHAP vừa tạo hoặc tính lại',
    example: 23400000,
  })
  tongTienNhap: number;
}

export class PayrollCalculationSummaryDto {
  @ApiProperty({
    type: 'integer',
    description: 'Số bảng thù lao NHAP được tạo mới trong lần tính này',
    example: 9,
  })
  soBangTaoMoi: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số bảng đang NHAP được tính lại (ghi đè chi tiết, giữ nguyên điều chỉnh và khấu trừ)',
    example: 1,
  })
  soBangTinhLai: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số bảng của kỳ đã khóa nên bỏ qua (DA_CHOT hoặc DA_CHI_TRA)',
    example: 0,
  })
  soBangDaKhoa: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tổng thucNhan (VNĐ) của các bảng NHAP vừa tạo hoặc tính lại',
    example: 17800000,
  })
  tongThucNhanNhap: number;
}

/** Kết quả một lần tính học phí & thù lao tháng (idempotent). */
export class MonthlyCalculationResultDto {
  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({
    type: 'integer',
    description:
      'Số xác nhận buổi quá 48 giờ phụ huynh chưa phản hồi được chuyển sang TU_DONG_XAC_NHAN trước khi tính (Mục 6.6)',
    example: 4,
  })
  soBuoiTuDongXacNhan: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số buổi trong kỳ chưa đủ điều kiện tính tiền (chưa xác nhận, đang PHAN_DOI, hoặc CHO_XAC_NHAN do gia sư chưa cập nhật) – sẽ được xét ở lần tính sau',
    example: 3,
  })
  soBuoiChuaDuDieuKien: number;

  @ApiProperty({ type: TuitionCalculationSummaryDto })
  hocPhi: TuitionCalculationSummaryDto;

  @ApiProperty({ type: PayrollCalculationSummaryDto })
  thuLao: PayrollCalculationSummaryDto;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-01T01:00:00.000Z',
  })
  thoiDiemTinh: string;
}
