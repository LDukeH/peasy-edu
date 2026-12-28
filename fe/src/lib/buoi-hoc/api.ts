"use client";

import { useMemo } from "react";
import type { QueryClient } from "@tanstack/react-query";
import {
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiGhiDanh,
  TrangThaiXacNhanBuoiHoc,
  type ClassDetailDto,
  type ClassSummaryDto,
  type SessionConfirmationItemDto,
  type SessionDetailDto,
  type SessionSummaryDto,
  type SessionsFindAllParams,
} from "@/api/generated/model";
import {
  getBillingFindAllQueryKey,
  getClassesFindAllQueryKey,
  getClassesFindOneQueryKey,
  getPayrollsFindAllQueryKey,
  getSessionsFindAllQueryKey,
  getSessionsFindOneQueryKey,
  useClassesFindAll,
  useClassesFindOne,
  useSessionsFindAll,
  useSessionsFindOne,
} from "@/api/generated/peasyApi";
import { splitIsoDateTimeVN } from "@/lib/lop/api";
import { isMockingEnabled } from "@/mocks/init";
import type { BuoiHocMockRecord } from "./data";
import { useBuoiHocList, useBuoiHocStoreReady } from "./store";

/* ============================== Kiểu dữ liệu ============================== */

export interface BuoiHocApiStudent {
  hocVienId: number;
  ma: string;
  hoTen: string;
  nguoiThanhToanId: number;
  trangThai: TrangThaiDiemDanh;
  ghiChu: string;
  donGiaSnapshot: number | null;
  heSoTinhPhi: number | null;
}

export interface BuoiHocApiRecord extends BuoiHocMockRecord {
  isApiBacked: boolean;
  thoiGianBatDauIso: string;
  thoiGianKetThucIso: string;
  soHocVienCoMat: number;
  soHocVienVang: number;
  students: BuoiHocApiStudent[];
  confirmations: SessionConfirmationItemDto[];
}

/* ============================== Helpers ngày/giờ ============================== */

export function formatIsoDateVN(yyyyMmDd: string): string {
  const m = yyyyMmDd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return yyyyMmDd;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatIsoDateTimeVN(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const { ngay, gio } = splitIsoDateTimeVN(iso);
  if (!ngay) return null;
  return `${formatIsoDateVN(ngay)} · ${gio}`;
}

function calcDurationMinutes(startIso: string, endIso: string, fallback = 90): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return fallback;
  return Math.round((e - s) / 60_000);
}

function shortenName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return fullName.trim() || "—";
  return parts.slice(-2).join(" ");
}

function formatKyHocPhiText(yyyyMmDd: string): string {
  const m = yyyyMmDd.match(/^(\d{4})-(\d{2})-/);
  if (!m) return "";
  return `tháng ${Number(m[2])}/${m[1]}`;
}

/** Tính số giờ còn lại từ mốc `nowMs` đến `thoiGianBatDauIso` (làm tròn 1 chữ số thập phân). */
export function calcHoursUntilSession(startIso: string, nowMs: number): number {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) return 0;
  const diffHours = (startMs - nowMs) / (1000 * 60 * 60);
  return Math.max(0, Math.round(diffHours * 10) / 10);
}

/* =========================== Structured Report Helpers =========================== */

export function parseStructuredReport(detail: {
  noiDungDaDay: string | null;
  nhanXet: string | null;
  baiTap: string | null;
}): {
  mucTieuBuoiHoc: string;
  noiDungDaDay: string;
  tienBoHocVien: string;
  keHoachBuoiTiep: string;
  baiTapDuocGiao: string;
  hanHoanThanhBaiTap: string;
} {
  let mucTieuBuoiHoc = "";
  let noiDungDaDay = detail.noiDungDaDay ?? "";
  const mucTieuMatch = noiDungDaDay.match(/^\[Mục tiêu\]\s*(.+?)(?:\r?\n([\s\S]*))?$/);
  if (mucTieuMatch) {
    mucTieuBuoiHoc = mucTieuMatch[1].trim();
    noiDungDaDay = (mucTieuMatch[2] ?? "").trim();
  }

  let tienBoHocVien = detail.nhanXet ?? "";
  let keHoachBuoiTiep = "";
  const keHoachIdx = tienBoHocVien.indexOf("\n[Kế hoạch buổi tiếp] ");
  if (keHoachIdx >= 0) {
    keHoachBuoiTiep = tienBoHocVien.slice(keHoachIdx + "\n[Kế hoạch buổi tiếp] ".length).trim();
    tienBoHocVien = tienBoHocVien.slice(0, keHoachIdx).trim();
  }

  let baiTapDuocGiao = detail.baiTap ?? "";
  let hanHoanThanhBaiTap = "";
  const hanMatch = baiTapDuocGiao.match(/^([\s\S]+?)\s*\(Hạn:\s*([^)]+)\)$/);
  if (hanMatch) {
    baiTapDuocGiao = hanMatch[1].trim();
    hanHoanThanhBaiTap = hanMatch[2].trim();
  }

  return {
    mucTieuBuoiHoc,
    noiDungDaDay,
    tienBoHocVien,
    keHoachBuoiTiep,
    baiTapDuocGiao,
    hanHoanThanhBaiTap,
  };
}

