/**
 * Tầng dữ liệu MOCK & đồng bộ đa cổng cho nhóm màn Tuần 4:
 * - Không gian buổi học (Gia sư)
 * - Báo nghỉ & học bù B02 (Gia sư)
 * - Lịch & báo nghỉ B01 + Hộp thoại D01 / D02 (Gia đình)
 * - Điểm danh buổi học (Điều phối)
 *
 * Cùng kiến trúc với `src/lib/lop/store.ts` và `src/lib/yeu-cau/store.ts`:
 * lưu tại `localStorage` (`peasyedu.mock.buoi_hoc.v1`) để khi kiểm thử trên cùng trình duyệt,
 * thao tác ở cổng Gia sư → Gia đình → Điều phối cập nhật tức thì qua lại.
 * Mỗi hàm ghi đều kèm chú thích `→ BE:` trỏ đúng endpoint contract `W4-C1` (`/api/sessions*`).
 */
import { useSyncExternalStore } from "react";
import {
  BenNghi,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
  seedBuoiHocState,
  tinhKetQuaBaoNghiGiaDinh,
  tinhKetQuaBaoNghiGiaSu,
  TRANG_THAI_DIEM_DANH_LABEL,
  type BuoiHocMockRecord,
  type BuoiHocStoreState,
  type DeNghiHocBuItem,
  type LichSuDoiChieuItem,
  type TepHocLieu,
  type YeuCauBaoNghiItem,
} from "./data";

const STORAGE_KEY = "peasyedu.mock.buoi_hoc.v1";
const SEED: BuoiHocStoreState = seedBuoiHocState();

let state: BuoiHocStoreState = SEED;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { v?: number; state?: BuoiHocStoreState };
      if (
        parsed?.v === 1 &&
        Array.isArray(parsed.state?.buoiHoc) &&
        Array.isArray(parsed.state?.yeuCauBaoNghi) &&
        Array.isArray(parsed.state?.lichSuDoiChieu)
      ) {
        state = parsed.state;
      }
    }
  } catch {
    /* localStorage không khả dụng -> dùng dữ liệu mẫu trong bộ nhớ */
  }
}

function commit(next: BuoiHocStoreState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, state }));
  } catch {
    /* bỏ qua */
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  ensureLoaded();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const getSnapshot = () => {
  ensureLoaded();
  return state;
};

const getServerSnapshot = () => SEED;

export function resetBuoiHocData() {
  commit(seedBuoiHocState());
}

/* ================================ Định dạng giờ sự kiện ================================ */

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function gioHienTaiHHmm(now: Date): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function ngayGioHienTaiVN(now: Date): string {
  return `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} · ${gioHienTaiHHmm(now)}`;
}

/* ==================================== Hooks đọc ==================================== */

const noopSubscribe = () => () => {};

export function useBuoiHocStoreReady(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      ensureLoaded();
      return true;
    },
    () => false,
  );
}

export function useBuoiHocState(): BuoiHocStoreState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const useBuoiHocList = () => useBuoiHocState().buoiHoc;
export const useBuoiHocByMa = (ma: string) =>
  useBuoiHocState().buoiHoc.find((b) => b.ma.toUpperCase() === ma.toUpperCase());
export const useBuoiHocById = (id: number) =>
  useBuoiHocState().buoiHoc.find((b) => b.id === id);
export const useYeuCauBaoNghiList = () => useBuoiHocState().yeuCauBaoNghi;
export const useLichSuDoiChieu = () => useBuoiHocState().lichSuDoiChieu;

function prependAudit(
  list: LichSuDoiChieuItem[],
  item: Omit<LichSuDoiChieuItem, "id">,
): LichSuDoiChieuItem[] {
  return [{ ...item, id: `ls-${Date.now()}-${list.length + 1}` }, ...list];
}

/* ============================ Hành động 1: Không gian buổi học ============================ */

export interface CapNhatBaoCaoBuoiInput {
  diemDanh: TrangThaiDiemDanh;
  thoiGianThucTeText: string;
  ghiChuDiemDanh?: string;
  mucTieuBuoiHoc: string;
  noiDungDaDay: string;
  tienBoHocVien: string;
  keHoachBuoiTiep: string;
  baiTapDuocGiao: string;
  hanHoanThanhBaiTap: string;
  hocLieu: TepHocLieu[];
}

/**
 * Gia sư lưu bản nháp tại Không gian buổi học (chưa gửi thông báo sang gia đình).
 */
