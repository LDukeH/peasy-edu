/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * MSW cố định cho module Tài chính (chỉ dùng khi NEXT_PUBLIC_API_MOCKING="true").
 * Ghi đè các mock ngẫu nhiên (faker) trong peasyApi.msw.ts để: đăng nhập ra đúng vai trò,
 * dữ liệu phiếu/thù lao khớp Figma, và các thao tác (phát hành, ghi nhận thu, chốt, chi trả…) chạy được.
 * Dữ liệu nằm trong bộ nhớ → tải lại trang là về trạng thái ban đầu.
 */
import { http, HttpResponse } from "msw";
import type {
  InvoiceClassLineDto,
  InvoiceDetailDto,
  PaymentDto,
  PayrollDetailDto,
  PayrollSessionLineDto,
  UserDto,
} from "@/api/generated/model";

type Role = "QUAN_LY" | "DIEU_PHOI" | "PHU_HUYNH" | "GIA_SU";
export const MOCK_ROLE_KEY = "peasy.mock.role";

const USERS: Record<Role, UserDto> = {
  QUAN_LY: u(3, "Đặng Hồng Nhung", "0908000103", "QUAN_LY", "KT00003"),
  DIEU_PHOI: u(2, "Phạm Ngọc Linh", "0908000102", "DIEU_PHOI", "DP00002"),
  PHU_HUYNH: u(5, "Trần Thu Hà", "0901234567", "PHU_HUYNH", "PH00042"),
  GIA_SU: u(4, "Nguyễn Minh Anh", "0908000104", "GIA_SU", "GS00018"),
};
function u(id: number, hoTen: string, sdt: string, vaiTro: Role, ma: string): UserDto {
  return {
    id,
    tenDangNhap: sdt,
    hoTen,
    email: null,
    soDienThoai: sdt,
    vaiTro,
    trangThai: "HOAT_DONG",
    maDoiTuong: ma,
    lanDangNhapCuoi: null,
    ngayTao: "2026-01-01T00:00:00.000Z",
  } as UserDto;
}
const KE_TOAN = { id: 3, ma: "KT00003", hoTen: "Đặng Hồng Nhung" };

function role(): Role {
  try {
    if (
      window.location.pathname === "/dieu-phoi/lop/LP00815/doi-gia-su" &&
      new URLSearchParams(window.location.search).get("demo") === "doi-gia-su"
    ) return "DIEU_PHOI";
    const r = window.localStorage.getItem(MOCK_ROLE_KEY) as Role | null;
    if (r && r in USERS) return r;
  } catch {
    /* ignore */
  }
  return "QUAN_LY";
}
const setRole = (r: Role) => {
  try {
    window.localStorage.setItem(MOCK_ROLE_KEY, r);
  } catch {
    /* ignore */
  }
};
const err = (statusCode: number, message: string) =>
  HttpResponse.json({ statusCode, message, error: statusCode === 404 ? "Not Found" : "Unprocessable Entity" }, { status: statusCode });
const nowIso = () => new Date().toISOString();

/* ------------------------------ Dữ liệu mẫu ----------------------------- */

const PAYERS = {
  ha: { id: 5, loai: "PHU_HUYNH", ma: "PH00042", hoTen: "Trần Thu Hà", soDienThoai: "0901234567" },
  mai: { id: 11, loai: "PHU_HUYNH", ma: "PH00051", hoTen: "Nguyễn Ngọc Mai", soDienThoai: "0912000001" },
  tung: { id: 12, loai: "PHU_HUYNH", ma: "PH00052", hoTen: "Võ Thanh Tùng", soDienThoai: "0912000002" },
  chi: { id: 13, loai: "PHU_HUYNH", ma: "PH00053", hoTen: "Đặng Kim Chi", soDienThoai: "0912000003" },
  an: { id: 14, loai: "PHU_HUYNH", ma: "PH00054", hoTen: "Phạm Hoài An", soDienThoai: null },
  phuc: { id: 15, loai: "PHU_HUYNH", ma: "PH00055", hoTen: "Lê Hồng Phúc", soDienThoai: "0912000005" },
  tam: { id: 16, loai: "PHU_HUYNH", ma: "PH00056", hoTen: "Lê Minh Tâm", soDienThoai: "0912000006" },
  van: { id: 17, loai: "PHU_HUYNH", ma: "PH00057", hoTen: "Nguyễn Thanh Vân", soDienThoai: "0912000007" },
  lan: { id: 18, loai: "PHU_HUYNH", ma: "PH00058", hoTen: "Phạm Ngọc Lan", soDienThoai: "0912000008" },
} as const;
type PayerKey = keyof typeof PAYERS;