/* =============================== Mappers ================================== */

function mockToApiRecord(m: BuoiHocMockRecord): BuoiHocApiRecord {
  return {
    ...m,
    isApiBacked: false,
    thoiGianBatDauIso: `${m.ngayIso}T${m.gioBatDau}:00+07:00`,
    thoiGianKetThucIso: `${m.ngayIso}T${m.gioKetThuc}:00+07:00`,
    soHocVienCoMat: m.diemDanh === TrangThaiDiemDanh.CO_MAT ? 1 : 0,
    soHocVienVang:
      m.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP ||
      m.diemDanh === TrangThaiDiemDanh.VANG_KHONG_PHEP
        ? 1
        : 0,
    students: [
      {
        hocVienId: m.hocVienId,
        ma: m.hocVienMa,
        hoTen: m.hocVienTen,
        nguoiThanhToanId: m.nguoiThanhToanId,
        trangThai: m.diemDanh ?? TrangThaiDiemDanh.CO_MAT,
        ghiChu: m.ghiChuDiemDanh,
        donGiaSnapshot: m.donGiaHocPhi,
        heSoTinhPhi: null,
      },
    ],
    confirmations: [],
  };
}

function inferSummaryAttendance(s: SessionSummaryDto): TrangThaiDiemDanh | null {
  if (s.soHocVienCoMat > 0) return TrangThaiDiemDanh.CO_MAT;
  if (s.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP) return TrangThaiDiemDanh.VANG_CO_PHEP;
  if (s.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP) return TrangThaiDiemDanh.VANG_KHONG_PHEP;
  if (s.soHocVienVang > 0) return TrangThaiDiemDanh.VANG_CO_PHEP;
  return null;
}

