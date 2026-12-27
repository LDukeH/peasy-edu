"use client";

import { useMemo } from "react";
import {
  CapHoc,
  HinhThucHoc,
  TrangThaiMonHoc,
  VaiTro,
  type KhungGioMongMuonDto,
  type ParentDetailDto,
  type ParentDto,
  type RequestDetailDto,
  type RequestDto,
  type StudentDetailDto,
  type StudentDto,
  type SubjectDto,
  type UserDto,
} from "@/api/generated/model";
import {
  useParentsFindAll,
  useParentsFindMe,
  useParentsFindOne,
  useRequestsFindAll,
  useRequestsFindOne,
  useStudentsFindAll,
  useStudentsFindOne,
  useSubjectsFindAll,
  useUsersFindAll,
} from "@/api/generated/peasyApi";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import {
  normalizePhone,
  type TrangThaiHoSo,
} from "@/lib/yeu-cau/data";
import {
  useHoSoList,
  useYeuCau,
  useYeuCauList,
  type HoSoRecord,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";

/* ============================== Converters ============================== */

/** Chuẩn hóa SĐT sang định dạng BE (`^0\d{9}$`). */
export function toApiPhone(raw: string): string {
  return normalizePhone(raw);
}

/** Suy ra CapHoc hợp lệ từ chuỗi khối lớp (vd "Lớp 8" → THCS). */
export function inferCapHoc(khoiLop: string): CapHoc {
  const m = khoiLop.match(/(\d+)/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 5) return CapHoc.TIEU_HOC;
    if (n >= 6 && n <= 9) return CapHoc.THCS;
    if (n >= 10 && n <= 12) return CapHoc.THPT;
  }
  const low = khoiLop.toLowerCase();
  if (low.includes("đại học") || low.includes("năm")) return CapHoc.DAI_HOC;
  if (low.includes("đi làm") || low.includes("người lớn")) return CapHoc.NGUOI_DI_LAM;
  return CapHoc.THCS;
}

/**
 * Chuyển chuỗi khung giờ UI ("Thứ 3 18:30–20:00", "CN 09:00-10:30") sang KhungGioMongMuonDto[].
 * Quy ước BE ISO: 1 = Thứ Hai … 6 = Thứ Bảy, 7 = Chủ nhật.
 */
export function parseKhungGioToDto(slots: string[]): KhungGioMongMuonDto[] {
  const out: KhungGioMongMuonDto[] = [];
  for (const s of slots) {
    const clean = s.trim();
    const timeMatch = clean.match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
    if (!timeMatch) continue;
    const pad = (t: string) => {
      const [h, m] = t.split(":");
      return `${h.padStart(2, "0")}:${m}`;
    };
    const gioBatDau = pad(timeMatch[1]);
    const gioKetThuc = pad(timeMatch[2]);

    const dayPart = clean.slice(0, timeMatch.index ?? 0).trim();
    const thuSet = new Set<number>();
    if (/chủ\s*nhật|\bcn\b/i.test(dayPart)) {
      thuSet.add(7);
    }
    for (const thuMatch of dayPart.matchAll(/thứ\s*([\d,\s]+)/gi)) {
      for (const part of thuMatch[1].split(/[\s,]+/)) {
        const d = Number(part.trim());
        if (d >= 2 && d <= 7) thuSet.add(d - 1);
      }
    }
    if (thuSet.size === 0) thuSet.add(2);
    for (const thu of thuSet) {
      out.push({ thu, gioBatDau, gioKetThuc });
    }
  }
  return out;
}

const ISO_THU_LABEL: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

export function formatKhungGioFromDto(slots: KhungGioMongMuonDto[]): string[] {
  return slots.map((s) => `${ISO_THU_LABEL[s.thu] ?? `Thứ ${s.thu + 1}`} ${s.gioBatDau}–${s.gioKetThuc}`);
}

