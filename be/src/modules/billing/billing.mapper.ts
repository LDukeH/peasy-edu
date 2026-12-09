import type { Prisma } from '@prisma/client';
import {
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
} from '../../common/enums/lop-hoc.enum.js';
import {
  LoaiNguoiThanhToan,
  PhuongThucThanhToan,
  TrangThaiBangThuLao,
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
} from '../../common/enums/tai-chinh.enum.js';
import { dateSangNgay, homNayTaiVietNam } from '../../common/ngay-gio.js';
import type {
  FinancePayerRefDto,
  FinanceSessionRefDto,
  FinanceStaffRefDto,
} from './dto/finance-ref.dto.js';
import type {
  InvoiceClassLineDto,
  InvoiceDetailDto,
  InvoiceSummaryDto,
} from './dto/invoice.dto.js';
import type {
  InvoicePaymentStatusDto,
  PaymentDto,
  PaymentSummaryDto,
} from './dto/payment.dto.js';
import type { PayrollDetailDto, PayrollSummaryDto } from './dto/payroll.dto.js';
import { gomTheo } from './ke-hoach-tinh-tien.js';
import { tongHopDongLop, tongHopThuLao } from './quy-tac-tinh-tien.js';

const NHAN_VIEN_REF_SELECT = {
  id: true,
  ma: true,
  hoTen: true,
} satisfies Prisma.NhanVienSelect;

export const NGUOI_THANH_TOAN_SELECT = {
  id: true,
  phuHuynh: { select: { ma: true, hoTen: true, soDienThoai: true } },
  hocVien: { select: { ma: true, hoTen: true, soDienThoai: true } },
} satisfies Prisma.NguoiThanhToanSelect;

const BUOI_HOC_REF_SELECT = {
  id: true,
  ma: true,
  thoiGianBatDau: true,
  thoiGianKetThuc: true,
  loai: true,
  trangThai: true,
} satisfies Prisma.BuoiHocSelect;

const LOP_HOC_REF_SELECT = {
  id: true,
  ma: true,
  monHoc: { select: { ten: true } },
} satisfies Prisma.LopHocSelect;

export const PHIEU_HOC_PHI_TOM_TAT_SELECT = {
  id: true,
  ma: true,
  kyThang: true,
  tongTien: true,
  daThanhToan: true,
  conNo: true,
  trangThai: true,
  ngayLap: true,
  hanThanhToan: true,
  thoiDiemPhatHanh: true,
  nguoiThanhToan: { select: NGUOI_THANH_TOAN_SELECT },
} satisfies Prisma.PhieuHocPhiSelect;

export const PHIEU_THU_TOM_TAT_SELECT = {
  id: true,
  ma: true,
  soTien: true,
  ngayThanhToan: true,
  phuongThuc: true,
  maGiaoDich: true,
  trangThai: true,
  lyDoHuy: true,
  nguoiGhiNhan: { select: NHAN_VIEN_REF_SELECT },
} satisfies Prisma.PhieuThuSelect;

export const PHIEU_HOC_PHI_CHI_TIET_SELECT = {
  ...PHIEU_HOC_PHI_TOM_TAT_SELECT,
  dieuChinh: true,
  lyDoDieuChinh: true,
  thoiDiemHuy: true,
  lyDoHuy: true,
  nguoiLap: { select: NHAN_VIEN_REF_SELECT },
  chiTiet: {
    select: {
      id: true,
      diemDanhId: true,
      donGiaSnapshot: true,
      heSoTinhPhi: true,
      thanhTien: true,
      diemDanh: {
        select: {
          trangThai: true,
          ghiDanh: {
            select: {
              hocVien: { select: { id: true, ma: true, hoTen: true } },
            },
          },
          buoiHoc: {
            select: {
              ...BUOI_HOC_REF_SELECT,
              lopHoc: { select: LOP_HOC_REF_SELECT },
            },
          },
        },
      },
    },
  },
  phieuThu: {
    select: PHIEU_THU_TOM_TAT_SELECT,
    orderBy: [{ ngayThanhToan: 'desc' }, { id: 'desc' }],
  },
} satisfies Prisma.PhieuHocPhiSelect;

