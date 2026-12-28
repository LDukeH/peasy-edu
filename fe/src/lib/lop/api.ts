"use client";

import { useMemo } from "react";
import { isAxiosError } from "axios";
import {
  HinhThucHoc,
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiLopHoc,
  TrangThaiXacNhanBuoiHoc,
  type ClassDetailDto,
  type ClassSessionSummaryDto,
  type ClassSummaryDto,
  type ScheduleConflictErrorDto,
  type SessionSummaryDto,
  type TravelBufferWarningDto,
  type TrialParentFeedbackDto,
} from "@/api/generated/model";
import {
  useClassesFindAll,
  useClassesFindOne,
  useMatchingFindRequestProposals,
  useSessionsFindAll,
} from "@/api/generated/peasyApi";
import { isMockingEnabled } from "@/mocks/init";
import type {
  BuoiHoc,
  HocThuRecord,
  LopRecord,
} from "@/lib/lop/data";
import {
  useHocThu,
  useLop,
  useLopList,
  useLopTheoYeuCau,
} from "@/lib/lop/store";

/* =========================== Extended UI Types ========================== */

export interface LopApiRecord extends LopRecord {
  apiId?: number;
  yeuCauApiId?: number;
  giaSuApiId?: number;
  soBuoiMoiTuan?: number;
}

export interface HocThuApiRecord extends HocThuRecord {
  classApiId?: number;
  classMa?: string;
  giaSuApiId?: number;
  giaSuTen?: string;
  giaSuMa?: string;
  lopTrangThai?: TrangThaiLopHoc;
  buoiTrangThai?: TrangThaiBuoiHoc;
  buoiKetQuaHocThu?: KetQuaHocThu | null;
  phanHoiPhuHuynh?: TrialParentFeedbackDto | null;
}

export interface AcceptedProposalTutor {
  giaSuId: number;
  maGiaSu: string;
  hoTen: string;
  truongDaoTao: string;
  kinhNghiem: string;
  thuLaoDeXuat: number;
}

/* ============================== Helpers ================================= */

/** Tách ISO datetime (`2026-11-03T18:30:00+07:00` hoặc UTC) thành `{ ngay: YYYY-MM-DD, gio: HH:mm }` theo giờ VN. */
export function splitIsoDateTimeVN(iso: string): { ngay: string; gio: string } {
  const m = iso.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (iso.includes("+07:00") && m) {
    return { ngay: m[1], gio: m[2] };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { ngay: m?.[1] ?? "", gio: m?.[2] ?? "18:30" };
  }
  const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ngay: `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}`,
    gio: `${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`,
  };
}

export function mapSessionSummaryToBuoiHoc(
  s: ClassSessionSummaryDto,
  lopMa: string,
  so: number,
  noiDungDefault = "",
): BuoiHoc {
  const start = splitIsoDateTimeVN(s.thoiGianBatDau);
  const end = splitIsoDateTimeVN(s.thoiGianKetThuc);
  const trangThai: BuoiHoc["trangThai"] =
    s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA
      ? "DA_HOC"
      : s.trangThai === TrangThaiBuoiHoc.CHUA_DIEN_RA
        ? "SAP_TOI"
        : s.trangThai;
  return {
    ma: s.ma,
    lopMa,
    so,
    ngay: start.ngay,
    gioBd: start.gio,
    gioKt: end.gio,
    noiDung: noiDungDefault || (s.loai === "HOC_THU" ? "Buổi học thử" : `Buổi học ${s.ma}`),
    diemDanh: s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ? "Đã xác nhận" : "Chưa diễn ra",
    baoCao: s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ? "DA_GUI" : "KHONG",
    trangThai,
  };
}