export function mapSessionSummaryToRecord(
  s: SessionSummaryDto,
  classInfo?: ClassSummaryDto,
  soBuoi = 1,
): BuoiHocApiRecord {
  const start = splitIsoDateTimeVN(s.thoiGianBatDau);
  const end = splitIsoDateTimeVN(s.thoiGianKetThuc);
  const ngayText = formatIsoDateVN(start.ngay);
  const thoiLuongPhut = calcDurationMinutes(
    s.thoiGianBatDau,
    s.thoiGianKetThuc,
    classInfo?.thoiLuongPhut ?? 90,
  );

  const monLop = classInfo
    ? `${classInfo.monHoc.ten} ${classInfo.khoiLop}`
    : s.lopHoc.tenMonHoc;
  const studentLabel = classInfo
    ? classInfo.soHocVienDangHoc > 1
      ? `${classInfo.soHocVienDangHoc} học viên`
      : classInfo.phuHuynh?.hoTen ?? `${classInfo.soHocVienDangHoc} học viên`
    : s.lopHoc.ma;

  return {
    isApiBacked: true,
    thoiGianBatDauIso: s.thoiGianBatDau,
    thoiGianKetThucIso: s.thoiGianKetThuc,
    soHocVienCoMat: s.soHocVienCoMat,
    soHocVienVang: s.soHocVienVang,
    students: [],
    confirmations: [],

    id: s.id,
    ma: s.ma,
    soBuoi,
    lopId: s.lopHoc.id,
    lopMa: s.lopHoc.ma,
    monHoc: s.lopHoc.tenMonHoc,
    monLop,
    hocVienId: 0,
    hocVienMa: "",
    hocVienTen: studentLabel,
    hocVienTenNgan: shortenName(studentLabel),
    nguoiThanhToanId: 0,
    phuHuynhMa: classInfo?.phuHuynh?.ma ?? "",
    phuHuynhTen: classInfo?.phuHuynh?.hoTen ?? "—",
    giaSuId: s.giaSuThucDay.id,
    giaSuMa: s.giaSuThucDay.ma,
    giaSuTen: s.giaSuThucDay.hoTen,
    giaSuTenNgan: shortenName(s.giaSuThucDay.hoTen),
    hinhThuc: s.lopHoc.hinhThuc,
    ngayIso: start.ngay,
    ngayText,
    gioBatDau: start.gio,
    gioKetThuc: end.gio,
    thoiLuongPhut,
    thoiGianThucTeText: `${start.gio}–${end.gio} · ${thoiLuongPhut} phút`,
    donGiaHocPhi: classInfo?.hocPhiMoiBuoi ?? 0,
    thuLaoGiaSu: classInfo?.thuLaoMoiBuoi ?? 0,
    kyHocPhiText: formatKyHocPhiText(start.ngay),
    loai: s.loai,
    trangThaiBuoi: s.trangThai,
    diemDanh: inferSummaryAttendance(s),
    ghiChuDiemDanh: "",

    mucTieuBuoiHoc: "",
    noiDungDaDay: "",
    tienBoHocVien: "",
    keHoachBuoiTiep: "",
    baiTapDuocGiao: "",
    hanHoanThanhBaiTap: "",
    hocLieu: [],
    trangThaiBaoCao: s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ? "DA_GUI" : "CHUA_LUU",
    luuNhapLucText: null,
    baoCaoGuiLucText: null,

    mucTieuHocKy: "—",
    buoiTruocTomTat: "—",
    buoiTiepTheoText: "—",

    benNghi: s.benNghi,
    lyDoNghi: s.lyDoNghi,
    thoiDiemBaoNghiText: formatIsoDateTimeVN(s.thoiDiemBaoNghi),
    ghiChuDoiLichText: null,
    trangThaiXacNhan: s.trangThaiXacNhanTongHop,
    thoiDiemXacNhanText: null,
    noiDungPhanDoi: null,
    lyDoDieuChinhDieuPhoi: null,
    daKhoaTaiChinh: false,
  };
}

