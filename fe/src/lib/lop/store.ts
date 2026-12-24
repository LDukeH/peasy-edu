/**
 * Tầng dữ liệu MOCK cho nhóm màn "Mở lớp · Danh sách lớp · Lịch học · Trùng lịch (S05)".
 *
 * Cùng quy ước với `src/lib/yeu-cau/store.ts`: màn hình chỉ đọc qua hook `use*` và ghi qua các hàm
 * hành động bên dưới; mỗi hàm ghi có comment `→ BE:` nêu việc BE cần làm. Dữ liệu lưu localStorage
 * (khoá `peasyedu.mock.lop.v1`); xoá khoá hoặc gọi `resetLopData()` để về dữ liệu mẫu.
 *
 * Liên kết với store yêu cầu: lên lịch học thử chuyển yêu cầu sang DANG_HOC_THU, tạo lớp chuyển sang
 * THANH_CONG và cập nhật hồ sơ phụ huynh (số lớp, danh sách lớp).
 */
import { useSyncExternalStore } from "react";
import { DANH_SACH_GIA_SU } from "@/lib/yeu-cau/tutors";
import {
  capNhatHoSo,
  chuyenTrangThai,
  fmtDate,
  fmtDateTime,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";
import {
  SO_NGAY_SINH_BUOI,
  congPhut,
  lichDai,
  maBuoi,
  maGiaSu,
  maHocThu,
  ngayVN,
  seedLopState,
  sinhBuoiTheoLich,
  themNgay,
  timBuoiTrungDauTien,
  canhBaoDiChuyen,
  type BuoiDeXuat,
  type BuoiHoc,
  type ChuBuoi,
  type HocThuRecord,
  type KetQuaHocThu,
  type LichDinhKy,
  type LopRecord,
  type LopState,
  type TrungLichCtx,
} from "./data";

/* ================================ Store lõi ================================ */

const KEY = "peasyedu.mock.lop.v1";
const SEED: LopState = seedLopState();
let state: LopState = SEED;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { v?: number; state?: LopState };
      if (parsed?.v === 1 && parsed.state?.lop && parsed.state?.buoi && parsed.state?.hocThu) state = parsed.state;
    }
  } catch {
    /* localStorage không dùng được: dùng dữ liệu mẫu trong bộ nhớ */
  }
}