export function formatScheduleConflictMessage(conflict: ScheduleConflictErrorDto): string {
  if (conflict.chiTietTrung.length === 0) {
    return Array.isArray(conflict.message) ? conflict.message.join(" ") : conflict.message;
  }
  return conflict.chiTietTrung
    .map((c) => {
      const start = splitIsoDateTimeVN(c.thoiGianDeXuatBatDau);
      const end = splitIsoDateTimeVN(c.thoiGianDeXuatKetThuc);
      return `${c.tenDoiTuong} (${c.doiTuong}): ${start.ngay} ${start.gio}–${end.gio}${c.maLopHoc ? ` trùng ${c.maLopHoc}` : ""}`;
    })
    .join("; ");
}

export function formatTravelWarning(w: TravelBufferWarningDto): string {
  const start = splitIsoDateTimeVN(w.buoiMoiBatDau);
  return `Cách lớp ${w.maLopLienKe} chỉ ${w.khoangCachPhut} phút vào ${start.ngay} ${start.gio} (${w.diaDiemLienKe} → ${w.diaDiemMoi})`;
}

/* ============================== Mappers ================================= */

export function mapClassSummaryToLop(c: ClassSummaryDto): LopApiRecord {
  return {
    apiId: c.id,
    yeuCauApiId: c.yeuCauId,
    giaSuApiId: c.giaSuHienTai?.id,
    soBuoiMoiTuan: c.soBuoiMoiTuan,
    ma: c.ma,
    ten: `${c.monHoc.ten} ${c.khoiLop}`,
    mon: c.monHoc.ten,
    monLop: `${c.monHoc.ten} ${c.khoiLop}`,
    khoi: c.khoiLop,
    mucTieu: "",
    tienDoMucTieu: 0,
    hocVienMa: `${c.soHocVienDangHoc} HV`,
    hocVienTen: `${c.soHocVienDangHoc} học viên`,
    phuHuynhMa: c.phuHuynh?.ma ?? "",
    phuHuynhTen: c.phuHuynh?.hoTen ?? "—",
    soDienThoai: c.phuHuynh?.soDienThoai ?? "—",
    giaSuId: c.giaSuHienTai ? String(c.giaSuHienTai.id) : "",
    giaSuMa: c.giaSuHienTai?.ma ?? "—",
    giaSuTen: c.giaSuHienTai?.hoTen ?? "Chưa phân công",
    giaSuChuyenMon: c.monHoc.ten,
    hinhThuc: c.hinhThuc === HinhThucHoc.ONLINE ? "ONLINE" : "TAI_NHA",
    diaDiem: c.diaDiem ?? c.urlHocOnline ?? (c.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : "—"),
    khuVuc: c.diaDiem ?? (c.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : "—"),
    ngayBatDau: c.ngayBatDau,
    thoiLuongPhut: c.thoiLuongPhut,
    lich: [],
    hocPhiBuoi: c.hocPhiMoiBuoi ?? 0,
    thuLaoBuoi: c.thuLaoMoiBuoi ?? 0,
    quyTacPhieu: "Chỉ tính buổi đã xác nhận.",
    hanThanhToan: "",
    buoiHocThu: "",
    trangThai: c.trangThai,
    nguonYeuCau: c.maYeuCau,
    ngayTao: c.ngayBatDau,
    lichSu: [],
  };
}

