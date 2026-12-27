import { InternalServerErrorException } from '@nestjs/common';
import {
  kyThangTaiVietNam,
  luiKyThang,
} from '../../common/ngay-gio.js';
import { soNguyenDuong } from '../../common/tham-so-nghiep-vu.js';

export interface BonDiem {
  diemChuyenMon: number;
  diemPhuongPhap: number;
  diemDungGio: number;
  diemThaiDo: number;
}

export interface ThamSoGanCo {
  soThang: number;
  trungBinhDuoi: number;
  soDanhGiaKhongTotTu: number;
  diemKhongTotToiDa: number;
}

export interface TongHopDanhGia {
  soDanhGia: number;
  diemTrungBinh: number;
  soDanhGiaKhongTot: number;
  coCanhBao: boolean;
  lyDo: string[];
}

/** Kỳ tháng đang được phụ huynh chấm điểm (tháng liền trước theo giờ VN). */
export function kyDuocCham(bayGio: Date): string {
  return luiKyThang(kyThangTaiVietNam(bayGio), 1);
}

/** soThang kỳ gần nhất, mới trước (bắt đầu từ kyDuocCham). */
export function cacKyGanNhat(bayGio: Date, soThang: number): string[] {
  const kyHienTai = kyDuocCham(bayGio);
  return Array.from({ length: soThang }, (_, i) => luiKyThang(kyHienTai, i));
}

/**
 * Đọc và kiểm dạng hai tham số nghiệp vụ gắn cờ.
 * Sai dạng → InternalServerErrorException (dữ liệu seed bị hỏng).
 */
export function docThamSoGanCo(
  giaTriDieuKien: unknown,
  giaTriKhongTot: unknown,
): ThamSoGanCo {
  const dieu = giaTriDieuKien as Record<string, unknown> | null;
  if (
    typeof dieu !== 'object' ||
    dieu === null ||
    typeof dieu.soThang !== 'number' ||
    typeof dieu.trungBinhDuoi !== 'number' ||
    typeof dieu.soDanhGiaKhongTotTu !== 'number' ||
    typeof giaTriKhongTot !== 'number'
  ) {
    throw new InternalServerErrorException(
      'Tham số nghiệp vụ gắn cờ không hợp lệ',
    );
  }
  return {
    soThang: soNguyenDuong('gia_su_dieu_kien_gan_co.soThang', dieu.soThang),
    trungBinhDuoi: dieu.trungBinhDuoi,
    soDanhGiaKhongTotTu: dieu.soDanhGiaKhongTotTu,
    diemKhongTotToiDa: giaTriKhongTot,
  };
}

/** Số trong lyDo dùng dấu phẩy thập phân (theo tiếng Việt). */
function soVn(n: number): string {
  return String(n).replace('.', ',');
}

/**
 * Tổng hợp danh sách đánh giá thành điểm trung bình và cờ cảnh báo.
 * ds phải có ít nhất 1 phần tử.
 * diemTrungBinh cắt xuống 2 chữ số; so ngưỡng trên giá trị chưa làm tròn.
 */
export function tongHopDanhGia(
  ds: BonDiem[],
  thamSo: ThamSoGanCo,
): TongHopDanhGia {
  const soDanhGia = ds.length;
  let tongDiem = 0;
  let soDanhGiaKhongTot = 0;

  for (const item of ds) {
    const tong4 =
      item.diemChuyenMon +
      item.diemPhuongPhap +
      item.diemDungGio +
      item.diemThaiDo;
    tongDiem += tong4;
    // Đánh giá không tốt: trung bình của riêng nó ≤ ngưỡng
    if (tong4 / 4 <= thamSo.diemKhongTotToiDa) {
      soDanhGiaKhongTot += 1;
    }
  }

  // diemTrungBinh cắt xuống 2 chữ số (không làm tròn)
  const diemTrungBinh =
    Math.floor((tongDiem * 25) / soDanhGia) / 100;

  // So ngưỡng trên giá trị chưa làm tròn
  const trungBinhThucTe = tongDiem / (soDanhGia * 4);
  const lyDo: string[] = [];

  if (trungBinhThucTe < thamSo.trungBinhDuoi) {
    lyDo.push(
      `Điểm trung bình ${soVn(diemTrungBinh)}, dưới ngưỡng ${soVn(thamSo.trungBinhDuoi)}`,
    );
  }
  if (soDanhGiaKhongTot >= thamSo.soDanhGiaKhongTotTu) {
    lyDo.push(
      `${soDanhGiaKhongTot} đánh giá không tốt, ngưỡng là ${thamSo.soDanhGiaKhongTotTu}`,
    );
  }

  return {
    soDanhGia,
    diemTrungBinh,
    soDanhGiaKhongTot,
    coCanhBao: lyDo.length > 0,
    lyDo,
  };
}