function commit(next: LopState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 1, state }));
  } catch {
    /* bỏ qua */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  ensureLoaded();
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const getSnapshot = () => {
  ensureLoaded();
  return state;
};
const getServerSnapshot = () => SEED;

/** Đặt lại về dữ liệu mẫu (dùng khi demo). */
export function resetLopData() {
  commit(seedLopState());
}

/* ================================== Hook đọc ================================== */

export function useLopState(): LopState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
export const useLopList = () => useLopState().lop;
export const useLop = (ma: string) => useLopState().lop.find((l) => l.ma === ma);
export const useLopTheoYeuCau = (yeuCauMa: string) => useLopState().lop.find((l) => l.nguonYeuCau === yeuCauMa);
export const useHocThu = (yeuCauMa: string) => useLopState().hocThu.find((h) => h.yeuCauMa === yeuCauMa);
export const useTrungLich = () => useLopState().trungLich;
export const useNextLopMa = () => nextLopMa(useLopState().lop);

export function nextLopMa(lops: LopRecord[]): string {
  const max = lops.reduce((m, l) => Math.max(m, Number(l.ma.slice(2)) || 0), 0);
  return `LP${String(max + 1).padStart(5, "0")}`;
}

const chuCua = (l: LopRecord): ChuBuoi => ({ giaSuMa: l.giaSuMa, hocVienMa: l.hocVienMa });

/* ================================ Học thử ================================ */

export interface HocThuInput {
  giaSuId: string;
  ngay: string;
  gioBd: string;
  gioKt: string;
  diaDiem: string;
  noiDung: string;
  phi: number;
}

function patchHocThu(yeuCauMa: string, fn: (h: HocThuRecord) => HocThuRecord) {
  commit({ ...state, hocThu: state.hocThu.map((h) => (h.yeuCauMa === yeuCauMa ? fn(h) : h)) });
}

/**
 * Lên lịch / điều chỉnh buổi học thử. Đổi ngày-giờ-địa điểm sẽ xoá xác nhận của gia đình để họ xác nhận lại.
 * → BE: `POST /classes { loaiTao: "HOC_THU", yeuCauId, giaSuId, buoiHocThu: { ngay, gioBatDau, ... } }` (W3-C2).
 *   Yêu cầu phải đã ở DANG_HOC_THU (gia sư đã NHAN lời mời, W3-C1); BE tạo lớp ở HOC_THU + 1 buổi HOC_THU,
 *   kiểm tra trùng lịch S05 (409) và trả `canhBao` đệm di chuyển < 30 phút. Yêu cầu giữ nguyên DANG_HOC_THU.
 */
export function luuLichHocThu(yc: YeuCauRecord, input: HocThuInput, _by: string): HocThuRecord {
  void _by; // Tương thích với chữ ký của luồng học thử mẫu.
  const stamp = fmtDateTime(new Date());
  const cu = state.hocThu.find((h) => h.yeuCauMa === yc.ma);
  const doiLich = !!cu && (cu.ngay !== input.ngay || cu.gioBd !== input.gioBd || cu.gioKt !== input.gioKt || cu.diaDiem !== input.diaDiem);
  const rec: HocThuRecord = {
    ma: cu?.ma ?? maHocThu(yc.ma),
    yeuCauMa: yc.ma,
    trangThai: "DA_LEN_LICH",
    phuHuynhChonLuc: cu?.phuHuynhChonLuc || stamp,
    giaSuNhanLuc: cu && !doiLich && cu.giaSuId === input.giaSuId ? cu.giaSuNhanLuc : "",
    giaDinhXacNhanLuc: cu && !doiLich ? cu.giaDinhXacNhanLuc : "",
    deNghiDoiLich: doiLich ? "" : (cu?.deNghiDoiLich ?? ""),
    lyDoKhongPhuHop: "",
    ketQua: cu?.ketQua,
    ...input,
  };
  commit({ ...state, hocThu: cu ? state.hocThu.map((h) => (h.yeuCauMa === yc.ma ? rec : h)) : [rec, ...state.hocThu] });
  // Không đổi trạng thái yêu cầu ở đây: DANG_HOC_THU chỉ đến sau khi gia sư NHAN lời mời (A03, W3-FE1).
  return rec;
}

/** → BE: gia sư phản hồi lời mời (`POST /proposals/:id/tutor-response`, W3-C1); khi NHAN, yêu cầu mới chuyển sang DANG_HOC_THU. */
export function ghiNhanGiaSuNhanLich(yeuCauMa: string) {
  patchHocThu(yeuCauMa, (h) => ({ ...h, giaSuNhanLuc: fmtDateTime(new Date()) }));
}

/** → BE: phụ huynh xác nhận lịch học thử (cổng gia đình). */
export function giaDinhXacNhanHocThu(yeuCauMa: string) {
  patchHocThu(yeuCauMa, (h) => ({ ...h, giaDinhXacNhanLuc: fmtDateTime(new Date()), deNghiDoiLich: "" }));
}

/** → BE: phụ huynh đề nghị đổi lịch; điều phối nhận thông báo và điều chỉnh lịch. */
export function giaDinhDeNghiDoiLich(yeuCauMa: string, lyDo: string) {
  patchHocThu(yeuCauMa, (h) => ({ ...h, giaDinhXacNhanLuc: "", deNghiDoiLich: lyDo.trim() }));
}

/** → BE: `POST /classes/:id/trial-result { ketQua: "DAT" | "KHONG_DAT", lyDo?, ngayBatDauChinhThuc? }` — lớp phải đang HOC_THU (409 nếu đã ghi nhận). */
export function ghiNhanKetQuaHocThu(yeuCauMa: string, ketQua: Omit<KetQuaHocThu, "luc">) {
  const luc = fmtDateTime(new Date());
  patchHocThu(yeuCauMa, (h) => ({ ...h, trangThai: "DA_HOAN_THANH", ketQua: { ...ketQua, luc } }));
}

/**
 * Ghi nhận học thử không phù hợp → quay lại bước đề xuất gia sư (giữ nguyên lịch sử yêu cầu).
 * → BE: `POST /classes/:id/trial-result { ketQua: "KHONG_DAT", lyDo }` (lyDo 1–500 ký tự): lớp → HUY, yêu cầu → DANG_TIM_GS.
 */
export function ghiNhanHocThuKhongPhuHop(yeuCauMa: string, lyDo: string, by: string) {
  const ly = lyDo.trim();
  patchHocThu(yeuCauMa, (h) => ({ ...h, trangThai: "KHONG_PHU_HOP", lyDoKhongPhuHop: ly, giaDinhXacNhanLuc: "" }));
  chuyenTrangThai(yeuCauMa, "DANG_TIM_GS", "Học thử chưa phù hợp", `${by}: ${ly || "không ghi lý do"}`);
}

/* ================================ Tạo lớp chính thức ================================ */

export interface TaoLopInput {
  ten: string;
  mucTieu: string;
  giaSuId: string;
  ngayBatDau: string;
  thoiLuongPhut: number;
  thu: number[];
  gioBd: string;
  hinhThuc: "TAI_NHA" | "ONLINE";
  diaDiem: string;
  hocPhiBuoi: number;
  thuLaoBuoi: number;
  quyTacPhieu: string;
  hanThanhToan: string;
  buoiHocThu: string;
}

export type TaoLopResult =
  | { ok: true; lop: LopRecord }
  | { ok: false; error: "DA_CO_LOP"; lop: LopRecord }
  | { ok: false; error: "CHUA_DAT_HOC_THU" };

/**
 * Tạo lớp chính thức từ yêu cầu + kết quả học thử đạt. Mỗi yêu cầu chỉ tạo được một lớp.
 * → BE: `POST /classes { loaiTao: "CHINH_THUC", yeuCauId, giaSuId, lichDinhKy (thu 1–7), thoiLuongPhut, hocPhiMoiBuoi, thuLaoMoiBuoi, ... }`.
 *   BE cấp mã LPxxxxx, mở thẳng lớp ở DANG_HOC và đổi yêu cầu sang THANH_CONG; yêu cầu phải ở DANG_HOC_THU và chưa có lớp đang mở (409).
 *   Lưu ý: `trial-result` với DAT cũng đã chuyển lớp học thử → DANG_HOC + yêu cầu → THANH_CONG; cần chốt với BE khi nối API xem bước "Tạo lớp chính thức" có còn cần không.
 */
export function taoLopChinhThuc(yc: YeuCauRecord, input: TaoLopInput, by: string): TaoLopResult {
  const co = state.lop.find((l) => l.nguonYeuCau === yc.ma);
  if (co) return { ok: false, error: "DA_CO_LOP", lop: co };
  const ht = state.hocThu.find((h) => h.yeuCauMa === yc.ma);
  if (!ht || ht.ketQua?.ketQua !== "DAT") return { ok: false, error: "CHUA_DAT_HOC_THU" };

  const now = new Date();
  const gs = DANH_SACH_GIA_SU.find((g) => g.id === input.giaSuId);
  const ma = nextLopMa(state.lop);
  const lich: LichDinhKy[] = [...input.thu]
    .sort((a, b) => a - b)
    .map((thu) => ({ thu, gioBd: input.gioBd, gioKt: congPhut(input.gioBd, input.thoiLuongPhut) }));
  const taiNha = input.hinhThuc === "TAI_NHA";
  const lop: LopRecord = {
    ma,
    ten: input.ten.trim(),
    monLop: `${yc.mon} ${yc.lop}`,
    mon: yc.mon,
    khoi: String(yc.lop),
    hocVienMa: yc.hocVienMa ?? `HV${yc.phuHuynhMa.slice(2)}`,
    hocVienTen: yc.hocVien,
    phuHuynhMa: yc.phuHuynhMa,
    phuHuynhTen: yc.phuHuynh,
    soDienThoai: yc.soDienThoai,
    giaSuId: input.giaSuId,
    giaSuMa: maGiaSu(input.giaSuId),
    giaSuTen: gs?.ten ?? "Gia sư",
    giaSuChuyenMon: gs ? `Gia sư ${gs.mon[0]} · Đã xác minh` : "Gia sư · Đã xác minh",
    hinhThuc: input.hinhThuc,
    diaDiem: input.diaDiem.trim() || (taiNha ? yc.diaChi : "Trực tuyến"),
    khuVuc: yc.khuVuc,
    lich,
    ngayBatDau: input.ngayBatDau,
    thoiLuongPhut: input.thoiLuongPhut,
    hocPhiBuoi: input.hocPhiBuoi,
    thuLaoBuoi: input.thuLaoBuoi,
    trangThai: "DANG_HOC",
    mucTieu: input.mucTieu.trim(),
    tienDoMucTieu: 0,
    quyTacPhieu: input.quyTacPhieu,
    hanThanhToan: input.hanThanhToan,
    buoiHocThu: input.buoiHocThu,
    nguonYeuCau: yc.ma,
    nguonHocThu: ht.ma,
    ngayTao: fmtDate(now).split("/").reverse().join("-"),
    lichSu: [
      { title: "Mở lớp chính thức", note: `${ma} · Lịch ${lichDai(lich).split(" · ")[0]} · ${fmtDate(now)}` },
      { title: "Học thử đạt yêu cầu", note: `${ht.ketQua.xacNhanPhuHuynh ? "Gia đình đồng ý học tiếp" : "Học thử đạt"} · ${ngayVN(ht.ngay)}` },
      { title: `Phụ huynh chọn ${gs?.ten ?? "gia sư"}`, note: `${ht.phuHuynhChonLuc.split(" · ")[0]}` },
      { title: `Tiếp nhận ${yc.ma}`, note: `${yc.mon} ${yc.lop} · ${yc.khuVuc} · ${yc.ngayTiepNhan}` },
    ],
  };
  commit({ ...state, lop: [lop, ...state.lop] });
  chuyenTrangThai(yc.ma, "THANH_CONG", "Mở lớp chính thức", `${by} tạo lớp ${ma} từ ${ht.ma}`);
  capNhatHoSo(
    yc.phuHuynhMa,
    (h) => ({
      ...h,
      soLop: h.soLop + 1,
      trangThai: h.trangThai === "TIEM_NANG" ? "DANG_HOC" : h.trangThai,
      lopHoc: [{ ma, monKhoi: lop.monLop, giaSu: lop.giaSuTen, lich: lichDai(lich), trangThai: "Đang học" }, ...h.lopHoc],
    }),
    `ghi nhận lớp ${ma}.`,
  );
  return { ok: true, lop };
}

/* ================================ Sinh buổi 4 tuần & trùng lịch ================================ */

export type SinhBuoiResult =
  | { ok: true; soBuoi: number; tuNgay: string; denNgay: string; canhBao: string[] }
  | { ok: false; reason: "KHONG_CO_LICH" | "TRUNG_LICH" };

function buoiTuDeXuat(d: BuoiDeXuat): BuoiHoc {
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
  };
}