export function mapClassDetailToLop(c: ClassDetailDto): LopApiRecord {
  const firstEnrollment = c.ghiDanh[0];
  const student = firstEnrollment?.hocVien;
  const tutor = c.phanCongHienTai?.giaSu;
  const trialStart = c.buoiHocThu ? splitIsoDateTimeVN(c.buoiHocThu.thoiGianBatDau) : null;
  const lichSu: { title: string; note: string }[] = [];
  if (c.maYeuCau) {
    lichSu.push({
      title: `Tạo từ yêu cầu ${c.maYeuCau}`,
      note: c.nhanVienPhuTrach?.hoTen ? `Phụ trách: ${c.nhanVienPhuTrach.hoTen}` : "Yêu cầu tìm gia sư",
    });
  }
  if (c.buoiHocThu && trialStart) {
    lichSu.push({
      title: `Buổi học thử ${c.buoiHocThu.ma}`,
      note: `${trialStart.ngay} · ${trialStart.gio}`,
    });
  }
  if (c.ngayBatDau) {
    lichSu.push({
      title: c.trangThai === TrangThaiLopHoc.HOC_THU ? `Mở lớp học thử ${c.ma}` : `Khai giảng lớp ${c.ma}`,
      note: `Bắt đầu từ ${c.ngayBatDau}`,
    });
  }
  return {
    apiId: c.id,
    yeuCauApiId: c.yeuCauId,
    giaSuApiId: tutor?.id,
    doiGiaSu: c.phanCongSapToi ? { ten: c.phanCongSapToi.giaSu.hoTen, ngay: c.phanCongSapToi.hieuLucTuNgay } : undefined,
    soBuoiMoiTuan: c.soBuoiMoiTuan,
    ma: c.ma,
    ten: `${c.monHoc.ten} ${c.khoiLop}${student ? ` · ${student.hoTen}` : ""}`,
    mon: c.monHoc.ten,
    monLop: `${c.monHoc.ten} ${c.khoiLop}`,
    khoi: c.khoiLop,
    mucTieu: c.mucTieu ?? "",
    tienDoMucTieu: 0,
    hocVienMa: student?.ma ?? "—",
    hocVienTen: student?.hoTen ?? `${c.ghiDanh.length} học viên`,
    phuHuynhMa: c.phuHuynh?.ma ?? "",
    phuHuynhTen: c.phuHuynh?.hoTen ?? "—",
    soDienThoai: c.phuHuynh?.soDienThoai ?? "—",
    giaSuId: tutor ? String(tutor.id) : "",
    giaSuMa: tutor?.ma ?? "—",
    giaSuTen: tutor?.hoTen ?? "Chưa phân công",
    giaSuChuyenMon: c.monHoc.ten,
    hinhThuc: c.hinhThuc === HinhThucHoc.ONLINE ? "ONLINE" : "TAI_NHA",
    diaDiem: c.diaDiem ?? c.urlHocOnline ?? (c.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : "—"),
    khuVuc: c.diaDiem ?? (c.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : "—"),
    ngayBatDau: c.ngayBatDau,
    thoiLuongPhut: c.thoiLuongPhut,
    lich: c.lichCoDinhHienTai
      .filter((l) => l.hieuLucDenNgay === null)
      .map((l) => ({ thu: l.thu, gioBd: l.gioBatDau, gioKt: l.gioKetThuc })),
    hocPhiBuoi: firstEnrollment?.hocPhiMoiBuoi ?? 0,
    thuLaoBuoi: c.phanCongHienTai?.thuLaoMoiBuoi ?? 0,
    quyTacPhieu: "Chỉ tính buổi đã xác nhận.",
    hanThanhToan: c.ngayKetThucDuKien ?? "",
    buoiHocThu: c.buoiHocThu && trialStart ? `${c.buoiHocThu.ma} · ${trialStart.ngay}` : "",
    trangThai: c.trangThai,
    nguonYeuCau: c.maYeuCau,
    nguonHocThu: c.buoiHocThu?.ma,
    ngayTao: c.ngayBatDau,
    lichSu,
  };
}

export function mapClassDetailToTrialSession(c: ClassDetailDto): BuoiHoc | null {
  if (!c.buoiHocThu) return null;
  return mapSessionSummaryToBuoiHoc(c.buoiHocThu, c.ma, 1, "Buổi học thử");
}

