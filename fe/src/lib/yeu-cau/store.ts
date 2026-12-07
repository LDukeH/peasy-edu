/**
 * Tầng dữ liệu trạng thái dùng chung cho nhóm màn "Yêu cầu tìm gia sư" và "Phụ huynh & học viên".
 * Đồng bộ cấu trúc với BE W2-C2 (CreateRequestDto, SubmitRequestDto, UpdateRequestDto, UpdateRequestStatusDto)
 * và các quyết định nghiệp vụ đã chốt (OQ-01, OQ-03, OQ-04, OQ-05).
 */
import { useSyncExternalStore } from "react";
import { CapHoc } from "@/api/generated/model";
import {
  formatAvailabilitySummary,
  slotsToLegacyStrings,
  type KhungGioSlot,
} from "@/components/common/availability-picker";
import {
  HO_SO_ROWS,
  YEU_CAU_ROWS,
  choPhepTacDongYeuCau,
  normalizePhone,
  tenDieuPhoiVien,
  type HoSoPhuHuynhRow,
  type TrangThaiHoSo,
  type TrangThaiYeuCau,
  type YeuCauChiTiet,
  type YeuCauChiTietNguon,
} from "./data";
import { DANH_SACH_GIA_SU, tongDiem } from "./tutors";

/* ================================ Hằng số ================================ */

export const TAI_KHOAN_GIA_DINH = {
  ma: "PH00042",
  ten: "Trần Thu Hà",
  soDienThoai: "090 123 4567",
  email: "ha.tran@email.com",
} as const;

export const DIEU_PHOI_HIEN_TAI = {
  id: 2,
  ten: "Phạm Ngọc Linh",
  ngan: "Ngọc Linh",
} as const;

export const DIEU_PHOI_VIEN_LIST = [
  { id: 2, short: "Ngọc Linh", fullName: "Phạm Ngọc Linh" },
  { id: 3, short: "Hồng Nhung", fullName: "Nguyễn Hồng Nhung" },
] as const;

export const KENH_TIEP_NHAN = [
  "Hotline",
  "Zalo",
  "Facebook",
  "Website",
  "Giới thiệu",
  "Tại trung tâm",
] as const;

/* ================================== Kiểu ================================== */

export interface YeuCauForm {
  capHoc: CapHoc;
  truong: string;
  lop: string; // "Lớp 8"
  mon: string;
  monHocId?: number;
  mucTieu: string;
  mucHienTai: string;
  tieuChiGiaSu: string;
  khuVuc: string;
  hinhThuc: "TAI_NHA" | "ONLINE";
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  khungGioSlots: KhungGioSlot[];
  /** Chuỗi legacy tương thích với bộ lọc ghép gia sư (tutors.ts) */
  khungGio: string[];
  batDau: string; // YYYY-MM-DD
  nganSachMoiBuoi: number | null;
  diaChi: string;
}

export interface LichSuItem {
  title: string;
  note: string;
}

export interface DeXuatGiaSu {
  tutorIds: string[];
  loiNhan: string;
  trangThai: "NHAP" | "DA_GUI";
  capNhatLuc: string;
}

export interface HoSoDeXuatMock {
  id: number;
  ma: string;
  dot: number;
  thuTu: number;
  tutorId: string;
  diemPhuHop: number;
  phanHoiPhuHuynh: "CHUA_PHAN_HOI" | "CHON" | "TU_CHOI";
  lyDoPhuHuynh: string | null;
  phanHoiGiaSu: "CHUA_PHAN_HOI" | "NHAN" | "TU_CHOI" | "QUA_HAN";
  lyDoGiaSu: string | null;
  loiNhanGiaSu?: string | null;
  hanPhanHoiGiaSu: string | null;
  chonLucText?: string | null;
  phanHoiLucText?: string | null;
}

export interface DotDeXuatMock {
  dot: number;
  thoiDiemGuiText: string;
  nguoiGui: string;
  loiNhan: string;
  deXuat: HoSoDeXuatMock[];
}

export interface YeuCauRecord extends YeuCauChiTietNguon {
  hocVienMa?: string;
  guiLucText?: string;
  form?: YeuCauForm;
  lichSuThem: LichSuItem[];
  deXuat?: DeXuatGiaSu;
  dotDeXuat?: DotDeXuatMock[];
  lyDoHuy?: string;
}

export interface HocVienRecord {
  ma: string;
  ten: string;
  ngaySinh: string;
  lop: string;
  truong: string;
  hocLucDauVao: string;
  quanHe: string;
  dongY: boolean;
  dongYLuc: string;
  nguoiDongY: string;
}

export interface LopHocRecord {
  ma: string;
  monKhoi: string;
  giaSu: string;
  lich: string;
  trangThai: string;
}

export interface HoSoRecord extends HoSoPhuHuynhRow {
  email: string;
  hocVien: HocVienRecord;
  lopHoc: LopHocRecord[];
  lichSu: LichSuItem[];
}

export interface State {
  yeuCau: YeuCauRecord[];
  hoSo: HoSoRecord[];
}

/* ============================== Định dạng giờ ============================== */