function ghiBuoi(pending: BuoiDeXuat[], base: LopState = state) {
  const co = new Set(base.buoi.map((b) => b.ma));
  const moi = pending.map(buoiTuDeXuat).filter((b) => !co.has(b.ma));
  commit({ ...base, buoi: [...base.buoi, ...moi], trungLich: null });
  return moi.length;
}

/**
 * Sinh các buổi của 4 tuần kế tiếp theo lịch định kỳ (bắt đầu từ ngày sau buổi cuối hoặc ngày bắt đầu lớp).
 * Nếu có buổi trùng giờ của cùng gia sư/học viên → KHÔNG lưu buổi nào, mở màn S05 qua `trungLich`.
 * → BE: `POST /classes/:id/schedules/generate { tuNgay?, soTuan: 4 }` (lớp DANG_HOC, idempotent); trùng lịch → 409 `ScheduleConflictErrorDto` thay cho `trungLich`.
 */
export function sinhBuoi4Tuan(lopMa: string): SinhBuoiResult {
  const lop = state.lop.find((l) => l.ma === lopMa);
  if (!lop || lop.lich.length === 0) return { ok: false, reason: "KHONG_CO_LICH" };
  const cua = state.buoi.filter((b) => b.lopMa === lopMa);
  const cuoi = cua.reduce((m, b) => (b.ngay > m ? b.ngay : m), "");
  const tuNgay = cuoi ? themNgay(cuoi, 1) : lop.ngayBatDau;
  const soBatDau = cua.reduce((m, b) => Math.max(m, b.so), 0) + 1;
  const pending = sinhBuoiTheoLich(lopMa, lop.lich, lop.diaDiem, tuNgay, soBatDau, SO_NGAY_SINH_BUOI);
  if (pending.length === 0) return { ok: false, reason: "KHONG_CO_LICH" };

  const idx = timBuoiTrungDauTien(pending, chuCua(lop), state.buoi, state.lop);
  if (idx >= 0) {
    const ctx: TrungLichCtx = {
      lopMa,
      lopTen: lop.ten,
      giaSuMa: lop.giaSuMa,
      giaSuTen: lop.giaSuTen,
      hocVienMa: lop.hocVienMa,
      hocVienTen: lop.hocVienTen,
      pending,
      index: idx,
      luot: 1,
    };
    commit({ ...state, trungLich: ctx });
    return { ok: false, reason: "TRUNG_LICH" };
  }
  const canhBao = pending.flatMap((p) => canhBaoDiChuyen(p, chuCua(lop), state.buoi, state.lop));
  ghiBuoi(pending);
  return { ok: true, soBuoi: pending.length, tuNgay: pending[0].ngay, denNgay: pending[pending.length - 1].ngay, canhBao };
}