export function mapClassDetailToHocThu(c: ClassDetailDto): HocThuApiRecord | null {
  if (!c.buoiHocThu) return null;
  const s = c.buoiHocThu;
  const start = splitIsoDateTimeVN(s.thoiGianBatDau);
  const end = splitIsoDateTimeVN(s.thoiGianKetThuc);
  const tutor = c.phanCongHienTai?.giaSu;
  const phi = c.ghiDanh[0]?.hocPhiMoiBuoi ?? 0;
  return {
    classApiId: c.id,
    classMa: c.ma,
    giaSuApiId: tutor?.id,
    giaSuTen: tutor?.hoTen,
    giaSuMa: tutor?.ma,
    lopTrangThai: c.trangThai,
    buoiTrangThai: s.trangThai,
    buoiKetQuaHocThu: s.ketQuaHocThu,
    phanHoiPhuHuynh: c.phanHoiHocThuPhuHuynh,
    ma: s.ma,
    yeuCauMa: c.maYeuCau,
    giaSuId: tutor ? String(tutor.id) : "",
    ngay: start.ngay,
    gioBd: start.gio,
    gioKt: end.gio,
    diaDiem: c.diaDiem ?? c.urlHocOnline ?? "Trực tuyến",
    noiDung: c.mucTieu ?? "",
    phi,
    phuHuynhChonLuc: c.ngayBatDau,
    giaSuNhanLuc: start.ngay,
    giaDinhXacNhanLuc: "",
    deNghiDoiLich: "",
    lyDoKhongPhuHop: c.trangThai === TrangThaiLopHoc.HUY ? (c.lyDoTamDungHoacHuy ?? "") : "",
    trangThai:
      c.trangThai === TrangThaiLopHoc.DANG_HOC
        ? "DA_HOAN_THANH"
        : c.trangThai === TrangThaiLopHoc.HUY
          ? "KHONG_PHU_HOP"
          : "DA_LEN_LICH",
    ketQua:
      c.trangThai === TrangThaiLopHoc.DANG_HOC
        ? { ketQua: "DAT", mucPhuHop: "Phù hợp", nhanXet: "", xacNhanPhuHuynh: "Đồng ý mở lớp", luc: c.ngayBatDau }
        : c.trangThai === TrangThaiLopHoc.HUY
          ? { ketQua: "KHONG_DAT", mucPhuHop: "Chưa phù hợp", nhanXet: c.lyDoTamDungHoacHuy ?? "", xacNhanPhuHuynh: "", luc: c.ngayBatDau }
          : undefined,
  };
}

const SCHEDULE_CONFLICT_CODES = new Set(["LICH_TRUNG", "LICH_TRUNG_DB"]);

/** Trích lỗi 409 ScheduleConflictErrorDto (đúng mã trùng lịch) từ AxiosError nếu có. */
export function extractScheduleConflict(error: unknown): ScheduleConflictErrorDto | null {
  if (!isAxiosError<ScheduleConflictErrorDto>(error)) return null;
  if (error.response?.status !== 409) return null;
  const data = error.response.data;
  if (
    data &&
    typeof data === "object" &&
    "code" in data &&
    typeof data.code === "string" &&
    SCHEDULE_CONFLICT_CODES.has(data.code) &&
    Array.isArray(data.chiTietTrung)
  ) {
    return data;
  }
  return null;
}

/* =============================== Hooks ================================== */

export function useLopApiList() {
  const mockList = useLopList();
  const enabled = !isMockingEnabled;
  const q = useClassesFindAll({ page: 1, pageSize: 100 }, { query: { enabled } });

  const items = useMemo<LopApiRecord[]>(() => {
    if (!enabled) return mockList;
    return (q.data?.items ?? []).map(mapClassSummaryToLop);
  }, [enabled, mockList, q.data]);

  return {
    lop: items,
    total: enabled ? (q.data?.total ?? items.length) : mockList.length,
    isLoading: enabled && q.isLoading,
    error: enabled ? q.error : null,
  };
}

export function useLopDetailByMa(ma: string) {
  const mockLop = useLop(ma);
  const enabled = !isMockingEnabled;

  const searchQ = useClassesFindAll({ search: ma, page: 1, pageSize: 5 }, { query: { enabled } });
  const matched = useMemo(
    () => (searchQ.data?.items ?? []).find((c) => c.ma.toUpperCase() === ma.toUpperCase()) ?? null,
    [searchQ.data, ma],
  );
  const classId = matched?.id ?? 0;

  const detailQ = useClassesFindOne(classId, { query: { enabled: enabled && classId > 0 } });

  const lop = useMemo<LopApiRecord | null>(() => {
    if (!enabled) return mockLop ?? null;
    if (!detailQ.data) return null;
    return mapClassDetailToLop(detailQ.data);
  }, [enabled, mockLop, detailQ.data]);

  const trialSession = useMemo<BuoiHoc | null>(() => {
    if (!enabled || !detailQ.data) return null;
    return mapClassDetailToTrialSession(detailQ.data);
  }, [enabled, detailQ.data]);

  return {
    lop,
    rawDetail: detailQ.data ?? null,
    error: enabled ? searchQ.error ?? detailQ.error : null,
    retry: () => classId > 0 ? detailQ.refetch() : searchQ.refetch(),
    trialSession,
    isLoading: enabled && (searchQ.isLoading || (classId > 0 && detailQ.isLoading)),
  };
}