const pad = (n: number) => String(n).padStart(2, "0");
export const fmtDate = (d: Date) =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export const fmtTime = (d: Date) =>
  `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtDateTime = (d: Date) => `${fmtDate(d)} ${fmtTime(d)}`;

export function fmtIsoDate(iso: string | undefined | null): string {
  if (!iso) return "Chưa chọn";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function quanCuaKhuVuc(khuVuc: string): string {
  const parts = khuVuc
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const candidate = parts[parts.length - 1]!.toLowerCase().includes("hcm")
      ? parts[parts.length - 2]!
      : parts[parts.length - 1]!;
    return candidate;
  }
  return parts[0] ?? "";
}

/** Khớp tên người dùng đang đăng nhập với tên rút gọn điều phối viên trên bản ghi */
export function khopNguoiPhuTrach(
  userHoTen: string | undefined | null,
  phuTrachShort: string,
): boolean {
  if (!phuTrachShort) return false;
  if (!userHoTen) return phuTrachShort === DIEU_PHOI_HIEN_TAI.ngan;
  const normalizedUser = userHoTen.trim().toLowerCase();
  const fullMapped = tenDieuPhoiVien(phuTrachShort).toLowerCase();
  return (
    normalizedUser === fullMapped ||
    normalizedUser.endsWith(phuTrachShort.trim().toLowerCase())
  );
}

export function tenNganTuHoTen(hoTen: string | undefined | null): string {
  if (!hoTen) return DIEU_PHOI_HIEN_TAI.ngan;
  const parts = hoTen.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
  return hoTen.trim();
}

/* ================================ Dữ liệu mẫu ================================ */

const FORM_YC01024: YeuCauForm = {
  capHoc: CapHoc.THCS,
  truong: "THCS Đống Đa",
  lop: "Lớp 8",
  mon: "Toán",
  monHocId: 1,
  mucTieu:
    "Nam hiểu bài trên lớp nhưng còn nhầm dấu và thiếu tự tin khi giải phương trình. Củng cố đại số, đạt từ 8 điểm cuối học kỳ I.",
  mucHienTai: "Điểm Toán gần nhất: 6,5 / 10",
  tieuChiGiaSu:
    "Chuyên ngành Toán hoặc Sư phạm Toán, kiên nhẫn, có kinh nghiệm dạy THCS từ 2 năm",
  khuVuc: "Bình Thạnh",
  hinhThuc: "TAI_NHA",
  soBuoiMoiTuan: 2,
  thoiLuongPhut: 90,
  khungGioSlots: [
    { thu: 2, gioBatDau: "18:30", gioKetThuc: "20:00" },
    { thu: 4, gioBatDau: "18:30", gioKetThuc: "20:00" },
  ],
  khungGio: ["Thứ 3 18:30–20:00", "Thứ 5 18:30–20:00"],
  batDau: "2026-11-03",
  nganSachMoiBuoi: 280000,
  diaChi: "25/4 Nguyễn Xí, Phường 25, Bình Thạnh, TP.HCM",
};

const FORM_YC01041: YeuCauForm = {
  ...FORM_YC01024,
  truong: "THCS Đống Đa",
  lop: "Lớp 8",
  mon: "Toán",
  mucTieu: "Củng cố đại số từng bước, rèn kỹ năng trình bày và giảm nhầm dấu trong các bài kiểm tra.",
  mucHienTai: "Điểm gần nhất 6,5 / 10",
  khuVuc: "Phường 25, Bình Thạnh, TP.HCM",
  hinhThuc: "TAI_NHA",
  khungGio: ["Thứ 3 18:30–20:00", "Thứ 5 18:30–20:00"],
  batDau: "2026-11-03",
  nganSachMoiBuoi: 300000,
  diaChi: "12 Nguyễn Văn Đậu, Phường 25, Bình Thạnh, TP.HCM",
};

const FORM_YC01042: YeuCauForm = {
  ...FORM_YC01024,
  truong: "THCS Lê Văn Tám",
  lop: "Lớp 7",
  mon: "Toán",
  mucTieu: "Học viên cần củng cố số hữu tỉ và rèn cách trình bày. Mục tiêu đạt từ 8 điểm kiểm tra học kỳ.",
  mucHienTai: "6,5 / 10 · Căn bản chưa chắc",
  khuVuc: "Phường 25, Bình Thạnh, TP.HCM",
  hinhThuc: "TAI_NHA",
  khungGioSlots: [
    { thu: 1, gioBatDau: "18:30", gioKetThuc: "20:00" },
    { thu: 5, gioBatDau: "18:30", gioKetThuc: "20:00" },
  ],
  khungGio: ["Thứ 2 18:30–20:00", "Thứ 6 18:30–20:00"],
  batDau: "2026-12-10",
  nganSachMoiBuoi: 260000,
  diaChi: "48/6 D2, Phường 25, Bình Thạnh, TP.HCM",
};

let mockProposalSeq = 100;
function nextProposalId(): number {
  mockProposalSeq += 1;
  return mockProposalSeq;
}

function buildDotDeXuat(
  maYc: string,
  dot: number,
  tutorIds: string[],
  loiNhan: string,
  nguoiGui: string,
  thoiDiemGuiText: string,
  presetSelectedTutorId?: string,
  presetTutorStatus?: "CHUA_PHAN_HOI" | "NHAN" | "TU_CHOI" | "QUA_HAN",
): DotDeXuatMock {
  return {
    dot,
    thoiDiemGuiText,
    nguoiGui,
    loiNhan,
    deXuat: tutorIds.map((tid, idx) => {
      const g = DANH_SACH_GIA_SU.find((item) => item.id === tid);
      const isSelected = presetSelectedTutorId === tid;
      return {
        id: nextProposalId(),
        ma: `${maYc}-D${dot}-${idx + 1}`,
        dot,
        thuTu: idx + 1,
        tutorId: tid,
        diemPhuHop: g ? tongDiem(g) : 80,
        phanHoiPhuHuynh: isSelected ? "CHON" : "CHUA_PHAN_HOI",
        lyDoPhuHuynh: null,
        phanHoiGiaSu: isSelected ? (presetTutorStatus ?? "CHUA_PHAN_HOI") : "CHUA_PHAN_HOI",
        lyDoGiaSu: null,
        loiNhanGiaSu: isSelected && presetTutorStatus === "NHAN"
          ? "Tôi đồng ý lịch học thử và mức thù lao. Sẽ chuẩn bị bài đánh giá ngắn cho học viên."
          : null,
        hanPhanHoiGiaSu: isSelected ? "28/12/2026 · 17:00" : null,
        chonLucText: isSelected ? "27/11/2026 · 15:40" : null,
        phanHoiLucText: isSelected && presetTutorStatus === "NHAN" ? "27/11/2026 · 16:10" : null,
      };
    }),
  };
}

function seedYeuCau(): YeuCauRecord[] {
  const base: YeuCauRecord[] = YEU_CAU_ROWS.map((r) => {
    if (r.ma === "YC01024") {
      return { ...r, hocVienMa: "HV00042", guiLucText: "26/10/2026 · 09:10", form: FORM_YC01024, lichSuThem: [] };
    }
    if (r.ma === "YC01023") {
      const dot1 = buildDotDeXuat(
        "YC01023",
        1,
        ["GS-001", "GS-003"],
        "Cô Minh Anh phù hợp với mục tiêu lấy lại nền tảng Tiếng Anh & phương pháp học bài bản.",
        "Hồng Nhung",
        "26/10/2026 · 10:12",
        "GS-001",
        "NHAN",
      );
      return {
        ...r,
        guiLucText: "25/10/2026 · 14:20",
        lichSuThem: [],
        deXuat: { tutorIds: ["GS-001", "GS-003"], loiNhan: dot1.loiNhan, trangThai: "DA_GUI", capNhatLuc: dot1.thoiDiemGuiText },
        dotDeXuat: [dot1],
      };
    }
    if (r.ma === "YC01021") {
      const dot1 = buildDotDeXuat(
        "YC01021",
        1,
        ["GS-007", "GS-003"],
        "Đã lọc 2 gia sư có kinh nghiệm học sinh tiểu học, kiên nhẫn.",
        "Hồng Nhung",
        "25/10/2026 · 09:30",
      );
      return {
        ...r,
        guiLucText: "24/10/2026 · 16:00",
        lichSuThem: [],
        deXuat: { tutorIds: ["GS-007", "GS-003"], loiNhan: dot1.loiNhan, trangThai: "DA_GUI", capNhatLuc: dot1.thoiDiemGuiText },
        dotDeXuat: [dot1],
      };
    }
    if (r.ma === "YC01017") {
      return {
        ...r,
        lyDoHuy: "Gia đình thay đổi lịch sinh hoạt học kỳ I nên tạm hoãn tìm gia sư",
        lichSuThem: [],
      };
    }
    return { ...r, lichSuThem: [] };
  });

  const yc01041Dot = buildDotDeXuat(
    "YC01041",
    1,
    ["GS-001", "GS-002", "GS-003"],
    "Cô Minh Anh có nhiều kinh nghiệm củng cố đại số THCS và cách hướng dẫn từng bước, phù hợp với mục tiêu giúp Nam tự tin hơn.",
    "Phạm Ngọc Linh",
    "27/10/2026 · 10:12",
  );
  const yc01041: YeuCauRecord = {
    ma: "YC01041",
    phuHuynh: "Trần Thu Hà",
    phuHuynhMa: "PH00042",
    soDienThoai: "090 123 4567",
    email: "ha.tran@email.com",
    hocVien: "Lê Hoàng Nam",
    hocVienMa: "HV00042",
    mon: "Toán",
    lop: 8,
    truong: "THCS Đống Đa",
    khuVuc: "Bình Thạnh",
    diaChi: "Phường 25, Bình Thạnh, TP.HCM",
    nganSachMoiBuoi: FORM_YC01041.nganSachMoiBuoi,
    nganSachMin: 230000,
    nganSachMax: 300000,
    trangThai: "DA_DE_XUAT",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "27/10/2026",
    guiLucText: "27/10/2026 · 09:10",
    form: FORM_YC01041,
    lichSuThem: [
      { title: "Gửi 3 đề xuất gia sư", note: "Phạm Ngọc Linh: Nguyễn Minh Anh, Trần Quốc Bảo, Lê Thảo Vy · 27/10/2026 · 10:12" },
    ],
    deXuat: {
      tutorIds: ["GS-001", "GS-002", "GS-003"],
      loiNhan: yc01041Dot.loiNhan,
      trangThai: "DA_GUI",
      capNhatLuc: "27/10/2026 · 10:12",
    },
    dotDeXuat: [yc01041Dot],
  };

  const yc01042Dot = buildDotDeXuat(
    "YC01042",
    1,
    ["GS-001", "GS-003"],
    "Học viên cần củng cố số hữu tỉ và rèn cách trình bày. Cần kiểm tra xung đột lịch trước khi nhận.",
    "Phạm Ngọc Linh",
    "27/11/2026 · 10:12",
    "GS-001",
    "CHUA_PHAN_HOI",
  );
  const yc01042: YeuCauRecord = {
    ma: "YC01042",
    phuHuynh: "Phạm Minh Tuấn",
    phuHuynhMa: "PH00050",
    soDienThoai: "090 877 1234",
    email: "tuan.pham@email.com",
    hocVien: "Phạm Gia Huy",
    mon: "Toán",
    lop: 7,
    truong: "THCS Lê Văn Tám",
    khuVuc: "Bình Thạnh",
    diaChi: "Phường 25, Bình Thạnh, TP.HCM",
    nganSachMoiBuoi: FORM_YC01042.nganSachMoiBuoi,
    nganSachMin: 200000,
    nganSachMax: 260000,
    trangThai: "DA_DE_XUAT",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "26/11/2026",
    guiLucText: "26/11/2026 · 08:45",
    form: FORM_YC01042,
    lichSuThem: [
      { title: "Phụ huynh đã chọn Nguyễn Minh Anh", note: "Đã gửi lời mời dạy học thử cho gia sư · 27/11/2026 · 15:40" },
    ],
    deXuat: {
      tutorIds: ["GS-001", "GS-003"],
      loiNhan: yc01042Dot.loiNhan,
      trangThai: "DA_GUI",
      capNhatLuc: "27/11/2026 · 10:12",
    },
    dotDeXuat: [yc01042Dot],
  };

  return [yc01041, yc01042, ...base];
}

function seedHoSo(): HoSoRecord[] {
  return HO_SO_ROWS.map((r) => {
    const yc = YEU_CAU_ROWS.find((y) => y.phuHuynhMa === r.ma);
    const hvMa = `HV${r.ma.slice(2)}`;
    const rec: HoSoRecord = {
      ...r,
      email: yc?.email ?? `${r.ma.toLowerCase()}@email.com`,
      hocVien: {
        ma: hvMa,
        ten: r.hocVienTen,
        ngaySinh: "15/05/2012",
        lop: yc ? `Lớp ${yc.lop}` : "Lớp 8",
        truong: yc?.truong ?? "Đang cập nhật",
        hocLucDauVao: "Khá",
        quanHe: "Con",
        dongY: true,
        dongYLuc: "20/10/2026 09:00",
        nguoiDongY: `${r.hoTen} (Người đại diện)`,
      },
      lopHoc: [],
      lichSu: [
        {
          title: "20/10/2026 09:00",
          note: `Tạo hồ sơ phụ huynh ${r.ma} và học viên ${hvMa}`,
        },
      ],
    };
    if (r.ma === "PH00042") {
      rec.hocVien = {
        ma: "HV00042",
        ten: "Lê Hoàng Nam",
        ngaySinh: "12/04/2013",
        lop: "Lớp 8",
        truong: "THCS Đống Đa",
        hocLucDauVao: "6,5 / 10",
        quanHe: "Con",
        dongY: true,
        dongYLuc: "26/10/2026 09:15",
        nguoiDongY: "Trần Thu Hà (Người đại diện)",
      };
      rec.lopHoc = [
        {
          ma: "LP00824",
          monKhoi: "Toán — Lớp 8",
          giaSu: "Nguyễn Minh Anh",
          lich: "Thứ 3, 5 (18:30–20:00)",
          trangThai: "Đang học",
        },
        {
          ma: "LP00816",
          monKhoi: "Tiếng Anh — Lớp 8",
          giaSu: "Phạm Khánh Linh",
          lich: "Thứ 2, 6 (18:00–19:30)",
          trangThai: "Đang học",
        },
      ];
      rec.lichSu = [
        {
          title: "03/11/2026 08:30",
          note: "Phạm Ngọc Linh: ghi nhận lớp LP00824 và LP00816",
        },
        {
          title: "30/10/2026 10:20",
          note: "Phạm Ngọc Linh: bổ sung học lực đầu vào 6,5 / 10",
        },
        {
          title: "26/10/2026 09:15",
          note: "Trần Thu Hà: xác nhận đồng ý xử lý dữ liệu cá nhân",
        },
        {
          title: "26/10/2026 09:10",
          note: "Phạm Ngọc Linh: tạo hồ sơ học viên HV00042",
        },
      ];
    }
    return rec;
  });
}

const SEED: State = { yeuCau: seedYeuCau(), hoSo: seedHoSo() };

/* ================================ Store lõi ================================ */

const KEY = "peasyedu.mock.v2";
let state: State = SEED;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { v?: number; state?: State };
      if (parsed?.v === 2 && parsed.state?.yeuCau && parsed.state?.hoSo) {
        const existingMas = new Set(parsed.state.yeuCau.map((y) => y.ma));
        const missingSeeds = SEED.yeuCau.filter((s) => !existingMas.has(s.ma));
        const mergedYeuCau = [
          ...missingSeeds,
          ...parsed.state.yeuCau.map((item) => {
            if (!item.dotDeXuat) {
              const seedItem = SEED.yeuCau.find((s) => s.ma === item.ma);
              if (seedItem?.dotDeXuat && item.trangThai === seedItem.trangThai) {
                return { ...item, dotDeXuat: seedItem.dotDeXuat, deXuat: item.deXuat ?? seedItem.deXuat };
              }
            }
            return item;
          }),
        ];
        state = { yeuCau: mergedYeuCau, hoSo: parsed.state.hoSo };
        for (const request of mergedYeuCau) {
          for (const batch of request.dotDeXuat ?? []) {
            for (const proposal of batch.deXuat) {
              mockProposalSeq = Math.max(mockProposalSeq, proposal.id);
            }
          }
        }
      }
    }
  } catch {
    /* localStorage unavailable */
  }
}

function commit(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v: 2, state }));
  } catch {
    /* ignore */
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

export function resetMockData() {
  commit(SEED);
}

/* ================================== Hook đọc ================================== */

export function useMockState(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
const noopSubscribe = () => () => {};
export function useStoreReady(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
export const useYeuCauList = () => useMockState().yeuCau;
export const useYeuCau = (ma: string) =>
  useMockState().yeuCau.find((r) => r.ma === ma);
export const useHoSoList = () => useMockState().hoSo;
export const useHoSo = (ma: string) =>
  useMockState().hoSo.find((r) => r.ma === ma);
export const useNextYeuCauMa = () =>
  nextMa(
    useMockState().yeuCau.map((r) => r.ma),
    "YC",
  );

/* ================================ Tiện ích ================================ */

function nextMa(codes: string[], prefix: string): string {
  const max = codes.reduce(
    (m, c) => Math.max(m, Number(c.slice(prefix.length)) || 0),
    0,
  );
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

export function timHoSoTheoSdt(
  phone: string,
  s: State = state,
): HoSoRecord | undefined {
  const d = normalizePhone(phone);
  if (d.length < 9) return undefined;
  return s.hoSo.find((h) => normalizePhone(h.soDienThoai) === d);
}

/** Trả về số lượng thực tế theo từng trạng thái (không cộng số giả định để tránh trang rỗng ISS-013) */
export function demYeuCauTheoTab(
  list: YeuCauRecord[],
  key: "ALL" | TrangThaiYeuCau,
): number {
  return key === "ALL"
    ? list.length
    : list.filter((r) => r.trangThai === key).length;
}

export function demHoSoTheoTab(
  list: HoSoRecord[],
  key: "ALL" | TrangThaiHoSo,
): number {
  return key === "ALL"
    ? list.length
    : list.filter((r) => r.trangThai === key).length;
}

function patchYeuCau(ma: string, fn: (r: YeuCauRecord) => YeuCauRecord) {
  commit({
    ...state,
    yeuCau: state.yeuCau.map((r) => (r.ma === ma ? fn(r) : r)),
  });
}
const them = (r: YeuCauRecord, title: string, note: string): YeuCauRecord => ({
  ...r,
  lichSuThem: [{ title, note }, ...r.lichSuThem],
});

/* ================================ Hồ sơ PH/HV ================================ */

export interface TaoHoSoInput {
  hoTen: string;
  soDienThoai: string;
  email: string;
  kenh: string;
  hocVien: {
    ten: string;
    ngaySinh?: string;
    lop: string;
    truong: string;
    quanHe?: string;
  };
  dongY: boolean;
  nguoiTao: string;
}
export type TaoHoSoResult =
  | { ok: true; record: HoSoRecord }
  | { ok: false; error: "TRUNG_SDT"; existing: HoSoRecord };

export function taoHoSo(input: TaoHoSoInput): TaoHoSoResult {
  ensureLoaded();
  const existing = timHoSoTheoSdt(input.soDienThoai);
  if (existing) return { ok: false, error: "TRUNG_SDT", existing };
  const now = new Date();
  const ma = nextMa(
    state.hoSo.map((h) => h.ma),
    "PH",
  );
  const hvMa = `HV${ma.slice(2)}`;
  const stamp = fmtDateTime(now);
  const rec: HoSoRecord = {
    ma,
    hoTen: input.hoTen.trim(),
    hocVienTen: input.hocVien.ten.trim(),
    soDienThoai: input.soDienThoai.trim(),
    soHocVien: 1,
    soLop: 0,
    kenh: input.kenh,
    trangThai: "TIEM_NANG",
    email: input.email.trim(),
    hocVien: {
      ma: hvMa,
      ten: input.hocVien.ten.trim(),
      ngaySinh: input.hocVien.ngaySinh
        ? fmtIsoDate(input.hocVien.ngaySinh)
        : "Chưa cập nhật",
      lop: input.hocVien.lop || "Chưa cập nhật",
      truong: input.hocVien.truong.trim() || "Chưa cập nhật",
      hocLucDauVao: "Chưa cập nhật",
      quanHe: input.hocVien.quanHe || "Con",
      dongY: input.dongY,
      dongYLuc: input.dongY ? stamp : "",
      nguoiDongY: input.dongY ? `${input.hoTen.trim()} (Người đại diện)` : "",
    },
    lopHoc: [],
    lichSu: [
      {
        title: stamp,
        note: `${input.nguoiTao}: tạo hồ sơ phụ huynh ${ma} và học viên ${hvMa}`,
      },
    ],
  };
  commit({ ...state, hoSo: [rec, ...state.hoSo] });
  return { ok: true, record: rec };
}

export function capNhatHoSo(
  ma: string,
  fn: (r: HoSoRecord) => HoSoRecord,
  ghiLog?: string,
  nguoiCapNhat: string = DIEU_PHOI_HIEN_TAI.ten,
) {
  ensureLoaded();
  const now = new Date();
  commit({
    ...state,
    hoSo: state.hoSo.map((r) => {
      if (r.ma !== ma) return r;
      const next = fn(r);
      return ghiLog
        ? {
            ...next,
            lichSu: [
              { title: fmtDateTime(now), note: `${nguoiCapNhat}: ${ghiLog}` },
              ...next.lichSu,
            ],
          }
        : next;
    }),
  });
}

/* ================================ Yêu cầu ================================ */

export interface TaoYeuCauInput {
  nguon: "GIA_DINH" | "DIEU_PHOI" | "PUBLIC";
  phuHuynhMa?: string;
  phuHuynhMoi?: {
    hoTen: string;
    soDienThoai: string;
    email: string;
    ngaySinhHocVien?: string;
    quanHe?: string;
  };
  hocVien: string;
  /** Chỉ truyền khi nguon === "DIEU_PHOI" (ISS-023: PHU_HUYNH không gửi kenhTiepNhan) */
  kenh?: string;
  /** Tên rút gọn điều phối viên phụ trách nếu tạo bởi điều phối; rỗng nếu gửi từ Gia đình/Public */
  phuTrachShort?: string;
  form: YeuCauForm;
  nguoiTao: string;
}

export type TaoYeuCauResult =
  | { ok: true; record: YeuCauRecord }
  | { ok: false; error: "TRUNG_SDT"; existing: HoSoRecord }
  | { ok: false; error: "KHONG_TIM_THAY_PH" };

export function taoYeuCau(input: TaoYeuCauInput): TaoYeuCauResult {
  ensureLoaded();
  const { form } = input;
  let hoSo: HoSoRecord | undefined;
  if (input.phuHuynhMoi) {
    const res = taoHoSo({
      hoTen: input.phuHuynhMoi.hoTen,
      soDienThoai: input.phuHuynhMoi.soDienThoai,
      email: input.phuHuynhMoi.email,
      kenh: input.nguon === "DIEU_PHOI" ? (input.kenh ?? "Hotline") : "Website",
      hocVien: {
        ten: input.hocVien,
        ngaySinh: input.phuHuynhMoi.ngaySinhHocVien,
        lop: form.lop,
        truong: form.truong,
        quanHe: input.phuHuynhMoi.quanHe,
      },
      dongY: true,
      nguoiTao: input.nguoiTao,
    });
    if (!res.ok) return res;
    hoSo = res.record;
  } else if (input.phuHuynhMa) {
    hoSo = state.hoSo.find((h) => h.ma === input.phuHuynhMa);
  }
  if (!hoSo) return { ok: false, error: "KHONG_TIM_THAY_PH" };

  const now = new Date();
  const stamp = fmtDateTime(now);
  const ma = nextMa(
    state.yeuCau.map((r) => r.ma),
    "YC",
  );
  const lopNum = Number(form.lop.replace(/\D/g, "")) || 0;
  const taiNha = form.hinhThuc === "TAI_NHA";
  const kenhDisplay =
    input.nguon === "DIEU_PHOI"
      ? `${input.kenh ?? "Hotline"} (Điều phối tạo hộ)`
      : input.nguon === "PUBLIC"
        ? "Website công khai"
        : "Cổng gia đình";

  const legacyKhungGio =
    form.khungGioSlots.length > 0
      ? slotsToLegacyStrings(form.khungGioSlots)
      : form.khungGio;

  const detail: Partial<YeuCauChiTiet> = {
    lichMongMuon: formatAvailabilitySummary(form.khungGioSlots),
    mucTieu: form.mucTieu,
    mucHienTai: form.mucHienTai || "Chưa cập nhật",
    tieuChiGiaSu: form.tieuChiGiaSu || "Chưa có yêu cầu riêng",
    soBuoiMoiTuan: form.soBuoiMoiTuan,
    thoiLuongPhut: form.thoiLuongPhut,
    ngayBatDau: fmtIsoDate(form.batDau),
    hinhThucLabel: taiNha ? "Tại nhà" : "Trực tuyến",
    hanDeXuat: input.phuTrachShort ? "Trong 24 giờ làm việc" : "Chờ nhận phụ trách",
    lichSu: [],
  };

  const budgetVal = form.nganSachMoiBuoi;
  const normalizedForm: YeuCauForm = {
    ...form,
    khungGio: legacyKhungGio,
  };

  const rec: YeuCauRecord = {
    ma,
    phuHuynh: hoSo.hoTen,
    phuHuynhMa: hoSo.ma,
    soDienThoai: hoSo.soDienThoai,
    email: hoSo.email,
    hocVien: input.hocVien.trim(),
    mon: form.mon,
    lop: lopNum,
    truong: form.truong,
    khuVuc: taiNha ? quanCuaKhuVuc(form.khuVuc || form.diaChi) : "Trực tuyến",
    diaChi: taiNha ? form.diaChi || form.khuVuc : "",
    nganSachMoiBuoi: budgetVal,
    nganSachMin: budgetVal ?? 0,
    nganSachMax: budgetVal ?? 0,
    trangThai: "MOI",
    phuTrach: input.nguon === "DIEU_PHOI" ? (input.phuTrachShort ?? DIEU_PHOI_HIEN_TAI.ngan) : "",
    ngayTiepNhan: fmtDate(now),
    ngayTiepNhanIso: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    ngayMuonBatDauIso: form.batDau || undefined,
    hinhThucHoc: form.hinhThuc,
    hocVienMa:
      hoSo.hocVien.ten.trim().toLowerCase() === input.hocVien.trim().toLowerCase()
        ? hoSo.hocVien.ma
        : undefined,
    guiLucText: stamp,
    kenhTiepNhan: kenhDisplay,
    form: normalizedForm,
    detail,
    lichSuThem: [
      {
        title: input.nguon === "DIEU_PHOI" ? "Tạo yêu cầu hộ phụ huynh" : "Tiếp nhận yêu cầu",
        note:
          input.nguon === "DIEU_PHOI"
            ? `${input.nguoiTao} tạo qua ${input.kenh ?? "Hotline"} — ${stamp}`
            : `${hoSo.hoTen} gửi yêu cầu — ${stamp}`,
      },
    ],
  };

  commit({ ...state, yeuCau: [rec, ...state.yeuCau] });
  return { ok: true, record: rec };
}

/** Bước 1: MOI → DA_TU_VAN */
export function ghiNhanDaTuVan(ma: string, by: string) {
  patchYeuCau(ma, (r) =>
    r.trangThai !== "MOI"
      ? r
      : them(
          { ...r, trangThai: "DA_TU_VAN" },
          "Đã tư vấn phụ huynh",
          `${by} đã liên hệ tư vấn phụ huynh — ${fmtDateTime(new Date())}`,
        ),
  );
}

/** Bước 2: DA_TU_VAN → DANG_TIM_GS */
export function xacNhanNhuCau(ma: string, by: string) {
  patchYeuCau(ma, (r) =>
    r.trangThai !== "DA_TU_VAN"
      ? r
      : them(
          { ...r, trangThai: "DANG_TIM_GS" },
          "Xác nhận nhu cầu",
          `${by} xác nhận nhu cầu, bắt đầu tìm gia sư — ${fmtDateTime(new Date())}`,
        ),
  );
}

/**
 * OQ-01 (Confirmed): Khi yêu cầu chưa có người phụ trách (phuTrach === ""),
 * bất kỳ DIEU_PHOI nào cũng được nhận phụ trách.
 */
export function nhanPhuTrach(ma: string, toShort: string, byFullName: string) {
  patchYeuCau(ma, (r) => {
    if (r.phuTrach || !choPhepTacDongYeuCau(r.trangThai)) return r;
    return them(
      { ...r, phuTrach: toShort },
      "Nhận phụ trách yêu cầu",
      `${byFullName} nhận phụ trách — ${fmtDateTime(new Date())}`,
    );
  });
}

/**
 * OQ-01 (Confirmed): Chỉ người đang phụ trách mới được bàn giao sang điều phối khác,
 * bắt buộc nhập lyDo (1–500 ký tự).
 */
export function banGiaoPhuTrach(
  ma: string,
  toShort: string,
  lyDo: string,
  byFullName: string,
) {
  const cleanReason = lyDo.trim().slice(0, 500);
  if (!cleanReason) return;
  patchYeuCau(ma, (r) => {
    if (!choPhepTacDongYeuCau(r.trangThai)) return r;
    const fromName = tenDieuPhoiVien(r.phuTrach);
    const toName = tenDieuPhoiVien(toShort);
    return them(
      { ...r, phuTrach: toShort },
      "Bàn giao người phụ trách",
      `${byFullName} bàn giao từ ${fromName} sang ${toName}. Lý do: ${cleanReason} — ${fmtDateTime(new Date())}`,
    );
  });
}

/** Lưu nháp danh sách đề xuất */
export function luuDeXuatNhap(ma: string, tutorIds: string[], loiNhan: string) {
  patchYeuCau(ma, (r) => ({
    ...r,
    deXuat: {
      tutorIds,
      loiNhan,
      trangThai: "NHAP",
      capNhatLuc: fmtDateTime(new Date()),
    },
  }));
}

/** Gửi đề xuất tối đa 3 gia sư */
export function guiDeXuat(
  ma: string,
  tutorIds: string[],
  tenGiaSu: string[],
  loiNhan: string,
  by: string,
) {
  const stamp = fmtDateTime(new Date());
  patchYeuCau(ma, (r) => {
    const prevBatches = r.dotDeXuat ?? [];
    const nextDotNum = prevBatches.length ? Math.max(...prevBatches.map((b) => b.dot)) + 1 : 1;
    const newBatch = buildDotDeXuat(ma, nextDotNum, tutorIds, loiNhan, by, stamp);
    return them(
      {
        ...r,
        trangThai: "DA_DE_XUAT",
        deXuat: { tutorIds, loiNhan, trangThai: "DA_GUI", capNhatLuc: stamp },
        dotDeXuat: [newBatch, ...prevBatches],
      },
      `Gửi ${tutorIds.length} đề xuất gia sư (Đợt ${nextDotNum})`,
      `${by}: ${tenGiaSu.join(", ")} · ${stamp}`,
    );
  });
}

function isBatchExhausted(batch: DotDeXuatMock): boolean {
  return batch.deXuat.every(
    (d) =>
      d.phanHoiPhuHuynh === "TU_CHOI" ||
      (d.phanHoiPhuHuynh === "CHON" && (d.phanHoiGiaSu === "TU_CHOI" || d.phanHoiGiaSu === "QUA_HAN")),
  );
}

/**
 * Phụ huynh chọn hoặc từ chối một hồ sơ trong đợt mới nhất (A02 · So sánh ba gia sư).
 * → BE: POST /api/proposals/:id/parent-response
 */
export function phanHoiDeXuatPhuHuynh(
  maYeuCau: string,
  proposalId: number,
  phanHoi: "CHON" | "TU_CHOI",
  lyDo?: string,
) {
  const now = new Date();
  const stamp = fmtDateTime(now);
  const han = fmtDateTime(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  patchYeuCau(maYeuCau, (r) => {
    const batches = r.dotDeXuat ?? [];
    if (batches.length === 0) return r;
    const [latest, ...rest] = batches;
    let chosenTutorName = "";
    const updatedItems = latest.deXuat.map((item) => {
      if (item.id !== proposalId) return item;
      const g = DANH_SACH_GIA_SU.find((t) => t.id === item.tutorId);
      chosenTutorName = g?.ten ?? item.tutorId;
      if (phanHoi === "CHON") {
        return {
          ...item,
          phanHoiPhuHuynh: "CHON" as const,
          lyDoPhuHuynh: null,
          phanHoiGiaSu: "CHUA_PHAN_HOI" as const,
          hanPhanHoiGiaSu: han,
          chonLucText: stamp,
        };
      }
      return {
        ...item,
        phanHoiPhuHuynh: "TU_CHOI" as const,
        lyDoPhuHuynh: lyDo?.trim() || "Chưa phù hợp",
      };
    });
    const nextLatest: DotDeXuatMock = { ...latest, deXuat: updatedItems };
    const exhausted = phanHoi === "TU_CHOI" && isBatchExhausted(nextLatest);
    const nextStatus: TrangThaiYeuCau = exhausted ? "DANG_TIM_GS" : r.trangThai;
    return them(
      { ...r, trangThai: nextStatus, dotDeXuat: [nextLatest, ...rest] },
      phanHoi === "CHON" ? `Phụ huynh chọn ${chosenTutorName}` : `Phụ huynh từ chối ${chosenTutorName}`,
      phanHoi === "CHON"
        ? `Gửi lời mời cho ${chosenTutorName} (hạn ${han}) · ${stamp}`
        : `${lyDo?.trim() || "Chưa phù hợp"}${exhausted ? " · Đã hết hồ sơ, quay về Đang tìm gia sư" : ""} · ${stamp}`,
    );
  });
}

/**
 * Phụ huynh từ chối tất cả các hồ sơ chưa phản hồi trong đợt hiện tại để yêu cầu đợt mới.
 */
export function tuChoiTatCaDeXuatPhuHuynh(maYeuCau: string, lyDo: string) {
  const stamp = fmtDateTime(new Date());
  const reason = lyDo.trim() || "Gia đình muốn xem thêm hồ sơ phù hợp hơn";
  patchYeuCau(maYeuCau, (r) => {
    const batches = r.dotDeXuat ?? [];
    if (batches.length === 0) return r;
    const [latest, ...rest] = batches;
    const updatedItems = latest.deXuat.map((item) =>
      item.phanHoiPhuHuynh === "CHUA_PHAN_HOI"
        ? { ...item, phanHoiPhuHuynh: "TU_CHOI" as const, lyDoPhuHuynh: reason }
        : item,
    );
    const nextLatest: DotDeXuatMock = { ...latest, deXuat: updatedItems };
    const exhausted = isBatchExhausted(nextLatest);
    return them(
      {
        ...r,
        trangThai: exhausted ? "DANG_TIM_GS" : r.trangThai,
        dotDeXuat: [nextLatest, ...rest],
      },
      "Phụ huynh yêu cầu đề xuất đợt khác",
      `${reason} · ${stamp}`,
    );
  });
}

/**
 * Gia sư nhận hoặc từ chối lời mời dạy học thử (A03 · Chi tiết lời mời).
 * → BE: POST /api/proposals/:id/tutor-response
 */
export function phanHoiLoiMoiGiaSu(
  proposalId: number,
  phanHoi: "NHAN" | "TU_CHOI",
  lyDo?: string,
  loiNhanGiaSu?: string,
) {
  const stamp = fmtDateTime(new Date());
  const targetReq = state.yeuCau.find((r) =>
    r.dotDeXuat?.some((b) => b.deXuat.some((d) => d.id === proposalId)),
  );
  if (!targetReq) return;

  patchYeuCau(targetReq.ma, (r) => {
    const batches = r.dotDeXuat ?? [];
    let tutorName = "";
    const nextBatches = batches.map((b) => ({
      ...b,
      deXuat: b.deXuat.map((d) => {
        if (d.id !== proposalId) return d;
        const g = DANH_SACH_GIA_SU.find((t) => t.id === d.tutorId);
        tutorName = g?.ten ?? d.tutorId;
        return {
          ...d,
          phanHoiGiaSu: phanHoi,
          lyDoGiaSu: phanHoi === "TU_CHOI" ? lyDo?.trim() || "Không phù hợp lịch" : null,
          loiNhanGiaSu: phanHoi === "NHAN" ? (loiNhanGiaSu?.trim() || null) : null,
          phanHoiLucText: stamp,
        };
      }),
    }));

    const latest = nextBatches[0];
    const exhausted = phanHoi === "TU_CHOI" && latest ? isBatchExhausted(latest) : false;
    const nextStatus: TrangThaiYeuCau =
      phanHoi === "NHAN" ? "DANG_HOC_THU" : exhausted ? "DANG_TIM_GS" : r.trangThai;

    return them(
      { ...r, trangThai: nextStatus, dotDeXuat: nextBatches },
      phanHoi === "NHAN" ? `${tutorName} đã đồng ý học thử` : `${tutorName} đã từ chối lời mời`,
      phanHoi === "NHAN"
        ? `Yêu cầu chuyển sang Đang học thử · ${stamp}`
        : `${lyDo?.trim() || "Từ chối"}${exhausted ? " · Đã hết hồ sơ trong đợt, quay về Đang tìm gia sư" : ""} · ${stamp}`,
    );
  });
}

export interface MockLoiMoiItem {
  proposal: HoSoDeXuatMock;
  batch: DotDeXuatMock;
  yeuCau: YeuCauRecord;
}

export function useLoiMoiGiaSuList(tutorId = "GS-001"): MockLoiMoiItem[] {
  const yeuCauList = useYeuCauList();
  const list: MockLoiMoiItem[] = [];
  for (const yc of yeuCauList) {
    for (const batch of yc.dotDeXuat ?? []) {
      for (const proposal of batch.deXuat) {
        if (proposal.phanHoiPhuHuynh === "CHON" && proposal.tutorId === tutorId) {
          list.push({ proposal, batch, yeuCau: yc });
        }
      }
    }
  }
  return list.sort((a, b) => {
    const aPending = a.proposal.phanHoiGiaSu === "CHUA_PHAN_HOI" ? 0 : 1;
    const bPending = b.proposal.phanHoiGiaSu === "CHUA_PHAN_HOI" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return b.proposal.id - a.proposal.id;
  });
}

export function useLoiMoiGiaSu(proposalId: number, tutorId = "GS-001"): MockLoiMoiItem | undefined {
  return useLoiMoiGiaSuList(tutorId).find((item) => item.proposal.id === proposalId);
}

export function ghiNhanKhongTimDuoc(ma: string, lyDo: string, by: string) {
  patchYeuCau(ma, (r) =>
    them(
      r,
      "Chưa tìm được gia sư phù hợp",
      `${by}: ${lyDo.trim() || "Không có ghi chú thêm"} — ${fmtDateTime(new Date())}`,
    ),
  );
}

export function chuyenTrangThai(
  ma: string,
  trangThai: TrangThaiYeuCau,
  title: string,
  note: string,
) {
  patchYeuCau(ma, (r) =>
    them(
      { ...r, trangThai },
      title,
      `${note} — ${fmtDateTime(new Date())}`,
    ),
  );
}

/** PATCH /requests/:id/status { trangThai: "HUY", lyDoHuy } — chỉ hợp lệ ở MOI | DA_TU_VAN | DANG_TIM_GS */
export function huyYeuCau(ma: string, lyDoHuy: string, by: string) {
  const lyDo = lyDoHuy.trim().slice(0, 500);
  if (!lyDo) return;
  patchYeuCau(ma, (r) => {
    if (!choPhepTacDongYeuCau(r.trangThai)) return r;
    return them(
      { ...r, trangThai: "HUY", lyDoHuy: lyDo },
      "Hủy yêu cầu",
      `${by}: ${lyDo} — ${fmtDateTime(new Date())}`,
    );
  });
}