export function luuNhapBaoCaoBuoi(buoiId: number, input: CapNhatBaoCaoBuoiInput, now = new Date()) {
  ensureLoaded();
  const stampHHmm = gioHienTaiHHmm(now);
  commit({
    ...state,
    buoiHoc: state.buoiHoc.map((b) =>
      b.id === buoiId && !b.daKhoaTaiChinh
        ? {
            ...b,
            diemDanh: input.diemDanh,
            thoiGianThucTeText: input.thoiGianThucTeText,
            ghiChuDiemDanh: input.ghiChuDiemDanh ?? b.ghiChuDiemDanh,
            mucTieuBuoiHoc: input.mucTieuBuoiHoc,
            noiDungDaDay: input.noiDungDaDay,
            tienBoHocVien: input.tienBoHocVien,
            keHoachBuoiTiep: input.keHoachBuoiTiep,
            baiTapDuocGiao: input.baiTapDuocGiao,
            hanHoanThanhBaiTap: input.hanHoanThanhBaiTap,
            hocLieu: input.hocLieu,
            trangThaiBaoCao: "NHAP",
            luuNhapLucText: stampHHmm,
          }
        : b,
    ),
  });
}

/**
 * Gia sư gửi điểm danh & báo cáo buổi học cho gia đình xác nhận (48 giờ).
 * → BE: `POST /api/sessions/:id/attendance` (`RecordAttendanceDto`:
 *   `{ noiDungDaDay, baiTap, nhanXet, diemDanh: [{ hocVienId, trangThai, ghiChu }] }`).
 *   Chuyển buổi sang `DA_DIEN_RA` và tạo `XacNhanBuoiHoc(CHUA_XAC_NHAN)` cho người thanh toán.
 */