export const PHIEU_THU_SELECT = {
  ...PHIEU_THU_TOM_TAT_SELECT,
  phieuHocPhi: {
    select: {
      id: true,
      ma: true,
      kyThang: true,
      nguoiThanhToan: { select: NGUOI_THANH_TOAN_SELECT },
    },
  },
} satisfies Prisma.PhieuThuSelect;

export const BANG_THU_LAO_TOM_TAT_SELECT = {
  id: true,
  ma: true,
  kyThang: true,
  soBuoiDaDay: true,
  soBuoiHvNghiKhongPhep: true,
  tongThuLao: true,
  dieuChinh: true,
  khauTru: true,
  thucNhan: true,
  trangThai: true,
  ngayChi: true,
  giaSu: { select: { id: true, ma: true, hoTen: true } },
} satisfies Prisma.BangThuLaoSelect;

export const BANG_THU_LAO_CHI_TIET_SELECT = {
  ...BANG_THU_LAO_TOM_TAT_SELECT,
  lyDoDieuChinh: true,
  maGiaoDich: true,
  nguoiChi: { select: NHAN_VIEN_REF_SELECT },
  chiTiet: {
    select: {
      id: true,
      thuLaoSnapshot: true,
      heSoThuLao: true,
      thanhTien: true,
      buoiHoc: {
        select: {
          ...BUOI_HOC_REF_SELECT,
          ketQuaHocThu: true,
          lopHoc: { select: LOP_HOC_REF_SELECT },
        },
      },
    },
  },
} satisfies Prisma.BangThuLaoSelect;

type NguoiThanhToanRow = Prisma.NguoiThanhToanGetPayload<{
  select: typeof NGUOI_THANH_TOAN_SELECT;
}>;
type BuoiHocRefRow = Prisma.BuoiHocGetPayload<{
  select: typeof BUOI_HOC_REF_SELECT;
}>;
type LopHocRefRow = Prisma.LopHocGetPayload<{
  select: typeof LOP_HOC_REF_SELECT;
}>;
export type PhieuHocPhiTomTatRow = Prisma.PhieuHocPhiGetPayload<{
  select: typeof PHIEU_HOC_PHI_TOM_TAT_SELECT;
}>;
export type PhieuHocPhiChiTietRow = Prisma.PhieuHocPhiGetPayload<{
  select: typeof PHIEU_HOC_PHI_CHI_TIET_SELECT;
}>;
type PhieuThuTomTatRow = Prisma.PhieuThuGetPayload<{
  select: typeof PHIEU_THU_TOM_TAT_SELECT;
}>;
export type PhieuThuRow = Prisma.PhieuThuGetPayload<{
  select: typeof PHIEU_THU_SELECT;
}>;
export type BangThuLaoTomTatRow = Prisma.BangThuLaoGetPayload<{
  select: typeof BANG_THU_LAO_TOM_TAT_SELECT;
}>;
export type BangThuLaoChiTietRow = Prisma.BangThuLaoGetPayload<{
  select: typeof BANG_THU_LAO_CHI_TIET_SELECT;
}>;

/** Người thanh toán là phụ huynh, hoặc học viên tự đứng tên. */
export function anhXaNguoiThanhToan(
  row: NguoiThanhToanRow,
): FinancePayerRefDto {
  if (row.phuHuynh) {
    return {
      id: row.id,
      loai: LoaiNguoiThanhToan.PHU_HUYNH,
      ma: row.phuHuynh.ma,
      hoTen: row.phuHuynh.hoTen,
      soDienThoai: row.phuHuynh.soDienThoai,
    };
  }
  return {
    id: row.id,
    loai: LoaiNguoiThanhToan.HOC_VIEN,
    ma: row.hocVien?.ma ?? '',
    hoTen: row.hocVien?.hoTen ?? '',
    soDienThoai: row.hocVien?.soDienThoai ?? null,
  };
}

function anhXaNhanVien(row: {
  id: number;
  ma: string;
  hoTen: string;
}): FinanceStaffRefDto {
  return { id: row.id, ma: row.ma, hoTen: row.hoTen };
}