export function parseSoBuoiAndThoiLuong(text: string): { soBuoiMoiTuan: number; thoiLuongPhut: number } {
  const buoi = Number(text.match(/(\d+)\s*buổi/i)?.[1] ?? 2);
  const phut = Number(text.match(/(\d+)\s*phút/i)?.[1] ?? 90);
  return {
    soBuoiMoiTuan: Math.min(7, Math.max(1, Number.isFinite(buoi) ? buoi : 2)),
    thoiLuongPhut: Math.min(1440, Math.max(30, Number.isFinite(phut) ? phut : 90)),
  };
}

export function formatIsoDateVN(iso: string | null | undefined): string {
  if (!iso) return "—";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function parseGradeNumber(khoiLop: string): number {
  const m = khoiLop.match(/(\d+)/);
  return m ? Number(m[1]) : 8;
}

export function findSubjectIdByName(subjects: SubjectDto[], name: string): number | null {
  const norm = name.trim().toLowerCase();
  if (!norm) return subjects[0]?.id ?? null;
  const exact = subjects.find((s) => s.tenMon.toLowerCase() === norm || s.ma.toLowerCase() === norm);
  if (exact) return exact.id;
  const partial = subjects.find((s) => s.tenMon.toLowerCase().includes(norm) || norm.includes(s.tenMon.toLowerCase()));
  return partial?.id ?? subjects[0]?.id ?? null;
}

/* =========================== Extended UI Types ========================== */

export interface HoSoApiRow extends HoSoRecord {
  parentId?: number;
  nguoiThanhToanId?: number | null;
  studentIds?: number[];
  students?: StudentDto[];
}

export interface YeuCauApiRecord extends YeuCauRecord {
  apiId?: number;
  monHocId?: number;
  nguoiThanhToanId?: number;
  hocVienIds?: number[];
  nhanVienPhuTrachId?: number | null;
  capHoc?: CapHoc;
  soBuoiMoiTuan?: number;
  thoiLuongPhut?: number;
  khungGioDto?: KhungGioMongMuonDto[];
}

/* ============================== Mappers ================================= */

function mapParentToHoSoRow(
  p: ParentDto,
  studentsOfParent: StudentDto[],
  activeRequestCount: number,
): HoSoApiRow {
  const firstStudent = studentsOfParent[0];
  const hocVienTen =
    studentsOfParent.length === 0
      ? "Chưa có học viên"
      : studentsOfParent.length === 1
        ? firstStudent.hoTen
        : `${firstStudent.hoTen} (+${studentsOfParent.length - 1})`;
  const trangThai: TrangThaiHoSo = activeRequestCount > 0 ? "DANG_HOC" : "TIEM_NANG";
  return {
    parentId: p.id,
    nguoiThanhToanId: null,
    studentIds: studentsOfParent.map((s) => s.id),
    students: studentsOfParent,
    ma: p.ma,
    hoTen: p.hoTen,
    soDienThoai: p.soDienThoai,
    email: p.email ?? "",
    hocVienTen,
    soHocVien: studentsOfParent.length,
    soLop: activeRequestCount,
    kenh: "Website",
    trangThai,
    hocVien: {
      ma: firstStudent?.ma ?? "—",
      ten: firstStudent?.hoTen ?? "Chưa có học viên",
      ngaySinh: formatIsoDateVN(firstStudent?.ngaySinh),
      lop: firstStudent?.khoiLop ?? "Lớp 8",
      truong: "",
      hocLucDauVao: "",
      quanHe: "Con",
      dongY: true,
      dongYLuc: formatIsoDateVN(p.ngayTao),
      nguoiDongY: `${p.hoTen} · Người đại diện`,
    },
    lopHoc: [],
    lichSu: [],
  };
}

function mapRequestToRecord(
  req: RequestDto | RequestDetailDto,
  ctx: {
    subjectsById: Map<number, SubjectDto>;
    parentsById: Map<number, ParentDto>;
    studentsById: Map<number, StudentDto>;
    usersById: Map<number, UserDto>;
  },
): YeuCauApiRecord {
  const detail = "hocVienIds" in req ? req : null;
  const mon = ctx.subjectsById.get(req.monHocId)?.tenMon ?? `Môn #${req.monHocId}`;
  const firstStudent = detail?.hocVienIds.length
    ? ctx.studentsById.get(detail.hocVienIds[0])
    : undefined;
  const parent = firstStudent?.phuHuynhId
    ? ctx.parentsById.get(firstStudent.phuHuynhId)
    : undefined;
  const staff = req.nhanVienPhuTrachId
    ? ctx.usersById.get(req.nhanVienPhuTrachId)
    : undefined;

  const khungGioDto = detail?.khungGioMongMuon ?? [];
  const khungGio = detail ? formatKhungGioFromDto(khungGioDto) : [];
  const soBuoiMoiTuan = detail?.soBuoiMoiTuan ?? 2;
  const thoiLuongPhut = detail?.thoiLuongPhut ?? 90;
  const nganSach = detail?.nganSachMoiBuoi ?? null;
  const hinhThucStr = req.hinhThuc === HinhThucHoc.ONLINE ? "ONLINE" : "TAI_NHA";
  const diaChi = detail?.diaChi ?? parent?.diaChi ?? "";

  return {
    apiId: req.id,
    monHocId: req.monHocId,
    nguoiThanhToanId: req.nguoiThanhToanId,
    hocVienIds: detail?.hocVienIds ?? [],
    nhanVienPhuTrachId: req.nhanVienPhuTrachId,
    capHoc: req.capHoc,
    soBuoiMoiTuan: detail?.soBuoiMoiTuan,
    thoiLuongPhut: detail?.thoiLuongPhut,
    khungGioDto: detail?.khungGioMongMuon,
    nganSachMoiBuoi: nganSach,
    ma: req.ma,
    phuHuynh: parent?.hoTen ?? `Người thanh toán #${req.nguoiThanhToanId}`,
    phuHuynhMa: parent?.ma ?? `PH${String(req.nguoiThanhToanId).padStart(5, "0")}`,
    soDienThoai: parent?.soDienThoai ?? "—",
    email: parent?.email ?? "",
    hocVien: firstStudent?.hoTen ?? `Học viên (${detail?.hocVienIds.length ?? 1})`,
    hocVienMa: firstStudent?.ma,
    mon,
    lop: parseGradeNumber(req.khoiLop),
    truong: firstStudent?.truong ?? "",
    khuVuc: diaChi || (req.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : "—"),
    diaChi,
    nganSachMin: nganSach ?? 0,
    nganSachMax: nganSach ?? 0,
    trangThai: req.trangThai,
    phuTrach: staff?.hoTen ?? (req.nhanVienPhuTrachId ? `NV #${req.nhanVienPhuTrachId}` : ""),
    ngayTiepNhan: formatIsoDateVN(req.ngayTiepNhan),
    ngayTiepNhanIso: req.ngayTiepNhan?.slice(0, 10),
    ngayMuonBatDauIso: detail?.ngayMuonBatDau ?? undefined,
    hinhThucHoc: hinhThucStr,
    form: {
      capHoc: req.capHoc,
      truong: firstStudent?.truong ?? "",
      lop: req.khoiLop,
      mon,
      monHocId: req.monHocId,
      mucTieu: req.mucTieu,
      mucHienTai: detail?.hocLucHienTai ?? "",
      tieuChiGiaSu: detail?.tieuChiGiaSu ?? "",
      khuVuc: diaChi || (req.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : ""),
      hinhThuc: hinhThucStr,
      soBuoiMoiTuan,
      thoiLuongPhut,
      khungGioSlots: khungGioDto,
      khungGio,
      batDau: detail?.ngayMuonBatDau ?? "",
      nganSachMoiBuoi: nganSach,
      diaChi,
    },
    lyDoHuy: detail?.lyDoHuy ?? undefined,
    lichSuThem: [],
  };
}

/* =============================== Hooks ================================== */

export function useSubjectsCatalog() {
  const enabled = !isMockingEnabled;
  const query = useSubjectsFindAll(
    { trangThai: TrangThaiMonHoc.DANG_SU_DUNG },
    { query: { enabled } },
  );
  return {
    subjects: query.data ?? [],
    isLoading: enabled && query.isLoading,
  };
}

export function useHoSoApiList(options?: { enabled?: boolean }) {
  const mockList = useHoSoList();
  const enabled = !isMockingEnabled && (options?.enabled ?? true);

  const parentsQ = useParentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled } });
  const studentsQ = useStudentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled } });

  const apiRows = useMemo<HoSoApiRow[]>(() => {
    if (!enabled) return mockList;
    const parents = parentsQ.data?.items ?? [];
    const students = studentsQ.data?.items ?? [];
    const studentsByParent = new Map<number, StudentDto[]>();
    for (const s of students) {
      if (s.phuHuynhId == null) continue;
      const arr = studentsByParent.get(s.phuHuynhId) ?? [];
      arr.push(s);
      studentsByParent.set(s.phuHuynhId, arr);
    }
    return parents.map((p) => mapParentToHoSoRow(p, studentsByParent.get(p.id) ?? [], 0));
  }, [enabled, mockList, parentsQ.data, studentsQ.data]);

  return {
    hoSo: apiRows,
    total: enabled ? (parentsQ.data?.total ?? apiRows.length) : mockList.length,
    isLoading: enabled && (parentsQ.isLoading || studentsQ.isLoading),
    error: enabled ? (parentsQ.error ?? studentsQ.error) : null,
  };
}