export function mergeSessionDetail(
  base: BuoiHocApiRecord,
  detail?: SessionDetailDto,
  classDetail?: ClassDetailDto,
): BuoiHocApiRecord {
  if (!detail && !classDetail) return base;

  const sessionDateIso = base.ngayIso;

  // Lấy tập học viên: ưu tiên detail.diemDanh (đã điểm danh), nếu rỗng lấy từ classDetail.ghiDanh còn hiệu lực
  let students: BuoiHocApiStudent[] = [];
  if (detail && detail.diemDanh.length > 0) {
    students = detail.diemDanh.map((dd) => ({
      hocVienId: dd.hocVien.id,
      ma: dd.hocVien.ma,
      hoTen: dd.hocVien.hoTen,
      nguoiThanhToanId: dd.nguoiThanhToanId,
      trangThai: dd.trangThai,
      ghiChu: dd.ghiChu ?? "",
      donGiaSnapshot: dd.donGiaSnapshot,
      heSoTinhPhi: dd.heSoTinhPhi,
    }));
  } else if (classDetail && classDetail.ghiDanh.length > 0) {
    const activeAtDate = classDetail.ghiDanh.filter((gd) => {
      if (gd.hieuLucTuNgay > sessionDateIso) return false;
      if (gd.hieuLucDenNgay && gd.hieuLucDenNgay < sessionDateIso) return false;
      return true;
    });
    const source =
      activeAtDate.length > 0
        ? activeAtDate
        : classDetail.ghiDanh.filter((gd) => gd.trangThai === TrangThaiGhiDanh.DANG_HOC);
    const finalSource = source.length > 0 ? source : classDetail.ghiDanh;
    students = finalSource.map((gd) => ({
      hocVienId: gd.hocVien.id,
      ma: gd.hocVien.ma,
      hoTen: gd.hocVien.hoTen,
      nguoiThanhToanId: gd.nguoiThanhToanId,
      trangThai: TrangThaiDiemDanh.CO_MAT,
      ghiChu: "",
      donGiaSnapshot: gd.hocPhiMoiBuoi,
      heSoTinhPhi: null,
    }));
  }

  const firstStudent = students[0];
  const confirmations = detail?.xacNhan ?? [];
  const disputedConf = confirmations.find(
    (c) => c.trangThai === TrangThaiXacNhanBuoiHoc.PHAN_DOI,
  );
  const primaryConf = disputedConf ?? confirmations[0];

  const parsedReport = detail
    ? parseStructuredReport({
        noiDungDaDay: detail.noiDungDaDay,
        nhanXet: detail.nhanXet,
        baiTap: detail.baiTap,
      })
    : null;

  const hocVienTen =
    students.length > 1
      ? students.map((s) => s.hoTen).join(", ")
      : firstStudent?.hoTen ?? base.hocVienTen;
  const hocVienTenNgan =
    students.length > 1
      ? `${students.length} học viên`
      : firstStudent
        ? shortenName(firstStudent.hoTen)
        : base.hocVienTenNgan;

  const donGiaHocPhi =
    firstStudent?.donGiaSnapshot ??
    classDetail?.ghiDanh[0]?.hocPhiMoiBuoi ??
    base.donGiaHocPhi;

  const monLop = classDetail
    ? `${classDetail.monHoc.ten} ${classDetail.khoiLop}`
    : base.monLop;

  const hasDetailAttendance = !!detail && detail.diemDanh.length > 0;
  const firstAttendance = hasDetailAttendance ? detail.diemDanh[0] : null;

  return {
    ...base,
    monLop,
    hocVienId: firstStudent?.hocVienId ?? base.hocVienId,
    hocVienMa: firstStudent?.ma ?? base.hocVienMa,
    hocVienTen,
    hocVienTenNgan,
    nguoiThanhToanId:
      disputedConf?.nguoiThanhToan.id ??
      primaryConf?.nguoiThanhToan.id ??
      firstStudent?.nguoiThanhToanId ??
      base.nguoiThanhToanId,
    phuHuynhMa: classDetail?.phuHuynh?.ma ?? base.phuHuynhMa,
    phuHuynhTen:
      primaryConf?.nguoiThanhToan.hoTen ??
      classDetail?.phuHuynh?.hoTen ??
      base.phuHuynhTen,
    donGiaHocPhi,
    thuLaoGiaSu:
      detail?.thuLaoSnapshot ??
      classDetail?.phanCongHienTai?.thuLaoMoiBuoi ??
      base.thuLaoGiaSu,
    trangThaiBuoi: detail?.trangThai ?? base.trangThaiBuoi,
    diemDanh: firstAttendance?.trangThai ?? base.diemDanh,
    ghiChuDiemDanh: firstAttendance?.ghiChu ?? base.ghiChuDiemDanh,
    mucTieuBuoiHoc: parsedReport?.mucTieuBuoiHoc ?? base.mucTieuBuoiHoc,
    noiDungDaDay: parsedReport?.noiDungDaDay ?? base.noiDungDaDay,
    tienBoHocVien: parsedReport?.tienBoHocVien ?? base.tienBoHocVien,
    keHoachBuoiTiep: parsedReport?.keHoachBuoiTiep ?? base.keHoachBuoiTiep,
    baiTapDuocGiao: parsedReport?.baiTapDuocGiao ?? base.baiTapDuocGiao,
    hanHoanThanhBaiTap: parsedReport?.hanHoanThanhBaiTap ?? base.hanHoanThanhBaiTap,
    trangThaiBaoCao:
      detail?.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ? "DA_GUI" : base.trangThaiBaoCao,
    mucTieuHocKy: classDetail?.mucTieu || base.mucTieuHocKy,
    benNghi: detail?.benNghi ?? base.benNghi,
    lyDoNghi: detail?.lyDoNghi ?? base.lyDoNghi,
    thoiDiemBaoNghiText:
      formatIsoDateTimeVN(detail?.thoiDiemBaoNghi) ?? base.thoiDiemBaoNghiText,
    trangThaiXacNhan: detail?.trangThaiXacNhanTongHop ?? base.trangThaiXacNhan,
    thoiDiemXacNhanText:
      formatIsoDateTimeVN(primaryConf?.thoiDiemPhanHoi) ?? base.thoiDiemXacNhanText,
    noiDungPhanDoi: disputedConf?.noiDungPhanDoi ?? primaryConf?.noiDungPhanDoi ?? null,
    lyDoDieuChinhDieuPhoi:
      disputedConf?.lyDoXuLy ?? primaryConf?.lyDoXuLy ?? base.lyDoDieuChinhDieuPhoi,
    daKhoaTaiChinh: detail?.daKhoaTaiChinh ?? base.daKhoaTaiChinh,
    students,
    confirmations,
  };
}