export function useClassForRequest(yeuCauMa: string, yeuCauId?: number) {
  const mockLop = useLopTheoYeuCau(yeuCauMa);
  const mockHocThu = useHocThu(yeuCauMa);
  const enabled = !isMockingEnabled;

  const listParams =
    typeof yeuCauId === "number" && yeuCauId > 0
      ? { yeuCauId, page: 1, pageSize: 5 }
      : { search: yeuCauMa, page: 1, pageSize: 5 };
  const listQ = useClassesFindAll(listParams, { query: { enabled } });
  const matchedSummary = useMemo(() => {
    if (!enabled) return null;
    const items = listQ.data?.items ?? [];
    return (
      items.find(
        (c) =>
          (yeuCauId && c.yeuCauId === yeuCauId) ||
          c.maYeuCau.toUpperCase() === yeuCauMa.toUpperCase(),
      ) ?? null
    );
  }, [enabled, listQ.data, yeuCauId, yeuCauMa]);

  const classId = matchedSummary?.id ?? 0;
  const detailQ = useClassesFindOne(classId, { query: { enabled: enabled && classId > 0 } });

  const lop = useMemo<LopApiRecord | undefined>(() => {
    if (!enabled) return mockLop;
    if (!detailQ.data) return undefined;
    return mapClassDetailToLop(detailQ.data);
  }, [enabled, mockLop, detailQ.data]);

  const hocThu = useMemo<HocThuApiRecord | undefined>(() => {
    if (!enabled) return mockHocThu;
    if (!detailQ.data) return undefined;
    return mapClassDetailToHocThu(detailQ.data) ?? undefined;
  }, [enabled, mockHocThu, detailQ.data]);

  return {
    lop,
    hocThu,
    rawDetail: detailQ.data ?? null,
    isLoading: enabled && (listQ.isLoading || (classId > 0 && detailQ.isLoading)),
  };
}

export interface ApiConflictContext {
  conflict: ScheduleConflictErrorDto;
  sourceLabel: string;
  backHref: string;
  backLabel: string;
  lopMa?: string;
  giaSuTen?: string;
  createdAt: string;
}

const API_CONFLICT_KEY = "peasyedu.api.conflict.v1";

export function saveApiConflictContext(ctx: Omit<ApiConflictContext, "createdAt">): void {
  if (typeof window === "undefined") return;
  try {
    const payload: ApiConflictContext = { ...ctx, createdAt: new Date().toISOString() };
    window.sessionStorage.setItem(API_CONFLICT_KEY, JSON.stringify(payload));
  } catch {
    /* sessionStorage không khả dụng */
  }
}