function anhXaBuoiHoc(row: BuoiHocRefRow): FinanceSessionRefDto {
  return {
    id: row.id,
    ma: row.ma,
    thoiGianBatDau: row.thoiGianBatDau.toISOString(),
    thoiGianKetThuc: row.thoiGianKetThuc.toISOString(),
    loai: row.loai as LoaiBuoiHoc,
    trangThai: row.trangThai as TrangThaiBuoiHoc,
  };
}

function anhXaLopHoc(row: LopHocRefRow) {
  return { id: row.id, ma: row.ma, tenMonHoc: row.monHoc.ten };
}

export function anhXaTomTatPhieuHocPhi(
  row: PhieuHocPhiTomTatRow,
): InvoiceSummaryDto {
  return {
    id: row.id,
    ma: row.ma,
    kyThang: row.kyThang,
    nguoiThanhToan: anhXaNguoiThanhToan(row.nguoiThanhToan),
    tongTien: row.tongTien,
    daThanhToan: row.daThanhToan,
    conNo: row.conNo,
    trangThai: row.trangThai as TrangThaiPhieuHocPhi,
    ngayLap: row.ngayLap.toISOString(),
    hanThanhToan: dateSangNgay(row.hanThanhToan),
    thoiDiemPhatHanh: row.thoiDiemPhatHanh?.toISOString() ?? null,
  };
}

/** Gộp các dòng điểm danh của phiếu theo (lớp, học viên), buổi xếp theo thời gian. */
function anhXaChiTietLop(
  chiTiet: PhieuHocPhiChiTietRow['chiTiet'],
): InvoiceClassLineDto[] {
  const nhom = gomTheo(
    [...chiTiet].sort(
      (a, b) =>
        a.diemDanh.buoiHoc.thoiGianBatDau.getTime() -
          b.diemDanh.buoiHoc.thoiGianBatDau.getTime() || a.id - b.id,
    ),
    (ct) =>
      `${ct.diemDanh.buoiHoc.lopHoc.id}:${ct.diemDanh.ghiDanh.hocVien.id}`,
  );
  return [...nhom.values()]
    .map((dong) => {
      const dau = dong[0].diemDanh;
      const hocVien = dau.ghiDanh.hocVien;
      const tongHop = tongHopDongLop(
        dong.map((ct) => ({
          heSo: ct.heSoTinhPhi,
          donGia: ct.donGiaSnapshot,
          thanhTien: ct.thanhTien,
        })),
      );
      return {
        lopHoc: anhXaLopHoc(dau.buoiHoc.lopHoc),
        hocVien: { id: hocVien.id, ma: hocVien.ma, hoTen: hocVien.hoTen },
        ...tongHop,
        buoi: dong.map((ct) => ({
          chiTietId: ct.id,
          diemDanhId: ct.diemDanhId,
          buoiHoc: anhXaBuoiHoc(ct.diemDanh.buoiHoc),
          trangThaiDiemDanh: ct.diemDanh.trangThai as TrangThaiDiemDanh,
          donGiaSnapshot: ct.donGiaSnapshot,
          heSoTinhPhi: ct.heSoTinhPhi,
          thanhTien: ct.thanhTien,
        })),
      };
    })
    .sort(
      (a, b) =>
        a.lopHoc.ma.localeCompare(b.lopHoc.ma) ||
        a.hocVien.ma.localeCompare(b.hocVien.ma),
    );
}

export function anhXaChiTietPhieuHocPhi(
  row: PhieuHocPhiChiTietRow,
): InvoiceDetailDto {
  const chiTiet = anhXaChiTietLop(row.chiTiet);
  return {
    ...anhXaTomTatPhieuHocPhi(row),
    nguoiLap: anhXaNhanVien(row.nguoiLap),
    tongThanhTienLop: chiTiet.reduce((tong, lop) => tong + lop.thanhTien, 0),
    dieuChinh: row.dieuChinh,
    lyDoDieuChinh: row.lyDoDieuChinh,
    thoiDiemHuy: row.thoiDiemHuy?.toISOString() ?? null,
    lyDoHuy: row.lyDoHuy,
    chiTiet,
    phieuThu: row.phieuThu.map(anhXaTomTatPhieuThu),
  };
}

