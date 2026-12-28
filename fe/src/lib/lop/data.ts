/**
 * Dữ liệu, kiểu và logic thuần cho nhóm màn "Mở lớp · Danh sách lớp · Lịch học · Cảnh báo trùng lịch (S05)".
 *
 * Không đọc đồng hồ hệ thống: mọi ngày là chuỗi ISO `yyyy-mm-dd`, mọi giờ là `HH:mm`
 * (dự án bật Cache Components nên không được gọi `new Date()` khi render).
 * Các hàm ở đây là thuần tuý để dễ thay bằng BE: khi BE có endpoint buổi học, phần
 * `timXungDot` nên chuyển sang phía server (BE trả 409 kèm bản ghi trùng).
 */
import { DANH_SACH_GIA_SU } from "@/lib/yeu-cau/tutors";

/* ================================ Nhãn & hằng số ================================ */

/** Khớp enum BE `TrangThaiLopHoc`. */
export type TrangThaiLop = "HOC_THU" | "DANG_HOC" | "TAM_DUNG" | "KET_THUC" | "HUY";

export const TRANG_THAI_LOP_LABEL: Record<TrangThaiLop, string> = {
  DANG_HOC: "Đang học",
  HOC_THU: "Học thử",
  TAM_DUNG: "Tạm dừng",
  KET_THUC: "Đã kết thúc",
  HUY: "Đã hủy",
};

/** Màu chấm trạng thái trong bảng (theo Figma). */
export const TRANG_THAI_LOP_DOT: Record<TrangThaiLop, string> = {
  DANG_HOC: "bg-[#52677d]",
  HOC_THU: "bg-[#168b9a]",
  TAM_DUNG: "bg-[#52677d]",
  KET_THUC: "bg-[#116f7c]",
  HUY: "bg-[#c93b3b]",
};

/** Số liệu tab ở Figma (tổng toàn hệ thống, không chỉ các dòng đang có mock). */
export const LOP_TAB_COUNTS = {
  ALL: 254,
  DANG_HOC: 186,
  SAP_KHAI_GIANG: 12,
  HOC_THU: 8,
  TAM_DUNG: 6,
  KET_THUC: 42,
} as const;

export type LopTab = keyof typeof LOP_TAB_COUNTS;

/** Thứ trong tuần theo chuẩn ISO của BE (`FixedScheduleInputDto.thu`): 1 = Thứ Hai … 7 = Chủ nhật. */
export const THU_LABEL: Record<number, string> = {
  1: "Thứ Hai",
  2: "Thứ Ba",
  3: "Thứ Tư",
  4: "Thứ Năm",
  5: "Thứ Sáu",
  6: "Thứ Bảy",
  7: "Chủ nhật",
};
export const THU_NGAN: Record<number, string> = { 1: "T2", 2: "T3", 3: "T4", 4: "T5", 5: "T6", 6: "T7", 7: "CN" };
export const CAC_THU = [1, 2, 3, 4, 5, 6, 7] as const;

/** BE hỗ trợ [60, 90, 120, 150, 180] phút. */
export const THOI_LUONG_OPTIONS = [60, 90, 120, 150, 180] as const;

/** Mã gia sư hiển thị (GSxxxxx) ứng với id mock trong `DANH_SACH_GIA_SU`. Nguyễn Minh Anh = GS00012 theo Figma. */
const MA_GIA_SU: Record<string, string> = Object.fromEntries(
  DANH_SACH_GIA_SU.map((g, i) => [g.id, `GS${String(12 + i).padStart(5, "0")}`]),
);
export const maGiaSu = (id: string) => MA_GIA_SU[id] ?? id;

/* ================================== Kiểu ================================== */

export interface LichDinhKy {
  thu: number;
  gioBd: string;
  gioKt: string;
}

export interface LopLichSuItem {
  title: string;
  note: string;
}

export interface HocLieuMau {
  ten: string;
  nguoiGui: string;
  ngay: string;
  tong: number;
}