interface LineSpec {
  lop: [number, string, string];
  hv: [number, string, string];
  soBuoi: number;
  donGia: number;
}
const TOAN: LineSpec = { lop: [824, "LP00824", "Toán 8"], hv: [1, "HV00001", "Lê Hoàng Nam"], soBuoi: 8, donGia: 250_000 };
const ANH: LineSpec = { lop: [816, "LP00816", "Tiếng Anh 8"], hv: [1, "HV00001", "Lê Hoàng Nam"], soBuoi: 7, donGia: 240_000 };
const gen = (lop: [number, string, string], hv: [number, string, string], n: number, g: number): LineSpec => ({ lop, hv, soBuoi: n, donGia: g });

const NGAY_HOC = ["03", "05", "10", "12", "17", "19", "24", "26"];
let seq = 1000;
function buoiRef(ky: string, ngay: string, lopId: number) {
  const id = ++seq;
  return {
    id,
    ma: `BH${String(id).padStart(6, "0")}`,
    thoiGianBatDau: `${ky}-${ngay}T11:00:00.000Z`, // 18:00 giờ VN
    thoiGianKetThuc: `${ky}-${ngay}T12:30:00.000Z`,
    loai: "THUONG",
    trangThai: "DA_DIEN_RA",
    _lop: lopId,
  };
}
function taoDong(ky: string, s: LineSpec): InvoiceClassLineDto {
  const buoi = Array.from({ length: s.soBuoi }, (_, i) => {
    const b = buoiRef(ky, NGAY_HOC[i % 8]!, s.lop[0]);
    return {
      chiTietId: ++seq,
      diemDanhId: ++seq,
      buoiHoc: { id: b.id, ma: b.ma, thoiGianBatDau: b.thoiGianBatDau, thoiGianKetThuc: b.thoiGianKetThuc, loai: b.loai, trangThai: b.trangThai },
      trangThaiDiemDanh: "CO_MAT",
      donGiaSnapshot: s.donGia,
      heSoTinhPhi: 100,
      thanhTien: s.donGia,
    };
  });
  return {
    lopHoc: { id: s.lop[0], ma: s.lop[1], tenMonHoc: s.lop[2] },
    hocVien: { id: s.hv[0], ma: s.hv[1], hoTen: s.hv[2] },
    soBuoiCoMat: s.soBuoi,
    soBuoiVangKhongPhep: 0,
    soBuoiKhongTinhPhi: 0,
    donGia: s.donGia,
    thanhTien: s.soBuoi * s.donGia,
    buoi,
  } as InvoiceClassLineDto;
}

