import type {
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from '@prisma/client';
import {
  type BuoiCanTinh,
  type TyLeTinhTien,
  buoiDaDuXacNhan,
  chonGiaTheoNgay,
  heSoHocPhi,
  heSoThuLao,
  phanLoaiBuoi,
  thanhTien,
  trongHieuLuc,
  xacNhanDuDieuKien,
} from './quy-tac-tinh-tien.js';

/**
 * Lập kế hoạch một lần "Tính học phí & thù lao tháng" từ dữ liệu đã nạp (thuần, không đụng DB):
 * chọn dòng nào vào phiếu học phí / bảng thù lao, với đơn giá và hệ số nào, và đếm số buổi
 * chưa đủ điều kiện. Service chỉ việc nạp dữ liệu và ghi kế hoạch này xuống DB.
 */

export interface DiemDanhNguon {
  id: number;
  ghiDanhId: number;
  nguoiThanhToanId: number;
  trangThai: TrangThaiDiemDanh;
  /** Đã nằm trong một phiếu học phí (phiếu khác phiếu NHAP của kỳ đang tính lại). */
  daGanPhieu: boolean;
}

export interface BuoiNguon extends BuoiCanTinh {
  id: number;
  lopHocId: number;
  giaSuThucDayId: number;
  phanCongThucDayId: number | null;
  /** Ngày diễn ra theo giờ Việt Nam (YYYY-MM-DD). */
  ngay: string;
  /** thoiGianKetThuc ≤ thời điểm tính. */
  daKetThuc: boolean;
  /** Đã nằm trong một bảng thù lao (bảng khác bảng NHAP của kỳ đang tính lại). */
  daGanBangThuLao: boolean;
  xacNhan: { nguoiThanhToanId: number; trangThai: TrangThaiXacNhanBuoiHoc }[];
  diemDanh: DiemDanhNguon[];
}

export interface GiaGhiDanhNguon {
  hieuLucTuNgay: string;
  hocPhiMoiBuoi: number;
}

export interface PhanCongNguon {
  id: number;
  lopHocId: number;
  giaSuId: number;
  tuNgay: string;
  denNgay: string | null;
  thuLaoMoiBuoi: number;
}

export interface DauVaoKeHoach {
  buoi: readonly BuoiNguon[];
  /** Lịch sử đơn giá theo ghiDanhId (GiaGhiDanh). */
  giaGhiDanh: ReadonlyMap<number, readonly GiaGhiDanhNguon[]>;
  phanCong: readonly PhanCongNguon[];
  tyLe: TyLeTinhTien;
  /** Người thanh toán đã có phiếu của kỳ ở trạng thái khóa → dòng mới lùi sang kỳ sau. */
  nguoiThanhToanDaKhoa: ReadonlySet<number>;
  /** Gia sư đã có bảng của kỳ ở trạng thái khóa → dòng mới lùi sang kỳ sau. */
  giaSuDaKhoa: ReadonlySet<number>;
}

export interface DongHocPhiKeHoach {
  diemDanhId: number;
  nguoiThanhToanId: number;
  donGia: number;
  heSo: number;
  thanhTien: number;
}

export interface DongThuLaoKeHoach {
  buoiHocId: number;
  giaSuId: number;
  thuLao: number;
  heSo: number;
  thanhTien: number;
  loai: LoaiBuoiHoc;
  ketQuaHocThu: KetQuaHocThu | null;
}

export interface KeHoachTinhTien {
  hocPhi: DongHocPhiKeHoach[];
  thuLao: DongThuLaoKeHoach[];
  /** Số buổi đã kết thúc nhưng còn dòng chưa tính được (chờ xác nhận, tranh chấp, thiếu dữ liệu). */
  soBuoiChuaDuDieuKien: number;
}

/**
 * Đơn giá học phí của một ghi danh tại ngày buổi học. Không có mức nào hiệu lực trước ngày đó
 * (ví dụ buổi học thử trước ngày bắt đầu chính thức) thì lấy mức sớm nhất.
 */
export function donGiaHocPhiTaiNgay(
  cacMuc: readonly GiaGhiDanhNguon[] | undefined,
  ngay: string,
): number | null {
  if (!cacMuc || cacMuc.length === 0) return null;
  const hieuLuc = chonGiaTheoNgay(cacMuc, ngay);
  if (hieuLuc) return hieuLuc.hocPhiMoiBuoi;
  const somNhat = cacMuc.reduce((a, b) =>
    b.hieuLucTuNgay < a.hieuLucTuNgay ? b : a,
  );
  return somNhat.hocPhiMoiBuoi;
}

/**
 * Thù lao/buổi của gia sư thực dạy: ưu tiên phanCongThucDayId của buổi; không có thì lấy
 * phân công của đúng gia sư – lớp hiệu lực tại ngày buổi học, cuối cùng là phân công gần nhất.
 */
export function thuLaoTaiNgay(
  buoi: Pick<
    BuoiNguon,
    'lopHocId' | 'giaSuThucDayId' | 'phanCongThucDayId' | 'ngay'
  >,
  phanCong: readonly PhanCongNguon[],
): number | null {
  if (buoi.phanCongThucDayId !== null) {
    const theoId = phanCong.find((pc) => pc.id === buoi.phanCongThucDayId);
    if (theoId) return theoId.thuLaoMoiBuoi;
  }
  const cuaGiaSu = phanCong
    .filter(
      (pc) =>
        pc.lopHocId === buoi.lopHocId && pc.giaSuId === buoi.giaSuThucDayId,
    )
    .sort((a, b) =>
      a.tuNgay === b.tuNgay ? b.id - a.id : b.tuNgay.localeCompare(a.tuNgay),
    );
  const hieuLuc = cuaGiaSu.find((pc) =>
    trongHieuLuc({ tuNgay: pc.tuNgay, denNgay: pc.denNgay }, buoi.ngay),
  );
  return (hieuLuc ?? cuaGiaSu[0])?.thuLaoMoiBuoi ?? null;
}

export function lapKeHoachTinhTien(dauVao: DauVaoKeHoach): KeHoachTinhTien {
  const hocPhi: DongHocPhiKeHoach[] = [];
  const thuLao: DongThuLaoKeHoach[] = [];
  let soBuoiChuaDuDieuKien = 0;

  for (const buoi of dauVao.buoi) {
    const cachTinh = phanLoaiBuoi(buoi);
    if (cachTinh === 'KHONG_TINH') continue;
    if (cachTinh === 'CHUA_DU_DIEU_KIEN') {
      if (buoi.daKetThuc) soBuoiChuaDuDieuKien += 1;
      continue;
    }

    const canXacNhan = cachTinh === 'DIEM_DANH';
    const xacNhanTheoNguoi = new Map(
      buoi.xacNhan.map((xn) => [xn.nguoiThanhToanId, xn.trangThai]),
    );
    let conCho = false;

    for (const dd of buoi.diemDanh) {
      if (dd.daGanPhieu) continue;
      const heSo = heSoHocPhi(buoi, dd.trangThai, dauVao.tyLe);
      if (heSo === null) continue;
      if (
        canXacNhan &&
        !xacNhanDuDieuKien(xacNhanTheoNguoi.get(dd.nguoiThanhToanId))
      ) {
        conCho = true;
        continue;
      }
      if (dauVao.nguoiThanhToanDaKhoa.has(dd.nguoiThanhToanId)) continue;
      const donGia = donGiaHocPhiTaiNgay(
        dauVao.giaGhiDanh.get(dd.ghiDanhId),
        buoi.ngay,
      );
      if (donGia === null) {
        conCho = true;
        continue;
      }
      hocPhi.push({
        diemDanhId: dd.id,
        nguoiThanhToanId: dd.nguoiThanhToanId,
        donGia,
        heSo,
        thanhTien: thanhTien(donGia, heSo),
      });
    }

    if (!buoi.daGanBangThuLao) {
      const heSo = heSoThuLao(
        buoi,
        buoi.diemDanh.map((dd) => dd.trangThai),
        dauVao.tyLe,
      );
      if (heSo === null) {
        conCho = true;
      } else if (heSo > 0) {
        if (
          canXacNhan &&
          !buoiDaDuXacNhan(buoi.xacNhan.map((x) => x.trangThai))
        ) {
          conCho = true;
        } else if (!dauVao.giaSuDaKhoa.has(buoi.giaSuThucDayId)) {
          const donGiaThuLao = thuLaoTaiNgay(buoi, dauVao.phanCong);
          if (donGiaThuLao === null) {
            conCho = true;
          } else {
            thuLao.push({
              buoiHocId: buoi.id,
              giaSuId: buoi.giaSuThucDayId,
              thuLao: donGiaThuLao,
              heSo,
              thanhTien: thanhTien(donGiaThuLao, heSo),
              loai: buoi.loai,
              ketQuaHocThu: buoi.ketQuaHocThu,
            });
          }
        }
      }
    }

    if (conCho && buoi.daKetThuc) soBuoiChuaDuDieuKien += 1;
  }

  return { hocPhi, thuLao, soBuoiChuaDuDieuKien };
}

/** Gom phần tử theo khóa, giữ thứ tự xuất hiện. */
export function gomTheo<T, K>(
  ds: readonly T[],
  khoa: (x: T) => K,
): Map<K, T[]> {
  const kq = new Map<K, T[]>();
  for (const x of ds) {
    const k = khoa(x);
    const nhom = kq.get(k);
    if (nhom) nhom.push(x);
    else kq.set(k, [x]);
  }
  return kq;
}