/* =============================== Hooks ================================== */

export function useBuoiHocApiList(params?: SessionsFindAllParams) {
  const mockReady = useBuoiHocStoreReady();
  const mockList = useBuoiHocList();
  const enabled = !isMockingEnabled;

  const sessionsQ = useSessionsFindAll(
    { page: 1, pageSize: 100, ...params },
    { query: { enabled } },
  );
  const classesQ = useClassesFindAll(
    { page: 1, pageSize: 100 },
    { query: { enabled, staleTime: 60_000 } },
  );

  const sessions = useMemo<BuoiHocApiRecord[]>(() => {
    if (!enabled) {
      return mockList.map(mockToApiRecord);
    }
    const items = sessionsQ.data?.items ?? [];
    const classMap = new Map<number, ClassSummaryDto>();
    for (const c of classesQ.data?.items ?? []) {
      classMap.set(c.id, c);
    }

    // Đánh số thứ tự buổi theo từng lớp (tăng dần theo thoiGianBatDau)
    const byClass = new Map<number, SessionSummaryDto[]>();
    for (const s of items) {
      const list = byClass.get(s.lopHoc.id) ?? [];
      list.push(s);
      byClass.set(s.lopHoc.id, list);
    }
    const orderMap = new Map<number, number>();
    for (const list of byClass.values()) {
      list
        .slice()
        .sort((a, b) => a.thoiGianBatDau.localeCompare(b.thoiGianBatDau) || a.id - b.id)
        .forEach((s, idx) => orderMap.set(s.id, idx + 1));
    }

    return items.map((s) =>
      mapSessionSummaryToRecord(s, classMap.get(s.lopHoc.id), orderMap.get(s.id) ?? 1),
    );
  }, [enabled, mockList, sessionsQ.data, classesQ.data]);

  return {
    sessions,
    ready: enabled ? !sessionsQ.isLoading : mockReady,
    isLoading: enabled && (sessionsQ.isLoading || classesQ.isLoading),
    error: enabled ? sessionsQ.error : null,
    refetch: sessionsQ.refetch,
  };
}

export function useBuoiHocApiDetail(base: BuoiHocApiRecord | null | undefined) {
  const enabled = !isMockingEnabled && !!base && base.id > 0;
  const sessionId = base?.id ?? 0;
  const classId = base?.lopId ?? 0;

  const detailQ = useSessionsFindOne(sessionId, {
    query: { enabled: enabled && sessionId > 0 },
  });
  const classQ = useClassesFindOne(classId, {
    query: { enabled: enabled && classId > 0 },
  });

  const session = useMemo<BuoiHocApiRecord | null>(() => {
    if (!base) return null;
    if (!enabled) return base;
    return mergeSessionDetail(base, detailQ.data, classQ.data);
  }, [base, enabled, detailQ.data, classQ.data]);

  return {
    session,
    rawDetail: detailQ.data ?? null,
    rawClass: classQ.data ?? null,
    isLoading: enabled && (detailQ.isLoading || classQ.isLoading),
    error: enabled ? detailQ.error ?? classQ.error : null,
  };
}

/* =========================== Cache Invalidation =========================== */

export async function invalidateSessionRelatedQueries(
  queryClient: QueryClient,
  ids?: { sessionId?: number; classId?: number },
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: getSessionsFindAllQueryKey() }),
    ...(ids?.sessionId
      ? [queryClient.invalidateQueries({ queryKey: getSessionsFindOneQueryKey(ids.sessionId) })]
      : []),
    queryClient.invalidateQueries({ queryKey: getClassesFindAllQueryKey() }),
    ...(ids?.classId
      ? [queryClient.invalidateQueries({ queryKey: getClassesFindOneQueryKey(ids.classId) })]
      : []),
    queryClient.invalidateQueries({ queryKey: getBillingFindAllQueryKey() }),
    queryClient.invalidateQueries({ queryKey: getPayrollsFindAllQueryKey() }),
  ]);
}