interface Inv {
  id: number;
  ma: string;
  ky: string;
  payer: PayerKey;
  trangThai: InvoiceDetailDto["trangThai"];
  ngayLap: string;
  han: string;
  phatHanh: string | null;
  lines: LineSpec[];
  dieuChinh: number | null;
  lyDoDieuChinh: string | null;
  lyDoHuy: string | null;
}
const invs: Inv[] = [
  { id: 1, ma: "HP-2611-0124", ky: "2026-11", payer: "ha", trangThai: "DA_PHAT_HANH", ngayLap: "2026-12-01", han: "2026-12-31", phatHanh: "2026-12-03T03:00:00.000Z", lines: [TOAN, ANH], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 2, ma: "HP-2611-0123", ky: "2026-11", payer: "mai", trangThai: "DA_THANH_TOAN", ngayLap: "2026-12-01", han: "2026-12-31", phatHanh: "2026-12-03T03:00:00.000Z", lines: [gen([801, "LP00801", "Toán 9"], [2, "HV00002", "Nguyễn Bảo An"], 8, 230_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 3, ma: "HP-2611-0122", ky: "2026-11", payer: "tung", trangThai: "THANH_TOAN_MOT_PHAN", ngayLap: "2026-12-01", han: "2026-12-31", phatHanh: "2026-12-03T03:00:00.000Z", lines: [gen([814, "LP00814", "Vật lý 10"], [3, "HV00003", "Võ Minh Khang"], 8, 300_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 4, ma: "HP-2610-0087", ky: "2026-10", payer: "chi", trangThai: "QUA_HAN", ngayLap: "2026-11-01", han: "2026-11-10", phatHanh: "2026-11-03T03:00:00.000Z", lines: [gen([790, "LP00790", "Hóa học 9"], [4, "HV00004", "Đặng Gia Bảo"], 6, 300_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 5, ma: "HP-2611-0120", ky: "2026-11", payer: "an", trangThai: "NHAP", ngayLap: "2026-12-01", han: "2026-12-10", phatHanh: null, lines: [gen([813, "LP00813", "Toán 7"], [5, "HV00005", "Phạm Minh Thư"], 8, 250_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 6, ma: "HP-2611-0119", ky: "2026-11", payer: "phuc", trangThai: "DA_THANH_TOAN", ngayLap: "2026-12-01", han: "2026-12-31", phatHanh: "2026-12-03T03:00:00.000Z", lines: [gen([805, "LP00805", "Tiếng Anh 6"], [6, "HV00006", "Lê Phúc Hải"], 8, 320_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 7, ma: "HP-2610-0092", ky: "2026-10", payer: "tam", trangThai: "QUA_HAN", ngayLap: "2026-11-01", han: "2026-11-15", phatHanh: "2026-11-03T03:00:00.000Z", lines: [gen([771, "LP00771", "Toán 8"], [7, "HV00007", "Lê Minh Quân"], 10, 350_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 8, ma: "HP-2610-0091", ky: "2026-10", payer: "van", trangThai: "QUA_HAN", ngayLap: "2026-11-01", han: "2026-11-20", phatHanh: "2026-11-03T03:00:00.000Z", lines: [gen([758, "LP00758", "Ngữ văn 8"], [8, "HV00008", "Nguyễn Vân Khánh"], 8, 250_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 9, ma: "HP-2609-0066", ky: "2026-09", payer: "lan", trangThai: "QUA_HAN", ngayLap: "2026-10-01", han: "2026-10-20", phatHanh: "2026-10-03T03:00:00.000Z", lines: [gen([740, "LP00740", "Toán 6"], [9, "HV00009", "Phạm Lan Anh"], 10, 380_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
  { id: 10, ma: "HP-2610-0124", ky: "2026-10", payer: "ha", trangThai: "DA_THANH_TOAN", ngayLap: "2026-11-01", han: "2026-11-10", phatHanh: "2026-11-03T03:00:00.000Z", lines: [gen([824, "LP00824", "Toán 8"], [1, "HV00001", "Lê Hoàng Nam"], 8, 250_000), gen([816, "LP00816", "Tiếng Anh 8"], [1, "HV00001", "Lê Hoàng Nam"], 8, 200_000)], dieuChinh: null, lyDoDieuChinh: null, lyDoHuy: null },
];
const lineCache = new Map<number, InvoiceClassLineDto[]>();
const dongCua = (i: Inv) => {
  if (!lineCache.has(i.id)) lineCache.set(i.id, i.lines.map((l) => taoDong(i.ky, l)));
  return lineCache.get(i.id)!;
};

interface Pay extends PaymentDto {
  _inv: number;
}
let payId = 120;
const pays: Pay[] = [];
const addPay = (inv: number, soTien: number, ngay: string, pt: "TIEN_MAT" | "CHUYEN_KHOAN", gd: string | null, huy: string | null = null, ma?: string) => {
  const i = invs.find((x) => x.id === inv)!;
  const id = ++payId;
  pays.push({
    id,
    ma: ma ?? `PT${String(id).padStart(5, "0")}`,
    soTien,
    ngayThanhToan: ngay,
    phuongThuc: pt,
    maGiaoDich: gd,
    trangThai: huy ? "DA_HUY" : "HOP_LE",
    lyDoHuy: huy,
    nguoiGhiNhan: KE_TOAN,
    phieuHocPhi: { id: i.id, ma: i.ma, kyThang: i.ky },
    nguoiThanhToan: PAYERS[i.payer] as unknown as PaymentDto["nguoiThanhToan"],
    _inv: inv,
  } as Pay);
};
const tongCua = (i: Inv) => dongCua(i).reduce((t, d) => t + d.thanhTien, 0);
const tongTien = (i: Inv) => Math.max(0, tongCua(i) + (i.dieuChinh ?? 0));
const daThu = (i: Inv) => pays.filter((p) => p._inv === i.id && p.trangThai === "HOP_LE").reduce((t, p) => t + p.soTien, 0);
// Phiếu thu mẫu
addPay(2, 1_840_000, "2026-12-05", "CHUYEN_KHOAN", "VCB051226001");
addPay(3, 1_000_000, "2026-12-05", "CHUYEN_KHOAN", "VCB051226002");
addPay(6, 2_560_000, "2026-12-06", "TIEN_MAT", null);
addPay(10, 3_600_000, "2026-11-05", "CHUYEN_KHOAN", "VCB051126042", null, "PT-2611-0042");
addPay(7, 500_000, "2026-11-25", "CHUYEN_KHOAN", "VCB251126010", "Ghi nhận nhầm giao dịch", "PT00120");
addPay(7, 1_000_000, "2026-11-25", "CHUYEN_KHOAN", "VCB251126011", null, "PT00121");
// Cập nhật tổng cho phiếu thanh toán đủ để khớp số phiếu thu mẫu
function tinhTrangThai(i: Inv): Inv["trangThai"] {
  if (i.trangThai === "NHAP" || i.trangThai === "DA_HUY") return i.trangThai;
  const conNo = tongTien(i) - daThu(i);
  if (conNo <= 0) return "DA_THANH_TOAN";
  if (i.trangThai === "QUA_HAN") return "QUA_HAN";
  return daThu(i) > 0 ? "THANH_TOAN_MOT_PHAN" : "DA_PHAT_HANH";
}
invs.forEach((i) => {
  i.trangThai = tinhTrangThai(i);
});

const tomTat = (i: Inv) => {
  const tong = tongTien(i);
  const da = daThu(i);
  return {
    id: i.id,
    ma: i.ma,
    kyThang: i.ky,
    nguoiThanhToan: PAYERS[i.payer],
    tongTien: tong,
    daThanhToan: da,
    conNo: i.trangThai === "DA_HUY" ? 0 : Math.max(0, tong - da),
    trangThai: i.trangThai,
    ngayLap: `${i.ngayLap}T03:00:00.000Z`,
    hanThanhToan: i.han,
    thoiDiemPhatHanh: i.phatHanh,
  };
};
const chiTietPhieu = (i: Inv): InvoiceDetailDto =>
  ({
    ...tomTat(i),
    nguoiLap: KE_TOAN,
    tongThanhTienLop: tongCua(i),
    dieuChinh: i.dieuChinh,
    lyDoDieuChinh: i.lyDoDieuChinh,
    thoiDiemHuy: i.trangThai === "DA_HUY" ? nowIso() : null,
    lyDoHuy: i.lyDoHuy,
    chiTiet: dongCua(i),
    phieuThu: pays
      .filter((p) => p._inv === i.id)
      .map(({ nguoiThanhToan: _a, phieuHocPhi: _b, _inv, ...p }) => p),
  }) as unknown as InvoiceDetailDto;

/* -------------------------------- Thù lao -------------------------------- */

interface Bang {
  id: number;
  ma: string;
  ky: string;
  gs: { id: number; ma: string; hoTen: string };
  soBuoi: number;
  tong: number;
  dieuChinh: number | null;
  lyDo: string | null;
  khauTru: number | null;
  trangThai: PayrollDetailDto["trangThai"];
  ngayChi: string | null;
  maGd: string | null;
}
const GS = (id: number, ma: string, hoTen: string) => ({ id, ma, hoTen });
const bangs: Bang[] = [
  { id: 1, ma: "TL-2611-0018", ky: "2026-11", gs: GS(4, "GS00018", "Nguyễn Minh Anh"), soBuoi: 32, tong: 6_400_000, dieuChinh: null, lyDo: null, khauTru: null, trangThai: "DA_CHOT", ngayChi: null, maGd: null },
  { id: 2, ma: "TL-2611-0019", ky: "2026-11", gs: GS(21, "GS00021", "Trần Quốc Bảo"), soBuoi: 28, tong: 6_440_000, dieuChinh: null, lyDo: null, khauTru: null, trangThai: "DA_CHOT", ngayChi: null, maGd: null },
  { id: 3, ma: "TL-2611-0020", ky: "2026-11", gs: GS(22, "GS00022", "Lê Thảo Vy"), soBuoi: 24, tong: 4_320_000, dieuChinh: 100_000, lyDo: "Thưởng chuyên cần", khauTru: null, trangThai: "NHAP", ngayChi: null, maGd: null },
  { id: 4, ma: "TL-2611-0021", ky: "2026-11", gs: GS(23, "GS00023", "Phạm Khánh Linh"), soBuoi: 30, tong: 5_700_000, dieuChinh: null, lyDo: null, khauTru: null, trangThai: "DA_CHOT", ngayChi: null, maGd: null },
  { id: 5, ma: "TL-2610-0018", ky: "2026-10", gs: GS(4, "GS00018", "Nguyễn Minh Anh"), soBuoi: 30, tong: 6_000_000, dieuChinh: null, lyDo: null, khauTru: null, trangThai: "DA_CHI_TRA", ngayChi: "2026-11-15", maGd: "VCB151126001" },
  { id: 6, ma: "TL-2609-0018", ky: "2026-09", gs: GS(4, "GS00018", "Nguyễn Minh Anh"), soBuoi: 28, tong: 5_600_000, dieuChinh: null, lyDo: null, khauTru: null, trangThai: "DA_CHI_TRA", ngayChi: "2026-10-15", maGd: "VCB151026001" },
];
const thucNhan = (b: Bang) => Math.max(0, b.tong + (b.dieuChinh ?? 0) - (b.khauTru ?? 0));
const bangTomTat = (b: Bang) => ({
  id: b.id, ma: b.ma, kyThang: b.ky, giaSu: b.gs, soBuoiDaDay: b.soBuoi, soBuoiHvNghiKhongPhep: 0,
  tongThuLao: b.tong, dieuChinh: b.dieuChinh, khauTru: b.khauTru, thucNhan: thucNhan(b),
  trangThai: b.trangThai, ngayChi: b.ngayChi,
});
const CLASSES: [number, string, string][] = [[824, "LP00824", "Toán 8"], [792, "LP00792", "Toán 9"], [771, "LP00771", "Tiếng Anh 8"], [758, "LP00758", "Vật lý 8"]];
const bangChiTiet = (b: Bang): PayrollDetailDto => {
  const chiTiet: PayrollSessionLineDto[] = Array.from({ length: b.soBuoi }, (_, i) => {
    const c = CLASSES[i % CLASSES.length]!;
    const bh = buoiRef(b.ky, NGAY_HOC[i % 8]!, c[0]);
    return {
      chiTietId: 5000 + b.id * 100 + i,
      buoiHoc: { id: bh.id, ma: bh.ma, thoiGianBatDau: bh.thoiGianBatDau, thoiGianKetThuc: bh.thoiGianKetThuc, loai: bh.loai, trangThai: bh.trangThai },
      lopHoc: { id: c[0], ma: c[1], tenMonHoc: c[2] },
      ketQuaHocThu: null,
      thuLaoSnapshot: Math.round(b.tong / b.soBuoi),
      heSoThuLao: 100,
      thanhTien: Math.round(b.tong / b.soBuoi),
    } as PayrollSessionLineDto;
  });
  return {
    ...bangTomTat(b),
    soBuoiHocThuKhongDat: 0,
    lyDoDieuChinh: b.lyDo,
    nguoiChi: b.trangThai === "DA_CHI_TRA" ? KE_TOAN : null,
    maGiaoDich: b.maGd,
    chiTiet,
  } as unknown as PayrollDetailDto;
};

/* ------------------------------- Tiện ích ------------------------------- */

const num = (v: string | null, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);
const phanTrang = <T,>(ds: T[], url: URL) => {
  const page = num(url.searchParams.get("page"), 1);
  const pageSize = num(url.searchParams.get("pageSize"), 20);
  return { items: ds.slice((page - 1) * pageSize, page * pageSize), total: ds.length, page, pageSize };
};
const khop = (s: string, q: string | null) => !q || s.toLowerCase().includes(q.toLowerCase());

/* -------------------------------- Handlers ------------------------------- */

export const taiChinhHandlers = [
  // --- Phiên đăng nhập cố định theo vai trò ---
  http.get("*/api/auth/me", () => HttpResponse.json(USERS[role()])),
  http.post("*/api/auth/login", async ({ request }) => {
    const body = (await request.json()) as { tenDangNhap?: string; matKhau?: string };
    const found = Object.values(USERS).find((x) => x.tenDangNhap === body.tenDangNhap?.replace(/\s/g, ""));
    if (!found || body.matKhau !== "Matkhau123") return err(401, "Sai tài khoản hoặc mật khẩu (demo: Matkhau123).");
    setRole(found.vaiTro as Role);
    return HttpResponse.json(found);
  }),
  http.post("*/api/auth/logout", () => new HttpResponse(null, { status: 204 })),

  // --- Phiếu học phí ---
  http.post("*/api/billing/calculate", async ({ request }) => {
    const b = (await request.json()) as { kyThang: string };
    const nhap = invs.filter((i) => i.ky === b.kyThang && i.trangThai === "NHAP").length;
    return HttpResponse.json({
      kyThang: b.kyThang,
      soBuoiTuDongXacNhan: 12,
      soBuoiChuaDuDieuKien: 1,
      hocPhi: { soPhieuTaoMoi: 0, soPhieuTinhLai: nhap, soPhieuDaKhoa: invs.length - nhap, tongTienNhap: invs.filter((i) => i.trangThai === "NHAP").reduce((t, i) => t + tongTien(i), 0) },
      thuLao: { soBangTaoMoi: 0, soBangTinhLai: bangs.filter((x) => x.trangThai === "NHAP").length, soBangDaKhoa: bangs.filter((x) => x.trangThai !== "NHAP").length, tongThucNhanNhap: bangs.filter((x) => x.trangThai === "NHAP").reduce((t, x) => t + thucNhan(x), 0) },
      thoiDiemTinh: nowIso(),
    });
  }),
  http.get("*/api/billing/invoices", ({ request }) => {
    const url = new URL(request.url);
    const ky = url.searchParams.get("kyThang");
    const tt = url.searchParams.get("trangThai");
    const q = url.searchParams.get("search");
    let ds = invs.filter((i) => (!ky || i.ky === ky) && (!tt || i.trangThai === tt) && (!q || khop(i.ma, q) || khop(PAYERS[i.payer].hoTen, q) || khop(PAYERS[i.payer].ma, q)));
    if (role() === "PHU_HUYNH") ds = ds.filter((i) => i.payer === "ha" && i.trangThai !== "NHAP");
    ds = [...ds].sort((a, b) => b.ma.localeCompare(a.ma));
    const tk = ds.filter((i) => i.trangThai !== "DA_HUY").map(tomTat);
    return HttpResponse.json({
      ...phanTrang(ds.map(tomTat), url),
      tongHop: { tongTien: tk.reduce((t, x) => t + x.tongTien, 0), daThanhToan: tk.reduce((t, x) => t + x.daThanhToan, 0), conNo: tk.reduce((t, x) => t + x.conNo, 0) },
    });
  }),
  http.get("*/api/billing/invoices/:id", ({ params }) => {
    const i = invs.find((x) => x.id === Number(params.id));
    if (!i || (role() === "PHU_HUYNH" && (i.payer !== "ha" || i.trangThai === "NHAP"))) return err(404, "Không tìm thấy phiếu học phí.");
    return HttpResponse.json(chiTietPhieu(i));
  }),
  http.post("*/api/billing/invoices/:id/issue", async ({ params, request }) => {
    const i = invs.find((x) => x.id === Number(params.id));
    if (!i) return err(404, "Không tìm thấy phiếu học phí.");
    if (i.trangThai !== "NHAP") return err(422, "Chỉ phát hành được phiếu ở trạng thái Nháp.");
    if (tongTien(i) <= 0) return err(422, "Không phát hành phiếu có tổng tiền 0 ₫.");
    const b = (await request.json().catch(() => ({}))) as { hanThanhToan?: string };
    i.trangThai = "DA_PHAT_HANH";
    i.phatHanh = nowIso();
    if (b.hanThanhToan) i.han = b.hanThanhToan;
    return HttpResponse.json(chiTietPhieu(i));
  }),
  http.patch("*/api/billing/invoices/:id/adjustment", async ({ params, request }) => {
    const i = invs.find((x) => x.id === Number(params.id));
    if (!i) return err(404, "Không tìm thấy phiếu học phí.");
    const b = (await request.json()) as { dieuChinh: number; lyDoDieuChinh?: string };
    i.dieuChinh = b.dieuChinh || null;
    i.lyDoDieuChinh = b.lyDoDieuChinh ?? null;
    return HttpResponse.json(chiTietPhieu(i));
  }),
  http.post("*/api/billing/invoices/:id/cancel", async ({ params, request }) => {
    const i = invs.find((x) => x.id === Number(params.id));
    if (!i) return err(404, "Không tìm thấy phiếu học phí.");
    i.trangThai = "DA_HUY";
    i.lyDoHuy = ((await request.json()) as { lyDoHuy: string }).lyDoHuy;
    return HttpResponse.json(chiTietPhieu(i));
  }),

  // --- Phiếu thu ---
  http.get("*/api/payments", ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get("search");
    let ds = pays.filter((p) => (!q || khop(p.ma, q) || khop(p.phieuHocPhi.ma, q)));
    if (role() === "PHU_HUYNH") ds = ds.filter((p) => p.nguoiThanhToan.id === 5);
    ds = [...ds].sort((a, b) => b.ngayThanhToan.localeCompare(a.ngayThanhToan) || b.id - a.id);
    const strip = ds.map(({ _inv, ...p }) => p);
    return HttpResponse.json({ ...phanTrang(strip, url), tongSoTienHopLe: ds.filter((p) => p.trangThai === "HOP_LE").reduce((t, p) => t + p.soTien, 0) });
  }),
  http.post("*/api/payments", async ({ request }) => {
    const b = (await request.json()) as { phieuHocPhiId: number; soTien: number; ngayThanhToan: string; phuongThuc: "TIEN_MAT" | "CHUYEN_KHOAN"; maGiaoDich?: string };
    const i = invs.find((x) => x.id === b.phieuHocPhiId);
    if (!i) return err(404, "Không tìm thấy phiếu học phí.");
    if (i.trangThai === "NHAP" || i.trangThai === "DA_HUY" || i.trangThai === "DA_THANH_TOAN") return err(422, "Phiếu này không còn ghi nhận thanh toán được.");
    const conNo = tongTien(i) - daThu(i);
    if (b.soTien <= 0 || b.soTien > conNo) return err(422, `Số tiền phải lớn hơn 0 và không vượt số còn nợ (${conNo.toLocaleString("vi-VN")} ₫).`);
    if (b.phuongThuc === "CHUYEN_KHOAN" && !b.maGiaoDich?.trim()) return err(422, "Chuyển khoản bắt buộc có mã giao dịch.");
    addPay(i.id, b.soTien, b.ngayThanhToan, b.phuongThuc, b.maGiaoDich?.trim() ?? null);
    i.trangThai = tinhTrangThai({ ...i, trangThai: i.trangThai === "QUA_HAN" ? "QUA_HAN" : "DA_PHAT_HANH" });
    const p = pays[pays.length - 1]!;
    const t = tomTat(i);
    return HttpResponse.json({ phieuThu: (({ _inv, ...x }) => x)(p), phieuHocPhi: { id: t.id, ma: t.ma, tongTien: t.tongTien, daThanhToan: t.daThanhToan, conNo: t.conNo, trangThai: t.trangThai } }, { status: 201 });
  }),
  http.post("*/api/payments/:id/cancel", async ({ params, request }) => {
    const p = pays.find((x) => x.id === Number(params.id));
    if (!p) return err(404, "Không tìm thấy phiếu thu.");
    if (p.trangThai === "DA_HUY") return err(422, "Phiếu thu đã hủy trước đó.");
    p.trangThai = "DA_HUY";
    p.lyDoHuy = ((await request.json()) as { lyDoHuy: string }).lyDoHuy;
    const i = invs.find((x) => x.id === p._inv)!;
    i.trangThai = tinhTrangThai({ ...i, trangThai: new Date(i.han) < new Date() ? "QUA_HAN" : "DA_PHAT_HANH" });
    const t = tomTat(i);
    return HttpResponse.json({ phieuThu: (({ _inv, ...x }) => x)(p), phieuHocPhi: { id: t.id, ma: t.ma, tongTien: t.tongTien, daThanhToan: t.daThanhToan, conNo: t.conNo, trangThai: t.trangThai } });
  }),

  // --- Thù lao ---
  http.get("*/api/payrolls", ({ request }) => {
    const url = new URL(request.url);
    const ky = url.searchParams.get("kyThang");
    const tt = url.searchParams.get("trangThai");
    const q = url.searchParams.get("search");
    let ds = bangs.filter((b) => (!ky || b.ky === ky) && (!tt || b.trangThai === tt) && (!q || khop(b.ma, q) || khop(b.gs.hoTen, q) || khop(b.gs.ma, q)));
    if (role() === "GIA_SU") ds = ds.filter((b) => b.gs.id === 4);
    ds = [...ds].sort((a, b) => b.ky.localeCompare(a.ky) || a.id - b.id);
    return HttpResponse.json({
      ...phanTrang(ds.map(bangTomTat), url),
      tongHop: { tongThuLao: ds.reduce((t, b) => t + b.tong, 0), thucNhan: ds.reduce((t, b) => t + thucNhan(b), 0) },
    });
  }),
  http.get("*/api/payrolls/:id", ({ params }) => {
    const b = bangs.find((x) => x.id === Number(params.id));
    if (!b || (role() === "GIA_SU" && b.gs.id !== 4)) return err(404, "Không tìm thấy bảng thù lao.");
    return HttpResponse.json(bangChiTiet(b));
  }),
  http.patch("*/api/payrolls/:id/adjustment", async ({ params, request }) => {
    const b = bangs.find((x) => x.id === Number(params.id));
    if (!b) return err(404, "Không tìm thấy bảng thù lao.");
    if (b.trangThai !== "NHAP") return err(422, "Chỉ điều chỉnh được bảng thù lao ở trạng thái Nháp.");
    const d = (await request.json()) as { dieuChinh: number; lyDoDieuChinh?: string; khauTru?: number };
    b.dieuChinh = d.dieuChinh || null;
    b.lyDo = d.lyDoDieuChinh ?? null;
    b.khauTru = d.khauTru || null;
    return HttpResponse.json(bangChiTiet(b));
  }),
  http.post("*/api/payrolls/:id/finalize", ({ params }) => {
    const b = bangs.find((x) => x.id === Number(params.id));
    if (!b) return err(404, "Không tìm thấy bảng thù lao.");
    if (b.trangThai !== "NHAP") return err(422, "Bảng thù lao không ở trạng thái Nháp.");
    b.trangThai = "DA_CHOT";
    return HttpResponse.json(bangChiTiet(b));
  }),
  http.post("*/api/payrolls/:id/pay", async ({ params, request }) => {
    const b = bangs.find((x) => x.id === Number(params.id));
    if (!b) return err(404, "Không tìm thấy bảng thù lao.");
    if (b.trangThai !== "DA_CHOT") return err(422, "Chỉ ghi nhận chi cho bảng đã chốt.");
    const d = (await request.json()) as { ngayChi: string; maGiaoDich: string };
    b.trangThai = "DA_CHI_TRA";
    b.ngayChi = d.ngayChi;
    b.maGd = d.maGiaoDich;
    return HttpResponse.json(bangChiTiet(b));
  }),
];