export type LuuDeXuatResult =
  | { ok: true; lopMa: string; soBuoi: number; canhBao: string[] }
  | { ok: false; reason: "KHONG_CO_NGU_CANH" | "VAN_TRUNG"; index?: number };

/**
 * "Kiểm tra & Lưu lại" ở màn S05: thay buổi đang bị chặn bằng đề xuất đã sửa rồi kiểm tra lại cả lô.
 * Hết trùng → lưu toàn bộ lô; còn trùng (buổi này hoặc buổi khác trong lô) → cập nhật ngữ cảnh để màn S05 hiển thị buổi trùng kế tiếp.
 * → BE: `PUT /classes/:id/schedules` (đổi lịch cố định) rồi gọi lại `POST /classes/:id/schedules/generate`; BE trả 409 nếu vẫn trùng.
 */
export function kiemTraVaLuuDeXuat(daSua: BuoiDeXuat): LuuDeXuatResult {
  const ctx = state.trungLich;
  if (!ctx || ctx.minhHoa) return { ok: false, reason: "KHONG_CO_NGU_CANH" };
  const lop = state.lop.find((l) => l.ma === ctx.lopMa);
  if (!lop) return { ok: false, reason: "KHONG_CO_NGU_CANH" };
  const pending = ctx.pending.map((p, i) => (i === ctx.index ? daSua : p));
  const idx = timBuoiTrungDauTien(pending, chuCua(lop), state.buoi, state.lop);
  if (idx >= 0) {
    commit({ ...state, trungLich: { ...ctx, pending, index: idx, luot: ctx.luot + 1 } });
    return { ok: false, reason: "VAN_TRUNG", index: idx };
  }
  const canhBao = pending.flatMap((p) => canhBaoDiChuyen(p, chuCua(lop), state.buoi, state.lop));
  const soBuoi = ghiBuoi(pending);
  return { ok: true, lopMa: lop.ma, soBuoi, canhBao };
}

/** Bỏ ngữ cảnh S05 (bấm "Quay lại" mà không lưu). */
export function huyTrungLich() {
  if (state.trungLich) commit({ ...state, trungLich: null });
}

// Chỉ dùng bởi bản demo, không đồng bộ bản ghi mẫu lên máy chủ.
export function capNhatDoiGiaSuMau(ma: string, patch: Pick<LopRecord, 'doiGiaSu' | 'luaChonGiaSu'>) {
  ensureLoaded();
  commit({ ...state, lop: state.lop.map(l => l.ma === ma ? { ...l, ...patch } : l) });
}