export function useParentDetailByMa(ma: string) {
  const enabled = !isMockingEnabled;
  const parentsListQ = useParentsFindAll({ q: ma, page: 1, pageSize: 20 }, { query: { enabled } });
  const matchedParent = useMemo(
    () => (parentsListQ.data?.items ?? []).find((p) => p.ma.toUpperCase() === ma.toUpperCase()) ?? null,
    [parentsListQ.data, ma],
  );
  const parentId = matchedParent?.id ?? 0;

  const parentDetailQ = useParentsFindOne(parentId, { query: { enabled: enabled && parentId > 0 } });
  const studentsQ = useStudentsFindAll(
    { phuHuynhId: parentId, page: 1, pageSize: 50 },
    { query: { enabled: enabled && parentId > 0 } },
  );
  const firstStudentId = studentsQ.data?.items?.[0]?.id ?? 0;
  const studentDetailQ = useStudentsFindOne(firstStudentId, {
    query: { enabled: enabled && firstStudentId > 0 },
  });

  const parentDetail: ParentDetailDto | null = parentDetailQ.data ?? null;
  const studentDetail: StudentDetailDto | null = studentDetailQ.data ?? null;
  const students = studentsQ.data?.items ?? [];

  return {
    parentDetail,
    studentDetail,
    students,
    isLoading:
      enabled &&
      (parentsListQ.isLoading ||
        (parentId > 0 && (parentDetailQ.isLoading || studentsQ.isLoading))),
  };
}

