"use client";

/**
 * DỮ LIỆU DEMO để test FE khi BE chưa có endpoint (lưu trong localStorage của trình duyệt này,
 * không đồng bộ giữa các máy/tài khoản). Khi BE có API thật, thay các action bằng mutation tương ứng:
 *   nhacNo / xoaNo → công nợ · chuyenKhoan → thông báo chuyển tiền của phụ huynh
 *   saiLech → phản hồi sai lệch thù lao · taiKhoan → tài khoản nhận thù lao của gia sư
 */
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface NhacNo {
  at: string;
  by: string;
}
export interface DeNghiXoaNo {
  lyDo: string;
  at: string;
  by: string;
}
export interface ThongBaoChuyenKhoan {
  ngay: string;
  soTien: number;
  maGiaoDich: string;
  at: string;
}
export interface PhanHoiSaiLech {
  noiDung: string;
  soBuoiDeNghi: number | null;
  at: string;
  trangThai: "CHO_DOI_SOAT" | "DA_DOI_SOAT";
  ghiChuKeToan?: string;
}
export interface TaiKhoanNhanThuLao {
  nganHang: string;
  soTaiKhoan: string;
  chuTaiKhoan: string;
  at: string;
}

interface DemoState {
  nhacNo: Record<number, NhacNo[]>;
  xoaNo: Record<number, DeNghiXoaNo>;
  chuyenKhoan: Record<number, ThongBaoChuyenKhoan>;
  saiLech: Record<number, PhanHoiSaiLech>;
  taiKhoan: TaiKhoanNhanThuLao | null;
  ghiNhacNo: (phieuId: number, by: string) => void;
  guiDeNghiXoaNo: (phieuId: number, lyDo: string, by: string) => void;
  guiChuyenKhoan: (phieuId: number, v: Omit<ThongBaoChuyenKhoan, "at">) => void;
  guiSaiLech: (bangId: number, v: Pick<PhanHoiSaiLech, "noiDung" | "soBuoiDeNghi">) => void;
  doiSoatSaiLech: (bangId: number, ghiChu: string) => void;
  luuTaiKhoan: (v: Omit<TaiKhoanNhanThuLao, "at">) => void;
}

const now = () => new Date().toISOString();

export const useDemoStore = create<DemoState>()(
  persist(
    (set) => ({
      nhacNo: {},
      xoaNo: {},
      chuyenKhoan: {},
      saiLech: {},
      taiKhoan: null,
      ghiNhacNo: (id, by) =>
        set((s) => ({ nhacNo: { ...s.nhacNo, [id]: [...(s.nhacNo[id] ?? []), { at: now(), by }] } })),
      guiDeNghiXoaNo: (id, lyDo, by) =>
        set((s) => ({ xoaNo: { ...s.xoaNo, [id]: { lyDo, at: now(), by } } })),
      guiChuyenKhoan: (id, v) =>
        set((s) => ({ chuyenKhoan: { ...s.chuyenKhoan, [id]: { ...v, at: now() } } })),
      guiSaiLech: (id, v) =>
        set((s) => ({ saiLech: { ...s.saiLech, [id]: { ...v, at: now(), trangThai: "CHO_DOI_SOAT" } } })),
      doiSoatSaiLech: (id, ghiChu) =>
        set((s) => {
          const cu = s.saiLech[id];
          if (!cu) return s;
          return {
            saiLech: { ...s.saiLech, [id]: { ...cu, trangThai: "DA_DOI_SOAT", ghiChuKeToan: ghiChu } },
          };
        }),
      luuTaiKhoan: (v) => set({ taiKhoan: { ...v, at: now() } }),
    }),
    { name: "peasy-tai-chinh-demo", skipHydration: false },
  ),
);

const noop = () => () => {};
/** false khi prerender/hydrate lần đầu → tránh lệch HTML do dữ liệu localStorage. */
export function useDaGanKet(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** `2026-12-11T10:20:00Z` → `10:20 11/12/2026` giờ VN. */
export function formatGioNgay(iso: string): string {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...o }).format(d);
  return `${f({ hour: "2-digit", minute: "2-digit", hour12: false })} ${f({ day: "2-digit", month: "2-digit", year: "numeric" })}`;
}