export interface LopRecord {
  doiGiaSu?: { ten: string; ngay: string; soBuoi?: number };
  luaChonGiaSu?: import("@/api/generated/model").TutorSelectionDto;
  ma: string;
  ten: string;
  /** "Toán 8" */
  monLop: string;
  mon: string;
  khoi: string;
  hocVienMa: string;
  hocVienTen: string;
  phuHuynhMa: string;
  phuHuynhTen: string;
  soDienThoai: string;
  giaSuId: string;
  giaSuMa: string;
  giaSuTen: string;
  giaSuChuyenMon: string;
  hinhThuc: "TAI_NHA" | "ONLINE";
  /** Địa điểm hiển thị: "Tại nhà gia đình · Phường 25, Bình Thạnh" hoặc "Trực tuyến". */
  diaDiem: string;
  khuVuc: string;
  lich: LichDinhKy[];
  ngayBatDau: string;
  thoiLuongPhut: number;
  hocPhiBuoi: number;
  thuLaoBuoi: number;
  trangThai: TrangThaiLop;
  mucTieu: string;
  tienDoMucTieu: number;
  quyTacPhieu: string;
  hanThanhToan: string;
  buoiHocThu: string;
  nguonYeuCau?: string;
  nguonHocThu?: string;
  ngayTao: string;
  lichSu: LopLichSuItem[];
  hocLieu?: HocLieuMau;
}

export type TrangThaiBuoi = "DA_HOC" | "SAP_TOI" | "HUY" | "CHO_XAC_NHAN" | "NGHI_CO_PHEP" | "NGHI_KHONG_PHEP";
export const TRANG_THAI_BUOI_LABEL: Record<TrangThaiBuoi, string> = {
  DA_HOC: "Đã học",
  SAP_TOI: "Sắp tới",
  CHO_XAC_NHAN: "Chờ xác nhận",
  NGHI_CO_PHEP: "Nghỉ có phép",
  NGHI_KHONG_PHEP: "Nghỉ không phép",
  HUY: "Đã hủy",
};

export interface BuoiHoc {
  ma: string;
  lopMa: string;
  /** Số thứ tự buổi trong lớp (Buổi 7). */
  so: number;
  ngay: string;
  gioBd: string;
  gioKt: string;
  noiDung: string;
  diemDanh: string;
  baoCao: "DA_GUI" | "CHUA_GUI" | "KHONG";
  trangThai: TrangThaiBuoi;
}

export interface BuoiDeXuat {
  lopMa: string;
  so: number;
  ngay: string;
  gioBd: string;
  gioKt: string;
  diaDiem: string;
}

export interface ChuBuoi {
  giaSuMa: string;
  hocVienMa: string;
}

/** Ngữ cảnh màn S05 (đề xuất đang bị chặn lưu). */
export interface TrungLichCtx {
  lopMa: string;
  lopTen: string;
  giaSuMa: string;
  giaSuTen: string;
  hocVienMa: string;
  hocVienTen: string;
  /** Toàn bộ các buổi định sinh (đã sửa dần). */
  pending: BuoiDeXuat[];
  /** Buổi đang bị chặn. */
  index: number;
  /** Tăng sau mỗi lần kiểm tra để form được dựng lại theo đề xuất mới. */
  luot: number;
  /** true nếu chỉ là dữ liệu minh hoạ (không gắn với lớp thật). */
  minhHoa?: boolean;
}

export type TrangThaiHocThu = "DA_LEN_LICH" | "DA_HOAN_THANH" | "KHONG_PHU_HOP";

export interface KetQuaHocThu {
  /** Khớp enum BE `KetQuaHocThu`. */
  ketQua: "DAT" | "KHONG_DAT";
  mucPhuHop: string;
  nhanXet: string;
  xacNhanPhuHuynh: string;
  luc: string;
}

export interface HocThuRecord {
  ma: string;
  yeuCauMa: string;
  giaSuId: string;
  ngay: string;
  gioBd: string;
  gioKt: string;
  diaDiem: string;
  noiDung: string;
  phi: number;
  trangThai: TrangThaiHocThu;
  phuHuynhChonLuc: string;
  giaSuNhanLuc: string;
  giaDinhXacNhanLuc: string;
  deNghiDoiLich: string;
  lyDoKhongPhuHop: string;
  ketQua?: KetQuaHocThu;
}

export interface LopState {
  lop: LopRecord[];
  buoi: BuoiHoc[];
  hocThu: HocThuRecord[];
  trungLich: TrungLichCtx | null;
}

/* ================================ Ngày & giờ ================================ */

const pad = (n: number) => String(n).padStart(2, "0");