export function useRequestsApiList(options?: { isStaff?: boolean }) {
  const { user } = useAuthSession();
  const mockList = useYeuCauList();
  const enabled = !isMockingEnabled;
  const isStaff = options?.isStaff ?? true;
  const canReadUsers = enabled && isStaff && user?.vaiTro === VaiTro.QUAN_LY;

  const reqQ = useRequestsFindAll({ page: 1, pageSize: 100 }, { query: { enabled } });
  const subjectsQ = useSubjectsFindAll(undefined, { query: { enabled } });
  const parentsQ = useParentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled: enabled && isStaff } });
  const studentsQ = useStudentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled: enabled && isStaff } });
  const usersQ = useUsersFindAll({ vaiTro: VaiTro.DIEU_PHOI, page: 1, pageSize: 50 }, { query: { enabled: canReadUsers } });

  const items = useMemo<YeuCauApiRecord[]>(() => {
    if (!enabled) return mockList;
    const subjectsById = new Map((subjectsQ.data ?? []).map((s) => [s.id, s]));
    const parentsById = new Map((parentsQ.data?.items ?? []).map((p) => [p.id, p]));
    const studentsById = new Map((studentsQ.data?.items ?? []).map((s) => [s.id, s]));
    const usersById = new Map((usersQ.data?.items ?? []).map((u) => [u.id, u]));
    return (reqQ.data?.items ?? []).map((r) =>
      mapRequestToRecord(r, { subjectsById, parentsById, studentsById, usersById }),
    );
  }, [enabled, mockList, reqQ.data, subjectsQ.data, parentsQ.data, studentsQ.data, usersQ.data]);

  return {
    yeuCau: items,
    total: enabled ? (reqQ.data?.total ?? items.length) : mockList.length,
    staffList: usersQ.data?.items ?? [],
    isLoading: enabled && reqQ.isLoading,
    error: enabled ? reqQ.error : null,
  };
}