export function anhXaTomTatPhieuThu(row: PhieuThuTomTatRow): PaymentSummaryDto {
  return {
    id: row.id,
    ma: row.ma,
    soTien: row.soTien,
    ngayThanhToan: homNayTaiVietNam(row.ngayThanhToan),
    phuongThuc: row.phuongThuc as PhuongThucThanhToan,
    maGiaoDich: row.maGiaoDich,
    trangThai: row.trangThai as TrangThaiPhieuThu,
    lyDoHuy: row.lyDoHuy,
    nguoiGhiNhan: anhXaNhanVien(row.nguoiGhiNhan),
  };
}

export function anhXaPhieuThu(row: PhieuThuRow): PaymentDto {
  return {
    ...anhXaTomTatPhieuThu(row),
    phieuHocPhi: {
      id: row.phieuHocPhi.id,
      ma: row.phieuHocPhi.ma,
      kyThang: row.phieuHocPhi.kyThang,
    },
    nguoiThanhToan: anhXaNguoiThanhToan(row.phieuHocPhi.nguoiThanhToan),
  };
}

export function anhXaTrangThaiThanhToan(row: {
  id: number;
  ma: string;
  tongTien: number;
  daThanhToan: number;
  conNo: number;
  trangThai: string;
}): InvoicePaymentStatusDto {
  return {
    id: row.id,
    ma: row.ma,
    tongTien: row.tongTien,
    daThanhToan: row.daThanhToan,
    conNo: row.conNo,
    trangThai: row.trangThai as TrangThaiPhieuHocPhi,
  };
}

export function anhXaTomTatBangThuLao(
  row: BangThuLaoTomTatRow,
): PayrollSummaryDto {
  return {
    id: row.id,
    ma: row.ma,
    kyThang: row.kyThang,
    giaSu: { id: row.giaSu.id, ma: row.giaSu.ma, hoTen: row.giaSu.hoTen },
    soBuoiDaDay: row.soBuoiDaDay,
    soBuoiHvNghiKhongPhep: row.soBuoiHvNghiKhongPhep,
    tongThuLao: row.tongThuLao,
    dieuChinh: row.dieuChinh,
    khauTru: row.khauTru,
    thucNhan: row.thucNhan,
    trangThai: row.trangThai as TrangThaiBangThuLao,
    ngayChi: row.ngayChi ? homNayTaiVietNam(row.ngayChi) : null,
  };
}

export function anhXaChiTietBangThuLao(
  row: BangThuLaoChiTietRow,
): PayrollDetailDto {
  const chiTiet = [...row.chiTiet].sort(
    (a, b) =>
      a.buoiHoc.thoiGianBatDau.getTime() - b.buoiHoc.thoiGianBatDau.getTime() ||
      a.id - b.id,
  );
  const tongHop = tongHopThuLao(
    chiTiet.map((ct) => ({
      heSo: ct.heSoThuLao,
      loai: ct.buoiHoc.loai,
      ketQuaHocThu: ct.buoiHoc.ketQuaHocThu,
      thanhTien: ct.thanhTien,
    })),
  );
  return {
    ...anhXaTomTatBangThuLao(row),
    soBuoiHocThuKhongDat: tongHop.soBuoiHocThuKhongDat,
    lyDoDieuChinh: row.lyDoDieuChinh,
    nguoiChi: row.nguoiChi ? anhXaNhanVien(row.nguoiChi) : null,
    maGiaoDich: row.maGiaoDich,
    chiTiet: chiTiet.map((ct) => ({
      chiTietId: ct.id,
      buoiHoc: anhXaBuoiHoc(ct.buoiHoc),
      lopHoc: anhXaLopHoc(ct.buoiHoc.lopHoc),
      ketQuaHocThu: (ct.buoiHoc.ketQuaHocThu as KetQuaHocThu | null) ?? null,
      thuLaoSnapshot: ct.thuLaoSnapshot,
      heSoThuLao: ct.heSoThuLao,
      thanhTien: ct.thanhTien,
    })),
  };
}