export function guiBaoCaoBuoiChoGiaDinh(
  buoiId: number,
  input: CapNhatBaoCaoBuoiInput,
  nguoiGuiTen: string,
  now = new Date(),
) {
  ensureLoaded();
  const fullStamp = ngayGioHienTaiVN(now);
  const hhmm = gioHienTaiHHmm(now);
  let targetLop = "";
  const nextBuoi = state.buoiHoc.map((b) => {
    if (b.id !== buoiId || b.daKhoaTaiChinh) return b;
    targetLop = b.lopMa;
    return {
      ...b,
      trangThaiBuoi: TrangThaiBuoiHoc.DA_DIEN_RA,
      diemDanh: input.diemDanh,
      thoiGianThucTeText: input.thoiGianThucTeText,
      ghiChuDiemDanh: input.ghiChuDiemDanh ?? b.ghiChuDiemDanh,
      mucTieuBuoiHoc: input.mucTieuBuoiHoc.trim(),
      noiDungDaDay: input.noiDungDaDay.trim(),
      tienBoHocVien: input.tienBoHocVien.trim(),
      keHoachBuoiTiep: input.keHoachBuoiTiep.trim(),
      baiTapDuocGiao: input.baiTapDuocGiao.trim(),
      hanHoanThanhBaiTap: input.hanHoanThanhBaiTap.trim(),
      hocLieu: input.hocLieu,
      trangThaiBaoCao: "DA_GUI" as const,
      luuNhapLucText: null,
      baoCaoGuiLucText: fullStamp,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
    };
  });

  commit({
    ...state,
    buoiHoc: nextBuoi,
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Gia sư gửi báo cáo (${TRANG_THAI_DIEM_DANH_LABEL[input.diemDanh].toLowerCase()})`,
      chiTiet: `${nguoiGuiTen}${targetLop ? ` · ${targetLop}` : ""} · ${hhmm}`,
      loai: "ghi_nhan",
    }),
  });
}

/* ============================ Hành động 2: Báo nghỉ B01 & B02 ============================ */

export interface GiaSuBaoNghiInput {
  buoiId: number;
  lyDoNghi: string;
  ngayHocBuDeNghi?: string;
  khungGioHocBuDeNghi?: string;
  ghiChuHocBu?: string;
  nguoiGuiTen: string;
}

/**
 * Gia sư báo nghỉ và gửi đề nghị lịch học bù (B02).
 * → BE: `POST /api/sessions/:id/leave` (`ReportLeaveDto: { lyDoNghi }` — không gửi `benNghi`).
 *   Server tự đối chiếu ngưỡng 24 giờ (`NGHI_CO_PHEP` vs `NGHI_KHONG_PHEP`).
 *   Sau khi thống nhất với phụ huynh, điều phối gọi `POST /api/sessions/:id/makeup` trong vòng 14 ngày.
 */
export function giaSuBaoNghiBuoi(input: GiaSuBaoNghiInput, now = new Date()): YeuCauBaoNghiItem | null {
  ensureLoaded();
  const target = state.buoiHoc.find((b) => b.id === input.buoiId);
  if (!target) return null;

  const soGio = target.soGioBaoTruocMau ?? 24;
  const { phanLoai } = tinhKetQuaBaoNghiGiaSu(soGio);
  const stamp = ngayGioHienTaiVN(now);
  const hhmm = gioHienTaiHHmm(now);

  const deNghiHocBu: DeNghiHocBuItem | undefined =
    input.ngayHocBuDeNghi && input.ngayHocBuDeNghi.trim()
      ? {
          ngayDeNghi: input.ngayHocBuDeNghi.trim(),
          khungGioDeNghi: input.khungGioHocBuDeNghi?.trim() || `${target.gioBatDau}–${target.gioKetThuc}`,
          ghiChu: input.ghiChuHocBu?.trim() || undefined,
          trangThaiXuLy: "CHO_DIEU_PHOI",
        }
      : undefined;

  const record: YeuCauBaoNghiItem = {
    id: `bn-gs-${Date.now()}`,
    buoiId: target.id,
    buoiMa: target.ma,
    lopMa: target.lopMa,
    monLop: target.monLop,
    hocVienTen: target.hocVienTen,
    giaSuMa: target.giaSuMa,
    giaSuTen: target.giaSuTen,
    ngayHocText: target.ngayText,
    khungGioText: `${target.gioBatDau}–${target.gioKetThuc}`,
    benNghi: BenNghi.GIA_SU,
    soGioBaoTruoc: soGio,
    phanLoaiNghi: phanLoai,
    donGiaBuoi: target.donGiaHocPhi,
    hocPhiDuKien: 0,
    lyDoNghi: input.lyDoNghi.trim(),
    thoiDiemGuiText: stamp,
    deNghiHocBu,
  };

  commit({
    ...state,
    buoiHoc: state.buoiHoc.map((b) =>
      b.id === target.id
        ? {
            ...b,
            trangThaiBuoi:
              phanLoai === "NGHI_CO_PHEP"
                ? TrangThaiBuoiHoc.NGHI_CO_PHEP
                : TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
            diemDanh:
              phanLoai === "NGHI_CO_PHEP"
                ? TrangThaiDiemDanh.VANG_CO_PHEP
                : TrangThaiDiemDanh.VANG_KHONG_PHEP,
            benNghi: BenNghi.GIA_SU,
            lyDoNghi: input.lyDoNghi.trim(),
            thoiDiemBaoNghiText: `${hhmm} ngày ${target.ngayText}`,
          }
        : b,
    ),
    yeuCauBaoNghi: [record, ...state.yeuCauBaoNghi],
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Gia sư báo nghỉ (${phanLoai === "NGHI_CO_PHEP" ? "có phép" : "sát giờ < 24h"})`,
      chiTiet: `${input.nguoiGuiTen} · ${target.lopMa} · ${hhmm}`,
      loai: "bao_nghi",
    }),
  });

  return record;
}

export interface GiaDinhBaoNghiInput {
  buoiId: number;
  lyDoNghi: string;
  nguoiGuiTen: string;
}

/**
 * Gia đình báo nghỉ buổi học cho con (B01).
 * → BE: `POST /api/sessions/:id/leave` (`ReportLeaveDto: { lyDoNghi }` — không gửi `benNghi`).
 *   Server tự đối chiếu ngưỡng 12 giờ (`>= 12h` -> `NGHI_CO_PHEP` 0 ₫; `< 12h` -> `NGHI_KHONG_PHEP` 50% học phí).
 */