export function phutTuGio(hhmm: string): number {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}
export function gioTuPhut(p: number): string {
  const x = ((p % 1440) + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
}
export const congPhut = (hhmm: string, phut: number) => gioTuPhut(phutTuGio(hhmm) + phut);
export const khungGio = (bd: string, kt: string) => `${bd}–${kt}`;

const isoToUtc = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
};
export function themNgay(iso: string, soNgay: number): string {
  const d = new Date(isoToUtc(iso) + soNgay * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** ISO: 1 = Thứ Hai … 7 = Chủ nhật. */
export function thuCuaNgay(iso: string): number {
  const d = new Date(isoToUtc(iso)).getUTCDay();
  return d === 0 ? 7 : d;
}
export function laNgayHopLe(iso: string): boolean {
  return !Number.isNaN(isoToUtc(iso));
}
/** yyyy-mm-dd → dd/mm/yyyy. */
export function ngayVN(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || "—";
}
/** yyyy-mm-dd → dd/mm. */
export function ngayNgan(iso: string): string {
  const m = iso.match(/^\d{4}-(\d{2})-(\d{2})$/);
  return m ? `${m[2]}/${m[1]}` : iso;
}
/** "Thứ Hai · 02/11/2026". */
export function thuNgayVN(iso: string): string {
  return laNgayHopLe(iso) ? `${THU_LABEL[thuCuaNgay(iso)]} · ${ngayVN(iso)}` : "—";
}
export const formatTien = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

/** "T3, T5 · 18:30–20:00" (gộp các thứ cùng khung giờ). */
export function lichNgan(lich: LichDinhKy[]): string {
  return gomLich(lich, (t) => THU_NGAN[t], ", ");
}
/** "Thứ 3, 5 · 18:30–20:00". */
export function lichDai(lich: LichDinhKy[]): string {
  const groups = new Map<string, number[]>();
  for (const l of lich) groups.set(khungGio(l.gioBd, l.gioKt), [...(groups.get(khungGio(l.gioBd, l.gioKt)) ?? []), l.thu]);
  return Array.from(groups, ([time, days]) => {
    const sorted = [...days].sort((a, b) => a - b);
    const cn = sorted.includes(7);
    const nums = sorted.filter((d) => d !== 7).map((d) => d + 1).join(", ");
    return `${nums ? `Thứ ${nums}` : ""}${nums && cn ? ", " : ""}${cn ? (nums ? "CN" : "Chủ nhật") : ""} · ${time}`;
  }).join("; ");
}
function gomLich(lich: LichDinhKy[], label: (t: number) => string, sep: string): string {
  const groups = new Map<string, number[]>();
  for (const l of lich) groups.set(khungGio(l.gioBd, l.gioKt), [...(groups.get(khungGio(l.gioBd, l.gioKt)) ?? []), l.thu]);
  return Array.from(groups, ([time, days]) => `${[...days].sort((a, b) => a - b).map(label).join(sep)} · ${time}`).join("; ");
}

/* ============================== Sinh buổi & trùng lịch ============================== */

export const SO_NGAY_SINH_BUOI = 28;

export function maBuoi(lopMa: string, so: number): string {
  return `B${lopMa.slice(2)}-${String(so).padStart(3, "0")}`;
}

/** Sinh các buổi theo lịch định kỳ trong khoảng [tuNgay, tuNgay + soNgay). Số buổi đánh tiếp từ `soBatDau`. */
export function sinhBuoiTheoLich(
  lopMa: string,
  lich: LichDinhKy[],
  diaDiem: string,
  tuNgay: string,
  soBatDau: number,
  soNgay: number = SO_NGAY_SINH_BUOI,
): BuoiDeXuat[] {
  const out: BuoiDeXuat[] = [];
  let so = soBatDau;
  for (let i = 0; i < soNgay; i++) {
    const ngay = themNgay(tuNgay, i);
    const thu = thuCuaNgay(ngay);
    for (const l of lich.filter((x) => x.thu === thu).sort((a, b) => phutTuGio(a.gioBd) - phutTuGio(b.gioBd))) {
      out.push({ lopMa, so: so++, ngay, gioBd: l.gioBd, gioKt: l.gioKt, diaDiem });
    }
  }
  return out;
}

export interface XungDot {
  buoi: BuoiHoc;
  lopMa: string;
  vi: "GIA_SU" | "HOC_VIEN";
  /** Phần giao nhau, tính bằng phút từ 00:00. */
  tuPhut: number;
  denPhut: number;
  phutTrung: number;
}

/** Tìm buổi đã có làm chồng giờ với đề xuất (cùng gia sư HOẶC cùng học viên, cùng ngày). */
export function timXungDot(de: BuoiDeXuat, chu: ChuBuoi, buoi: BuoiHoc[], lops: LopRecord[]): XungDot | null {
  const bd = phutTuGio(de.gioBd);
  const kt = phutTuGio(de.gioKt);
  if (Number.isNaN(bd) || Number.isNaN(kt)) return null;
  for (const b of buoi) {
    if (b.trangThai === "HUY" || b.ngay !== de.ngay) continue;
    if (b.lopMa === de.lopMa && b.so === de.so) continue;
    const lop = lops.find((l) => l.ma === b.lopMa);
    if (!lop) continue;
    const vi = lop.giaSuMa === chu.giaSuMa ? "GIA_SU" : lop.hocVienMa === chu.hocVienMa ? "HOC_VIEN" : null;
    if (!vi) continue;
    const tu = Math.max(bd, phutTuGio(b.gioBd));
    const den = Math.min(kt, phutTuGio(b.gioKt));
    if (den > tu) return { buoi: b, lopMa: b.lopMa, vi, tuPhut: tu, denPhut: den, phutTrung: den - tu };
  }
  return null;
}

/** Gợi ý khung giờ trống gần nhất, giữ nguyên thời lượng của đề xuất. */
export function goiYTrong(de: BuoiDeXuat, xd: XungDot): { gioBd: string; gioKt: string } {
  const dur = phutTuGio(de.gioKt) - phutTuGio(de.gioBd);
  const s = phutTuGio(xd.buoi.gioBd);
  const e = phutTuGio(xd.buoi.gioKt);
  return phutTuGio(de.gioBd) >= s
    ? { gioBd: gioTuPhut(e), gioKt: gioTuPhut(e + dur) }
    : { gioBd: gioTuPhut(s - dur), gioKt: gioTuPhut(s) };
}

const TRUC_TUYEN = "Trực tuyến";

/** Cảnh báo di chuyển: khác địa điểm, cách nhau dưới 30 phút. Chỉ cảnh báo, KHÔNG chặn lưu. */
export function canhBaoDiChuyen(de: BuoiDeXuat, chu: ChuBuoi, buoi: BuoiHoc[], lops: LopRecord[]): string[] {
  const bd = phutTuGio(de.gioBd);
  const kt = phutTuGio(de.gioKt);
  const out: string[] = [];
  for (const b of buoi) {
    if (b.trangThai === "HUY" || b.ngay !== de.ngay || b.lopMa === de.lopMa) continue;
    const lop = lops.find((l) => l.ma === b.lopMa);
    if (!lop || lop.giaSuMa !== chu.giaSuMa) continue;
    if (lop.diaDiem === TRUC_TUYEN || de.diaDiem === TRUC_TUYEN || lop.diaDiem === de.diaDiem) continue;
    const truoc = bd - phutTuGio(b.gioKt);
    const sau = phutTuGio(b.gioBd) - kt;
    const gap = truoc >= 0 ? truoc : sau >= 0 ? sau : null;
    if (gap !== null && gap < 30) {
      out.push(`${ngayVN(de.ngay)}: cách ${b.lopMa} (${khungGio(b.gioBd, b.gioKt)}) chỉ ${gap} phút và khác địa điểm.`);
    }
  }
  return out;
}

/**
 * Các buổi để đối chiếu cho buổi `index` của lô: buổi đã lưu + MỌI buổi khác trong cùng lô `pending`
 * (chưa lưu). Nhờ vậy hai buổi trong lô tự chồng giờ nhau (vd. người dùng sửa ngày/giờ ở S05 trùng buổi kế bên) cũng bị chặn.
 */
export function buoiDoiChieu(pending: BuoiDeXuat[], index: number, daLuu: BuoiHoc[]): BuoiHoc[] {
  return [...daLuu, ...pending.filter((_, i) => i !== index).map((p) => buoiTuDeXuat(p))];
}

/** Tìm buổi đầu tiên trong `pending` bị trùng — với buổi đã lưu hoặc với buổi khác cùng lô. */
export function timBuoiTrungDauTien(pending: BuoiDeXuat[], chu: ChuBuoi, buoi: BuoiHoc[], lops: LopRecord[]): number {
  return pending.findIndex((p, i) => timXungDot(p, chu, buoiDoiChieu(pending, i, buoi), lops) !== null);
}

/* ================================ Dữ liệu mẫu ================================ */

const DIA_DIEM_BT = "Tại nhà gia đình · Phường 25, Bình Thạnh, TP.HCM";

interface LopSeedInput extends Omit<Partial<LopRecord>, "lich"> {
  ma: string;
  hocVienTen: string;
  monLop: string;
  giaSuTen: string;
  giaSuMa: string;
  lich: LichDinhKy[];
  hocPhiBuoi: number;
  trangThai: TrangThaiLop;
}

function lopSeed(i: LopSeedInput): LopRecord {
  const [mon, ...rest] = i.monLop.split(" ");
  const khoiParts = rest.length ? rest[rest.length - 1] : "";
  const monName = rest.length > 1 ? i.monLop.slice(0, i.monLop.length - khoiParts.length - 1) : mon;
  return {
    ten: `${i.monLop} · ${i.hocVienTen}`,
    mon: monName,
    khoi: khoiParts,
    hocVienMa: `HV${i.ma.slice(2)}`,
    phuHuynhMa: "",
    phuHuynhTen: "",
    soDienThoai: "",
    giaSuId: "",
    giaSuChuyenMon: "",
    hinhThuc: "TAI_NHA",
    diaDiem: DIA_DIEM_BT,
    khuVuc: "Bình Thạnh",
    ngayBatDau: "2026-10-05",
    thoiLuongPhut: 90,
    thuLaoBuoi: Math.round(i.hocPhiBuoi * 0.8),
    mucTieu: "Củng cố kiến thức nền và cải thiện điểm số.",
    tienDoMucTieu: 60,
    quyTacPhieu: "Chỉ tính buổi đã xác nhận.",
    hanThanhToan: "2026-12-10",
    buoiHocThu: "Tính riêng · Không cộng trùng",
    ngayTao: "2026-10-01",
    lichSu: [],
    ...i,
  };
}

const GS_MINH_ANH = DANH_SACH_GIA_SU[0];

const LOP_MAU: LopRecord[] = [
  lopSeed({
    ma: "LP00824",
    ten: "Toán 8 · Lê Hoàng Nam",
    monLop: "Toán 8",
    hocVienTen: "Lê Hoàng Nam",
    hocVienMa: "HV00042",
    phuHuynhMa: "PH00042",
    phuHuynhTen: "Trần Thu Hà",
    soDienThoai: "090 123 4567",
    giaSuId: GS_MINH_ANH.id,
    giaSuMa: maGiaSu(GS_MINH_ANH.id),
    giaSuTen: GS_MINH_ANH.ten,
    giaSuChuyenMon: "Gia sư Toán · Đã xác minh",
    lich: [
      { thu: 2, gioBd: "18:30", gioKt: "20:00" },
      { thu: 4, gioBd: "18:30", gioKt: "20:00" },
    ],
    ngayBatDau: "2026-11-03",
    hocPhiBuoi: 250000,
    thuLaoBuoi: 200000,
    trangThai: "DANG_HOC",
    mucTieu: "Củng cố nền tảng đại số, giải chính xác phương trình và đạt từ 8 điểm trong bài kiểm tra cuối kỳ.",
    tienDoMucTieu: 75,
    quyTacPhieu: "Nháp 01/12/2026 · Phát hành 03/12/2026\nChỉ tính buổi đã xác nhận.",
    nguonYeuCau: "YC01024",
    nguonHocThu: "BH000024",
    ngayTao: "2026-10-30",
    lichSu: [
      { title: "Mở lớp chính thức", note: "LP00824 · Lịch Thứ 3, 5 · 30/10/2026" },
      { title: "Học thử đạt yêu cầu", note: "Gia đình đồng ý học tiếp · 29/10/2026" },
      { title: "Phụ huynh chọn Minh Anh", note: "Từ danh sách 3 gia sư · 27/10/2026" },
      { title: "Tiếp nhận YC01024", note: "Toán 8 · Bình Thạnh · 26/10/2026" },
    ],
    hocLieu: { ten: "Bài tập phân tích đa thức.pdf · 420 KB", nguoiGui: "Nguyễn Minh Anh", ngay: "24/11", tong: 6 },
  }),
  lopSeed({
    ma: "LP00816", monLop: "Tiếng Anh 8", hocVienTen: "Lê Hoàng Nam", hocVienMa: "HV00042", phuHuynhMa: "PH00042", phuHuynhTen: "Trần Thu Hà",
    giaSuTen: "Phạm Khánh Linh", giaSuMa: "GS00015", giaSuId: "GS-004", lich: [{ thu: 1, gioBd: "18:00", gioKt: "19:30" }, { thu: 5, gioBd: "18:00", gioKt: "19:30" }],
    hocPhiBuoi: 240000, trangThai: "DANG_HOC", ngayBatDau: "2026-10-05",
  }),
  lopSeed({
    ma: "LP00815", monLop: "Toán 6", hocVienTen: "Nguyễn Bảo An", phuHuynhMa: "PH00043", phuHuynhTen: "Nguyễn Ngọc Mai",
    giaSuTen: "Lê Thảo Vy", giaSuMa: "GS00014", giaSuId: "GS-003", lich: [{ thu: 1, gioBd: "17:00", gioKt: "18:30" }, { thu: 3, gioBd: "17:00", gioKt: "18:30" }],
    hocPhiBuoi: 230000, trangThai: "DANG_HOC", khuVuc: "Phú Nhuận", diaDiem: "Tại nhà gia đình · Phường 9, Phú Nhuận, TP.HCM",
  }),
  lopSeed({
    ma: "LP00814", monLop: "Vật lý 10", hocVienTen: "Võ Minh Khang", phuHuynhMa: "PH00044", phuHuynhTen: "Võ Thanh Tùng",
    giaSuTen: "Đỗ Thành Long", giaSuMa: "GS00031", lich: [{ thu: 3, gioBd: "19:30", gioKt: "21:00" }, { thu: 6, gioBd: "19:30", gioKt: "21:00" }],
    hocPhiBuoi: 300000, trangThai: "DANG_HOC", khuVuc: "Tân Bình", diaDiem: "Tại nhà gia đình · Phường 4, Tân Bình, TP.HCM",
  }),
  lopSeed({
    ma: "LP00813", monLop: "Ngữ văn 9", hocVienTen: "Phạm Minh Thư", phuHuynhMa: "PH00046", phuHuynhTen: "Phạm Hoài An",
    giaSuTen: "Nguyễn Hải Yến", giaSuMa: "GS00032", lich: [{ thu: 2, gioBd: "17:30", gioKt: "19:00" }, { thu: 5, gioBd: "17:30", gioKt: "19:00" }],
    hocPhiBuoi: 250000, trangThai: "TAM_DUNG",
  }),
  lopSeed({
    ma: "LP00812", monLop: "Tiếng Anh 7", hocVienTen: "Bùi Khánh Vy", phuHuynhMa: "PH00048", phuHuynhTen: "Bùi Ngọc Trâm",
    giaSuTen: "Phạm Khánh Linh", giaSuMa: "GS00015", giaSuId: "GS-004", lich: [{ thu: 2, gioBd: "16:00", gioKt: "17:30" }, { thu: 4, gioBd: "16:00", gioKt: "17:30" }],
    hocPhiBuoi: 240000, trangThai: "DANG_HOC", khuVuc: "Gò Vấp", diaDiem: "Tại nhà gia đình · Phường 5, Gò Vấp, TP.HCM",
  }),
  lopSeed({
    ma: "LP00811", monLop: "Toán 9", hocVienTen: "Trịnh Minh Quân", phuHuynhMa: "PH00049", phuHuynhTen: "Trịnh Bảo Châu",
    giaSuTen: "Trần Quốc Bảo", giaSuMa: "GS00013", giaSuId: "GS-002", lich: [{ thu: 1, gioBd: "19:00", gioKt: "20:30" }, { thu: 5, gioBd: "19:00", gioKt: "20:30" }],
    hocPhiBuoi: 280000, trangThai: "DANG_HOC",
  }),
  lopSeed({
    ma: "LP00810", monLop: "Hóa học 11", hocVienTen: "Lê Tuấn Kiệt", phuHuynhMa: "PH00047", phuHuynhTen: "Lê Hồng Phúc",
    giaSuTen: "Trần Gia Huy", giaSuMa: "GS00033", lich: [{ thu: 3, gioBd: "17:00", gioKt: "18:30" }, { thu: 6, gioBd: "17:00", gioKt: "18:30" }],
    hocPhiBuoi: 320000, trangThai: "KET_THUC", khuVuc: "Phú Nhuận", diaDiem: "Tại nhà gia đình · Phường 2, Phú Nhuận, TP.HCM",
  }),
  // Lớp học bù dùng để minh hoạ màn S05 (trùng lịch với Nguyễn Minh Anh / GS00012).
  lopSeed({
    ma: "LP00031", monLop: "Toán 7", hocVienTen: "Trương Gia Hân", phuHuynhMa: "PH00031", phuHuynhTen: "Trương Văn Hải",
    giaSuId: GS_MINH_ANH.id, giaSuMa: maGiaSu(GS_MINH_ANH.id), giaSuTen: GS_MINH_ANH.ten, lich: [{ thu: 2, gioBd: "18:00", gioKt: "19:30" }],
    hocPhiBuoi: 250000, trangThai: "DANG_HOC", ngayBatDau: "2026-10-06",
  }),
];

/** Nội dung 8 buổi đầu của LP00824 (theo Figma). */
const NOI_DUNG_LP00824 = [
  "Đánh giá nền tảng đại số",
  "Hằng đẳng thức đáng nhớ",
  "Bình phương của một tổng",
  "Hiệu hai bình phương",
  "Ôn hằng đẳng thức",
  "Đặt nhân tử chung",
  "Nhóm hạng tử",
  "Phân tích đa thức thành nhân tử",
];

export function buoiTuDeXuat(d: BuoiDeXuat, over: Partial<BuoiHoc> = {}): BuoiHoc {
  return {
    ma: maBuoi(d.lopMa, d.so),
    lopMa: d.lopMa,
    so: d.so,
    ngay: d.ngay,
    gioBd: d.gioBd,
    gioKt: d.gioKt,
    noiDung: "Chưa cập nhật",
    diemDanh: "—",
    baoCao: "KHONG",
    trangThai: "SAP_TOI",
    ...over,
  };
}

function seedBuoi(): BuoiHoc[] {
  const out: BuoiHoc[] = [];
  // LP00824: 03/11 → 26/11 (8 buổi, 7 buổi đã học).
  const lp824 = LOP_MAU[0];
  sinhBuoiTheoLich(lp824.ma, lp824.lich, lp824.diaDiem, "2026-11-03", 1, 24).forEach((d, i) => {
    const daHoc = d.ngay <= "2026-11-24";
    out.push(
      buoiTuDeXuat(d, {
        noiDung: NOI_DUNG_LP00824[i] ?? "Chưa cập nhật",
        trangThai: daHoc ? "DA_HOC" : "SAP_TOI",
        diemDanh: daHoc ? "Có mặt · Đã xác nhận" : "—",
        baoCao: daHoc ? "DA_GUI" : "KHONG",
      }),
    );
  });
  // Các lớp còn lại: buổi đã học từ ngày bắt đầu đến 30/11 (lớp kết thúc: đến 31/10).
  for (const lop of LOP_MAU.slice(1)) {
    if (lop.ma === "LP00031" || lop.trangThai === "TAM_DUNG") continue;
    const den = lop.trangThai === "KET_THUC" ? "2026-10-31" : "2026-11-30";
    const soNgay = Math.round((Date.UTC(Number(den.slice(0, 4)), Number(den.slice(5, 7)) - 1, Number(den.slice(8))) - Date.UTC(Number(lop.ngayBatDau.slice(0, 4)), Number(lop.ngayBatDau.slice(5, 7)) - 1, Number(lop.ngayBatDau.slice(8)))) / 86400000) + 1;
    sinhBuoiTheoLich(lop.ma, lop.lich, lop.diaDiem, lop.ngayBatDau, 1, soNgay).forEach((d) =>
      out.push(buoiTuDeXuat(d, { trangThai: "DA_HOC", noiDung: "Ôn tập theo chuyên đề", diemDanh: "Có mặt · Đã xác nhận", baoCao: "DA_GUI" })),
    );
  }
  // LP00815: hai buổi sắp tới để kiểm tra lịch khi đổi gia sư.
  const lopDoi = LOP_MAU.find(l => l.ma === "LP00815")!;
  const soTiep = out.filter(b => b.lopMa === lopDoi.ma).length + 1;
  for (const d of sinhBuoiTheoLich(lopDoi.ma, lopDoi.lich, lopDoi.diaDiem, "2026-12-01", soTiep, 7)) {
    out.push(buoiTuDeXuat(d));
  }
  // LP00031: hai buổi học bù của GS00012.
  out.push(
    buoiTuDeXuat({ lopMa: "LP00031", so: 1, ngay: "2026-11-02", gioBd: "18:00", gioKt: "19:30", diaDiem: DIA_DIEM_BT }, { trangThai: "DA_HOC", noiDung: "Học bù", diemDanh: "Có mặt · Đã xác nhận", baoCao: "DA_GUI" }),
    buoiTuDeXuat({ lopMa: "LP00031", so: 2, ngay: "2026-12-08", gioBd: "18:00", gioKt: "19:30", diaDiem: DIA_DIEM_BT }, { noiDung: "Học bù" }),
  );
  return out;
}

const HOC_THU_MAU: HocThuRecord[] = [
  {
    ma: "BH000024",
    yeuCauMa: "YC01024",
    giaSuId: GS_MINH_ANH.id,
    ngay: "2026-10-29",
    gioBd: "18:30",
    gioKt: "20:00",
    diaDiem: DIA_DIEM_BT,
    noiDung: "Đánh giá nền tảng đại số, luyện hằng đẳng thức",
    phi: 250000,
    trangThai: "DA_HOAN_THANH",
    phuHuynhChonLuc: "27/10/2026 · 15:40",
    giaSuNhanLuc: "27/10/2026 · 16:10",
    giaDinhXacNhanLuc: "28/10/2026 · 09:00",
    deNghiDoiLich: "",
    lyDoKhongPhuHop: "",
    ketQua: {
      ketQua: "DAT",
      mucPhuHop: "Tốt · Nam hợp tác và hiểu cách giải",
      nhanXet: "Nam cần củng cố phép biến đổi và hằng đẳng thức. Đề xuất 2 buổi/tuần, ôn kiến thức nền trong 4 tuần đầu.",
      xacNhanPhuHuynh: "Đồng ý mở lớp từ 03/11, giữ lịch Thứ 3 và Thứ 5.",
      luc: "29/10/2026 · 20:10",
    },
  },
];

export function seedLopState(): LopState {
  return { lop: LOP_MAU, buoi: seedBuoi(), hocThu: HOC_THU_MAU, trungLich: null };
}

/** Dữ liệu minh hoạ đúng Figma S05: GS00012 đã có LP00031 18:00–19:30, đề xuất LP00047 19:00–20:30 (Thứ Hai 02/11/2026). */
export const TRUNG_LICH_MINH_HOA: TrungLichCtx = {
  lopMa: "LP00047",
  lopTen: "LP00047",
  giaSuMa: maGiaSu(GS_MINH_ANH.id),
  giaSuTen: GS_MINH_ANH.ten,
  hocVienMa: "HV00047",
  hocVienTen: "Học viên LP00047",
  pending: [{ lopMa: "LP00047", so: 1, ngay: "2026-11-02", gioBd: "19:00", gioKt: "20:30", diaDiem: DIA_DIEM_BT }],
  index: 0,
  luot: 1,
  minhHoa: true,
};

/** Mã buổi học thử BH00xxxx suy ra từ mã yêu cầu (YC01024 → BH000024). */
export function maHocThu(yeuCauMa: string): string {
  const n = Number(yeuCauMa.slice(2)) || 0;
  return `BH${String(n > 1000 ? n - 1000 : n).padStart(6, "0")}`;
}

/** Lớp đang ở trạng thái DANG_HOC nhưng ngày bắt đầu nằm sau hôm nay (OQ-4A). */
export function laLopSapKhaiGiang(
  lop: Pick<LopRecord, "trangThai" | "ngayBatDau">,
  homNay: string,
): boolean {
  if (lop.trangThai !== "DANG_HOC") return false;
  if (!homNay || !lop.ngayBatDau) return false;
  return lop.ngayBatDau > homNay;
}

/** Tab "Đã kết thúc / hủy" gộp KET_THUC và HUY; hỗ trợ 6 tab OQ-4A khi truyền đủ bản ghi lớp + homNay. */
export function khopTab(trangThai: TrangThaiLop, tab: LopTab): boolean {
  if (tab === "ALL") return true;
  if (tab === "KET_THUC") return trangThai === "KET_THUC" || trangThai === "HUY";
  if (tab === "SAP_KHAI_GIANG") return false;
  return trangThai === tab;
}

/** Kiểm tra 1 lớp có khớp tab trạng thái trong 6 tab vòng đời (OQ-4A) hay không. */
export function khopLopTab(
  lop: Pick<LopRecord, "trangThai" | "ngayBatDau">,
  tab: LopTab,
  homNay: string,
): boolean {
  if (tab === "ALL") return true;
  if (tab === "SAP_KHAI_GIANG") return laLopSapKhaiGiang(lop, homNay);
  if (tab === "DANG_HOC") {
    return lop.trangThai === "DANG_HOC" && !laLopSapKhaiGiang(lop, homNay);
  }
  if (tab === "KET_THUC") {
    return lop.trangThai === "KET_THUC" || lop.trangThai === "HUY";
  }
  return lop.trangThai === tab;
}

/** Số liệu tab: số hệ thống theo Figma, cộng/trừ phần chênh do dữ liệu mock đã thêm hoặc đổi trạng thái. */
export function demLopTheoTab(
  list: LopRecord[],
  key: LopTab,
  homNay = "",
  seed: LopRecord[] = LOP_MAU,
): number {
  const cnt = (l: LopRecord[]) =>
    key === "ALL" ? l.length : l.filter((r) => khopLopTab(r, key, homNay)).length;
  return Math.max(0, LOP_TAB_COUNTS[key] - cnt(seed) + cnt(list));
}
