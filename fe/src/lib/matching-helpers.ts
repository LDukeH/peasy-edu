import type { AxiosError } from "axios";
import {
  CapHoc,
  GioiTinh,
  HinhThucDay,
  HinhThucHoc,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
  type ErrorResponseDto,
  type KhungGioMongMuonDto,
} from "@/api/generated/model";

const THU_LABEL: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

const THU_SHORT: Record<number, string> = {
  1: "2",
  2: "3",
  3: "4",
  4: "5",
  5: "6",
  6: "7",
  7: "CN",
};

export const CAP_HOC_LABEL: Record<CapHoc, string> = {
  TIEU_HOC: "Tiểu học",
  THCS: "THCS",
  THPT: "THPT",
  DAI_HOC: "Đại học",
  NGUOI_DI_LAM: "Người đi làm",
};

export const HINH_THUC_HOC_LABEL: Record<HinhThucHoc, string> = {
  TAI_NHA: "Tại nhà",
  ONLINE: "Trực tuyến",
};

export const HINH_THUC_DAY_MATCH_LABEL: Record<HinhThucDay, string> = {
  TAI_NHA: "Tại nhà",
  ONLINE: "Trực tuyến",
  CA_HAI: "Tại nhà & Trực tuyến",
};

export const GIOI_TINH_MATCH_LABEL: Record<GioiTinh, string> = {
  NAM: "Nam",
  NU: "Nữ",
};

export const PHAN_HOI_PH_LABEL: Record<PhanHoiDeXuatPhuHuynh, string> = {
  CHUA_PHAN_HOI: "Chờ phụ huynh chọn",
  CHON: "Phụ huynh đã chọn",
  TU_CHOI: "Phụ huynh từ chối",
};

export const PHAN_HOI_GS_LABEL: Record<PhanHoiDeXuatGiaSu, string> = {
  CHUA_PHAN_HOI: "Chờ phản hồi",
  NHAN: "Đã nhận lớp",
  TU_CHOI: "Đã từ chối",
  QUA_HAN: "Quá hạn phản hồi",
};

export function formatKhungGioItem(k: KhungGioMongMuonDto): string {
  const day = THU_LABEL[k.thu] ?? `Thứ ${k.thu}`;
  return `${day} · ${k.gioBatDau}–${k.gioKetThuc}`;
}

export function formatKhungGioList(list: KhungGioMongMuonDto[]): string {
  if (!list.length) return "Chưa có lịch cụ thể";
  const allSameTime = list.every(
    (k) => k.gioBatDau === list[0].gioBatDau && k.gioKetThuc === list[0].gioKetThuc,
  );
  if (allSameTime && list.length > 1) {
    const days = list.map((k) => THU_SHORT[k.thu] ?? String(k.thu)).join(", ");
    return `Thứ ${days} · ${list[0].gioBatDau}–${list[0].gioKetThuc}`;
  }
  return list.map(formatKhungGioItem).join(" · ");
}

export function formatDateTimeVN(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return String(input);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatShortDateVN(input: string | null | undefined): string {
  if (!input) return "—";
  const m = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return input;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function getApiErrorInfo(err: unknown): { status?: number; message: string } {
  const axiosErr = err as AxiosError<ErrorResponseDto & { message?: string | string[] }>;
  const status = axiosErr?.response?.status;
  const rawMessage = axiosErr?.response?.data?.message;
  if (Array.isArray(rawMessage)) {
    return { status, message: rawMessage.join(". ") };
  }
  if (typeof rawMessage === "string" && rawMessage.trim()) {
    return { status, message: rawMessage };
  }
  if (err instanceof Error && err.message) {
    return { status, message: err.message };
  }
  return { status, message: "Có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại." };
}