export function giaDinhBaoNghiBuoi(input: GiaDinhBaoNghiInput, now = new Date()): YeuCauBaoNghiItem | null {
  ensureLoaded();
  const target = state.buoiHoc.find((b) => b.id === input.buoiId);
  if (!target) return null;

  const soGio = target.soGioBaoTruocMau ?? 12;
  const { phanLoai, hocPhiDuKien } = tinhKetQuaBaoNghiGiaDinh(soGio, target.donGiaHocPhi);
  const stamp = ngayGioHienTaiVN(now);
  const hhmm = gioHienTaiHHmm(now);

  const record: YeuCauBaoNghiItem = {
    id: `bn-gd-${Date.now()}`,
    buoiId: target.id,
    buoiMa: target.ma,
    lopMa: target.lopMa,
    monLop: target.monLop,
    hocVienTen: target.hocVienTen,
    giaSuMa: target.giaSuMa,
    giaSuTen: target.giaSuTen,
    ngayHocText: target.ngayText,
    khungGioText: `${target.gioBatDau}–${target.gioKetThuc}`,
    benNghi: BenNghi.HOC_VIEN,
    soGioBaoTruoc: soGio,
    phanLoaiNghi: phanLoai,
    donGiaBuoi: target.donGiaHocPhi,
    hocPhiDuKien,
    lyDoNghi: input.lyDoNghi.trim(),
    thoiDiemGuiText: stamp,
  };

  commit({
    ...state,
    buoiHoc: state.buoiHoc.map((b) =>
      b.id === target.id
        ? {
            ...b,
            trangThaiBuoi:
              phanLoai === "NGHI_CO_PHEP"
                ? TrangThaiBuoiHoc.NGHI_CO_PHEP
                : TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
            diemDanh:
              phanLoai === "NGHI_CO_PHEP"
                ? TrangThaiDiemDanh.VANG_CO_PHEP
                : TrangThaiDiemDanh.VANG_KHONG_PHEP,
            benNghi: BenNghi.HOC_VIEN,
            lyDoNghi: input.lyDoNghi.trim(),
            thoiDiemBaoNghiText: `${hhmm} ngày ${target.ngayText}`,
          }
        : b,
    ),
    yeuCauBaoNghi: [record, ...state.yeuCauBaoNghi],
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Gia đình báo nghỉ (${phanLoai === "NGHI_CO_PHEP" ? "có phép · 0 ₫" : "dưới 12h · 50% phí"})`,
      chiTiet: `${input.nguoiGuiTen} · ${target.lopMa} · ${hhmm}`,
      loai: "bao_nghi",
    }),
  });

  return record;
}

/* ======================= Hành động 3: Gia đình xác nhận D01 / phản hồi D02 ======================= */

/**
 * Hộp thoại D01 · Gia đình xác nhận buổi đã học.
 * → BE: `POST /api/sessions/:id/confirm` (`{ hanhDong: "DA_XAC_NHAN" }` — tuyệt đối không gửi `noiDungPhanDoi`).
 */
export function giaDinhXacNhanBuoiDaHoc(buoiId: number, phuHuynhTen: string, now = new Date()) {
  ensureLoaded();
  const stamp = ngayGioHienTaiVN(now);
  const hhmm = gioHienTaiHHmm(now);
  let targetBuoi: BuoiHocMockRecord | undefined;

  const nextBuoi = state.buoiHoc.map((b) => {
    if (b.id !== buoiId) return b;
    targetBuoi = b;
    return {
      ...b,
      trangThaiBuoi: TrangThaiBuoiHoc.DA_DIEN_RA,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
      thoiDiemXacNhanText: stamp,
      noiDungPhanDoi: null,
    };
  });

  commit({
    ...state,
    buoiHoc: nextBuoi,
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Gia đình xác nhận buổi ${targetBuoi?.soBuoi ?? ""}`.trim(),
      chiTiet: `${phuHuynhTen} · ${targetBuoi?.lopMa ?? ""} · ${hhmm}`,
      loai: "xac_nhan",
    }),
  });
}

/**
 * Hộp thoại D02 · Gia đình phản hồi thông tin buổi học chưa đúng.
 * → BE: `POST /api/sessions/:id/confirm` (`{ hanhDong: "PHAN_DOI", noiDungPhanDoi }` — 5..1000 ký tự).
 */