export function readApiConflictContext(): ApiConflictContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(API_CONFLICT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ApiConflictContext;
    if (parsed?.conflict && Array.isArray(parsed.conflict.chiTietTrung)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearApiConflictContext(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(API_CONFLICT_KEY);
  } catch {
    /* bỏ qua */
  }
}

const XAC_NHAN_LABEL: Record<TrangThaiXacNhanBuoiHoc, string> = {
  [TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN]: "Chờ PH xác nhận",
  [TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN]: "Đã xác nhận",
  [TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN]: "Đã xác nhận (tự động)",
  [TrangThaiXacNhanBuoiHoc.PHAN_DOI]: "PH phản đối",
};

const BUOI_STATUS_LABEL: Record<TrangThaiBuoiHoc, string> = {
  [TrangThaiBuoiHoc.CHUA_DIEN_RA]: "Chưa diễn ra",
  [TrangThaiBuoiHoc.CHO_XAC_NHAN]: "Chờ điểm danh",
  [TrangThaiBuoiHoc.DA_DIEN_RA]: "Đã diễn ra",
  [TrangThaiBuoiHoc.NGHI_CO_PHEP]: "Nghỉ có phép",
  [TrangThaiBuoiHoc.NGHI_KHONG_PHEP]: "Nghỉ không phép",
  [TrangThaiBuoiHoc.HUY]: "Đã hủy",
};

export function mapApiSessionToBuoiHoc(
  s: SessionSummaryDto,
  lopMa: string,
  so: number,
): BuoiHoc {
  const start = splitIsoDateTimeVN(s.thoiGianBatDau);
  const end = splitIsoDateTimeVN(s.thoiGianKetThuc);
  const trangThai: BuoiHoc["trangThai"] =
    s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA
      ? "DA_HOC"
      : s.trangThai === TrangThaiBuoiHoc.HUY ||
          s.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
          s.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP
        ? "HUY"
        : "SAP_TOI";

  const diemDanh =
    s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA && s.trangThaiXacNhanTongHop
      ? XAC_NHAN_LABEL[s.trangThaiXacNhanTongHop]
      : BUOI_STATUS_LABEL[s.trangThai];

  const loaiPrefix =
    s.loai === LoaiBuoiHoc.HOC_THU
      ? "Buổi học thử"
      : s.loai === LoaiBuoiHoc.HOC_BU
        ? "Buổi học bù"
        : `Buổi học ${s.ma}`;

  return {
    ma: s.ma,
    lopMa,
    so,
    ngay: start.ngay,
    gioBd: start.gio,
    gioKt: end.gio,
    noiDung: s.lyDoNghi ? `${loaiPrefix} (${s.lyDoNghi})` : loaiPrefix,
    diemDanh,
    baoCao: s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ? "DA_GUI" : "KHONG",
    trangThai,
  };
}

export function useClassSessionsByLopId(lopHocId?: number, lopMa = "") {
  const enabled = !isMockingEnabled && typeof lopHocId === "number" && lopHocId > 0;
  const q = useSessionsFindAll(
    { lopHocId, page: 1, pageSize: 100 },
    { query: { enabled } },
  );

  const sessions = useMemo<BuoiHoc[]>(() => {
    if (!enabled || !q.data) return [];
    const ordered = [...q.data.items].sort((a, b) =>
      a.thoiGianBatDau.localeCompare(b.thoiGianBatDau),
    );
    return ordered.map((item, idx) =>
      mapApiSessionToBuoiHoc(item, lopMa || item.lopHoc.ma, idx + 1),
    );
  }, [enabled, q.data, lopMa]);

  return {
    sessions,
    isLoading: enabled && q.isLoading,
    refetch: q.refetch,
  };
}

export function useAcceptedProposalTutors(yeuCauId?: number) {
  const enabled = !isMockingEnabled && typeof yeuCauId === "number" && yeuCauId > 0;
  const q = useMatchingFindRequestProposals(yeuCauId ?? 0, { query: { enabled } });

  const tutors = useMemo<AcceptedProposalTutor[]>(() => {
    if (!enabled || !q.data) return [];
    const list: AcceptedProposalTutor[] = [];
    for (const batch of q.data.dotDeXuat) {
      for (const p of batch.deXuat) {
        if (p.phanHoiGiaSu === "NHAN") {
          list.push({
            giaSuId: p.giaSu.id,
            maGiaSu: p.giaSu.ma,
            hoTen: p.giaSu.hoTen,
            truongDaoTao: p.giaSu.truongDaoTao,
            kinhNghiem: p.giaSu.kinhNghiem ?? "",
            thuLaoDeXuat: 250000,
          });
        }
      }
    }
    return list;
  }, [enabled, q.data]);

  return { tutors, isLoading: enabled && q.isLoading };
}