export function useRequestDetailByMa(ma: string, options?: { isStaff?: boolean }) {
  const { user } = useAuthSession();
  const mockRec = useYeuCau(ma);
  const enabled = !isMockingEnabled;
  const isStaff = options?.isStaff ?? true;
  const canReadUsers = enabled && isStaff && user?.vaiTro === VaiTro.QUAN_LY;

  const searchQ = useRequestsFindAll({ q: ma, page: 1, pageSize: 20 }, { query: { enabled } });
  const matched = useMemo(
    () => (searchQ.data?.items ?? []).find((r) => r.ma.toUpperCase() === ma.toUpperCase()) ?? null,
    [searchQ.data, ma],
  );
  const reqId = matched?.id ?? 0;

  const detailQ = useRequestsFindOne(reqId, { query: { enabled: enabled && reqId > 0 } });
  const subjectsQ = useSubjectsFindAll(undefined, { query: { enabled } });
  const parentsQ = useParentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled: enabled && isStaff } });
  const studentsQ = useStudentsFindAll({ page: 1, pageSize: 100 }, { query: { enabled: enabled && isStaff } });
  const usersQ = useUsersFindAll({ vaiTro: VaiTro.DIEU_PHOI, page: 1, pageSize: 50 }, { query: { enabled: canReadUsers } });

  const record = useMemo<YeuCauApiRecord | null>(() => {
    if (!enabled) return mockRec ?? null;
    if (!detailQ.data) return null;
    const subjectsById = new Map((subjectsQ.data ?? []).map((s) => [s.id, s]));
    const parentsById = new Map((parentsQ.data?.items ?? []).map((p) => [p.id, p]));
    const studentsById = new Map((studentsQ.data?.items ?? []).map((s) => [s.id, s]));
    const usersById = new Map((usersQ.data?.items ?? []).map((u) => [u.id, u]));
    return mapRequestToRecord(detailQ.data, { subjectsById, parentsById, studentsById, usersById });
  }, [enabled, mockRec, detailQ.data, subjectsQ.data, parentsQ.data, studentsQ.data, usersQ.data]);

  return {
    record,
    rawDetail: detailQ.data ?? null,
    staffList: usersQ.data?.items ?? [],
    subjects: subjectsQ.data ?? [],
    isLoading: enabled && (searchQ.isLoading || (reqId > 0 && detailQ.isLoading)),
  };
}

export function useFamilyProfile(options?: { enabled?: boolean }) {
  const enabled = !isMockingEnabled && (options?.enabled ?? true);
  const meQ = useParentsFindMe({ query: { enabled } });
  const studentsQ = useStudentsFindAll({ page: 1, pageSize: 50 }, { query: { enabled } });
  return {
    parent: meQ.data ?? null,
    students: studentsQ.data?.items ?? [],
    isLoading: enabled && (meQ.isLoading || studentsQ.isLoading),
  };
}