export function giaDinhPhanHoiSaiSotBuoi(
  buoiId: number,
  noiDungPhanDoi: string,
  phuHuynhTen: string,
  now = new Date(),
) {
  ensureLoaded();
  const stamp = ngayGioHienTaiVN(now);
  const hhmm = gioHienTaiHHmm(now);
  const clean = noiDungPhanDoi.trim();
  let targetBuoi: BuoiHocMockRecord | undefined;

  const nextBuoi = state.buoiHoc.map((b) => {
    if (b.id !== buoiId) return b;
    targetBuoi = b;
    return {
      ...b,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.PHAN_DOI,
      thoiDiemXacNhanText: stamp,
      noiDungPhanDoi: clean,
    };
  });

  commit({
    ...state,
    buoiHoc: nextBuoi,
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Gia đình phản hồi sai sót buổi ${targetBuoi?.soBuoi ?? ""}`.trim(),
      chiTiet: `${phuHuynhTen} · ${targetBuoi?.lopMa ?? ""} · ${hhmm}`,
      loai: "phan_doi",
    }),
  });
}

/* ======================= Hành động 4: Điều phối · Điểm danh buổi học ======================= */

export interface DieuPhoiCapNhatDiemDanhInput {
  buoiId: number;
  diemDanh: TrangThaiDiemDanh;
  noiDungDaDay: string;
  ghiChuDiemDanh: string;
  lyDoDieuChinh: string;
  benNghi?: BenNghi | null;
  lyDoNghi?: string | null;
  thoiDiemBaoNghiText?: string | null;
  dieuPhoiTen: string;
}

/**
 * Điều phối xác nhận / điều chỉnh điểm danh buổi học & gửi gia đình xác nhận.
 * → BE:
 *   - Nếu buổi có mặt / điểm danh diễn ra: `POST /api/sessions/:id/attendance` (`RecordAttendanceDto`)
 *   - Nếu buổi đang có phản đối D02 (`PHAN_DOI`): `POST /api/sessions/:id/disputes/:nguoiThanhToanId/resolve`
 *   - Nếu chuyển trạng thái buổi sang `NGHI_CO_PHEP` / `NGHI_KHONG_PHEP`: `PATCH /api/sessions/:id/status` (`UpdateSessionStatusDto`)
 */
export function dieuPhoiXacNhanDiemDanh(input: DieuPhoiCapNhatDiemDanhInput, now = new Date()) {
  ensureLoaded();
  const hhmm = gioHienTaiHHmm(now);
  const stamp = ngayGioHienTaiVN(now);
  let targetBuoi: BuoiHocMockRecord | undefined;

  const laNghi =
    input.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP ||
    input.diemDanh === TrangThaiDiemDanh.VANG_KHONG_PHEP;

  const nextBuoi = state.buoiHoc.map((b) => {
    if (b.id !== input.buoiId || b.daKhoaTaiChinh) return b;
    targetBuoi = b;

    const wasDisputed = b.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI;
    const nextTrangThaiBuoi = laNghi
      ? input.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP
        ? TrangThaiBuoiHoc.NGHI_CO_PHEP
        : TrangThaiBuoiHoc.NGHI_KHONG_PHEP
      : b.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN || wasDisputed
        ? TrangThaiBuoiHoc.DA_DIEN_RA
        : TrangThaiBuoiHoc.CHO_XAC_NHAN;

    const nextXacNhan = laNghi
      ? null
      : wasDisputed
        ? TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
        : b.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
          ? TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
          : TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;

    return {
      ...b,
      trangThaiBuoi: nextTrangThaiBuoi,
      diemDanh: input.diemDanh,
      noiDungDaDay: input.noiDungDaDay.trim(),
      ghiChuDiemDanh: input.ghiChuDiemDanh.trim(),
      lyDoDieuChinhDieuPhoi: input.lyDoDieuChinh.trim(),
      benNghi: laNghi ? (input.benNghi ?? BenNghi.HOC_VIEN) : null,
      lyDoNghi: laNghi ? (input.lyDoNghi?.trim() ?? null) : null,
      thoiDiemBaoNghiText: laNghi ? (input.thoiDiemBaoNghiText?.trim() ?? stamp) : null,
      ghiChuDoiLichText: null,
      trangThaiXacNhan: nextXacNhan,
      noiDungPhanDoi: wasDisputed ? null : b.noiDungPhanDoi,
    };
  });

  commit({
    ...state,
    buoiHoc: nextBuoi,
    lichSuDoiChieu: prependAudit(state.lichSuDoiChieu, {
      tieuDe: `Điều phối cập nhật: ${TRANG_THAI_DIEM_DANH_LABEL[input.diemDanh].toLowerCase()}`,
      chiTiet: `${input.dieuPhoiTen} · ${targetBuoi?.lopMa ?? ""} · ${hhmm}`,
      loai: "dieu_chinh",
    }),
  });
}

/* ======================= Tiện ích phát hiện lỗi 501 stub từ BE ======================= */

export function isSessionsEndpointUnimplemented(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const anyErr = error as { status?: number; statusCode?: number; response?: { status?: number } };
  const code = anyErr.status ?? anyErr.statusCode ?? anyErr.response?.status;
  return code === 501;
}
