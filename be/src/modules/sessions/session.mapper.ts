import type { Prisma } from '@prisma/client';
import type {
  BenNghi,
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from '../../common/enums/lop-hoc.enum.js';
import { LoaiNguoiThanhToan } from '../../common/enums/tai-chinh.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import type {
  SessionAttendanceItemDto,
  SessionBriefRefDto,
  SessionConfirmationItemDto,
  SessionDetailDto,
  SessionPayerRefDto,
  SessionSummaryDto,
} from './dto/session.dto.js';
import {
  laBangThuLaoDaKhoa,
  laPhieuHocPhiDaKhoa,
  tinhTrangThaiXacNhanTongHop,
} from './quy-tac-buoi-hoc.js';

export const SESSION_SUMMARY_SELECT = {
  id: true,
  ma: true,
  lopHocId: true,
  thoiGianBatDau: true,
  thoiGianKetThuc: true,
  loai: true,
  trangThai: true,
  ketQuaHocThu: true,
  buoiGocId: true,
  benNghi: true,
  lyDoNghi: true,
  thoiDiemBaoNghi: true,
  lopHoc: {
    select: {
      id: true,
      ma: true,
      hinhThuc: true,
      diaDiem: true,
      urlHocOnline: true,
      monHoc: { select: { ten: true } },
    },
  },
  giaSuThucDay: {
    select: { id: true, ma: true, hoTen: true },
  },
  diemDanh: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      trangThai: true,
      ghiDanh: {
        select: {
          hocVien: {
            select: {
              id: true,
              taiKhoanId: true,
              phuHuynh: { select: { taiKhoanId: true } },
            },
          },
        },
      },
    },
  },
  xacNhan: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      trangThai: true,
      nguoiThanhToan: {
        select: {
          id: true,
          phuHuynh: { select: { taiKhoanId: true } },
          hocVien: {
            select: {
              taiKhoanId: true,
              phuHuynh: { select: { taiKhoanId: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.BuoiHocSelect;

export const SESSION_DETAIL_SELECT = {
  id: true,
  ma: true,
  lopHocId: true,
  thoiGianBatDau: true,
  thoiGianKetThuc: true,
  loai: true,
  trangThai: true,
  ketQuaHocThu: true,
  buoiGocId: true,
  benNghi: true,
  lyDoNghi: true,
  thoiDiemBaoNghi: true,
  noiDungDaDay: true,
  baiTap: true,
  nhanXet: true,
  thuLaoSnapshot: true,
  kyThuLao: true,
  lopHoc: {
    select: {
      id: true,
      ma: true,
      hinhThuc: true,
      diaDiem: true,
      urlHocOnline: true,
      monHoc: { select: { ten: true } },
    },
  },
  giaSuThucDay: {
    select: { id: true, ma: true, hoTen: true },
  },
  buoiGoc: {
    select: {
      id: true,
      ma: true,
      thoiGianBatDau: true,
      thoiGianKetThuc: true,
      loai: true,
      trangThai: true,
    },
  },
  cacBuoiHocBu: {
    orderBy: [{ thoiGianBatDau: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      ma: true,
      thoiGianBatDau: true,
      thoiGianKetThuc: true,
      loai: true,
      trangThai: true,
    },
  },
  chiTietBangThuLao: {
    select: { bangThuLao: { select: { trangThai: true } } },
  },
  diemDanh: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      ghiDanhId: true,
      nguoiThanhToanId: true,
      trangThai: true,
      ghiChu: true,
      donGiaSnapshot: true,
      heSoTinhPhi: true,
      chiTietPhieuHocPhi: {
        select: { phieuHocPhi: { select: { trangThai: true } } },
      },
      ghiDanh: {
        select: {
          hocVien: {
            select: {
              id: true,
              ma: true,
              hoTen: true,
              taiKhoanId: true,
              phuHuynh: { select: { taiKhoanId: true } },
            },
          },
        },
      },
    },
  },
  xacNhan: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      nguoiThanhToanId: true,
      trangThai: true,
      thoiDiemPhanHoi: true,
      noiDungPhanDoi: true,
      thoiDiemXuLy: true,
      lyDoXuLy: true,
      nhanVienXuLy: { select: { id: true, ma: true, hoTen: true } },
      nguoiThanhToan: {
        select: {
          id: true,
          phuHuynh: {
            select: { id: true, ma: true, hoTen: true, taiKhoanId: true },
          },
          hocVien: {
            select: {
              id: true,
              ma: true,
              hoTen: true,
              taiKhoanId: true,
              phuHuynh: { select: { taiKhoanId: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.BuoiHocSelect;

export type SessionSummaryRow = Prisma.BuoiHocGetPayload<{
  select: typeof SESSION_SUMMARY_SELECT;
}>;

export type SessionDetailRow = Prisma.BuoiHocGetPayload<{
  select: typeof SESSION_DETAIL_SELECT;
}>;

export interface SessionMapperContext {
  vaiTro: VaiTro;
  taiKhoanId: number;
  hocVienIdLoc?: number;
}

function hocVienThuocTaiKhoan(
  hocVien: {
    id: number;
    taiKhoanId: number | null;
    phuHuynh: { taiKhoanId: number | null } | null;
  },
  taiKhoanId: number,
  hocVienIdLoc?: number,
): boolean {
  if (hocVienIdLoc !== undefined && hocVien.id !== hocVienIdLoc) {
    return false;
  }
  return (
    hocVien.taiKhoanId === taiKhoanId ||
    hocVien.phuHuynh?.taiKhoanId === taiKhoanId
  );
}

function nguoiThanhToanThuocTaiKhoan(
  ntt: {
    phuHuynh: { taiKhoanId: number | null } | null;
    hocVien: {
      taiKhoanId: number | null;
      phuHuynh: { taiKhoanId: number | null } | null;
    } | null;
  },
  taiKhoanId: number,
): boolean {
  if (ntt.phuHuynh?.taiKhoanId === taiKhoanId) return true;
  if (ntt.hocVien) {
    return (
      ntt.hocVien.taiKhoanId === taiKhoanId ||
      ntt.hocVien.phuHuynh?.taiKhoanId === taiKhoanId
    );
  }
  return false;
}

function anhXaNguoiThanhToan(ntt: {
  id: number;
  phuHuynh: { id: number; ma: string; hoTen: string } | null;
  hocVien: { id: number; ma: string; hoTen: string } | null;
}): SessionPayerRefDto {
  if (ntt.phuHuynh) {
    return {
      id: ntt.id,
      loai: LoaiNguoiThanhToan.PHU_HUYNH,
      ma: ntt.phuHuynh.ma,
      hoTen: ntt.phuHuynh.hoTen,
    };
  }
  return {
    id: ntt.id,
    loai: LoaiNguoiThanhToan.HOC_VIEN,
    ma: ntt.hocVien?.ma ?? '',
    hoTen: ntt.hocVien?.hoTen ?? '',
  };
}

function anhXaBuoiNgan(row: {
  id: number;
  ma: string;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
  loai: string;
  trangThai: string;
}): SessionBriefRefDto {
  return {
    id: row.id,
    ma: row.ma,
    thoiGianBatDau: row.thoiGianBatDau.toISOString(),
    thoiGianKetThuc: row.thoiGianKetThuc.toISOString(),
    loai: row.loai as LoaiBuoiHoc,
    trangThai: row.trangThai as TrangThaiBuoiHoc,
  };
}

export function anhXaTomTatBuoi(
  row: SessionSummaryRow,
  context: SessionMapperContext,
): SessionSummaryDto {
  const laPhuHuynh = context.vaiTro === VaiTro.PHU_HUYNH;
  const diemDanhHienThi = laPhuHuynh
    ? row.diemDanh.filter((dd) =>
        hocVienThuocTaiKhoan(
          dd.ghiDanh.hocVien,
          context.taiKhoanId,
          context.hocVienIdLoc,
        ),
      )
    : row.diemDanh;

  const xacNhanHienThi = laPhuHuynh
    ? row.xacNhan.filter((xn) =>
        nguoiThanhToanThuocTaiKhoan(xn.nguoiThanhToan, context.taiKhoanId),
      )
    : row.xacNhan;

  const soHocVienCoMat = diemDanhHienThi.filter(
    (dd) => dd.trangThai === 'CO_MAT',
  ).length;
  const soHocVienVang = diemDanhHienThi.filter(
    (dd) =>
      dd.trangThai === 'VANG_CO_PHEP' || dd.trangThai === 'VANG_KHONG_PHEP',
  ).length;

  return {
    id: row.id,
    ma: row.ma,
    lopHoc: {
      id: row.lopHoc.id,
      ma: row.lopHoc.ma,
      tenMonHoc: row.lopHoc.monHoc.ten,
      hinhThuc: row.lopHoc.hinhThuc as HinhThucHoc,
      diaDiem: row.lopHoc.diaDiem,
      urlHocOnline: row.lopHoc.urlHocOnline,
    },
    giaSuThucDay: {
      id: row.giaSuThucDay.id,
      ma: row.giaSuThucDay.ma,
      hoTen: row.giaSuThucDay.hoTen,
    },
    thoiGianBatDau: row.thoiGianBatDau.toISOString(),
    thoiGianKetThuc: row.thoiGianKetThuc.toISOString(),
    loai: row.loai as LoaiBuoiHoc,
    trangThai: row.trangThai as TrangThaiBuoiHoc,
    ketQuaHocThu: (row.ketQuaHocThu as KetQuaHocThu | null) ?? null,
    buoiGocId: row.buoiGocId,
    benNghi: (row.benNghi as BenNghi | null) ?? null,
    lyDoNghi: row.lyDoNghi,
    thoiDiemBaoNghi: row.thoiDiemBaoNghi
      ? row.thoiDiemBaoNghi.toISOString()
      : null,
    soHocVienCoMat,
    soHocVienVang,
    trangThaiXacNhanTongHop: tinhTrangThaiXacNhanTongHop(
      xacNhanHienThi.map((xn) => xn.trangThai as TrangThaiXacNhanBuoiHoc),
    ),
  };
}

export function anhXaChiTietBuoi(
  row: SessionDetailRow,
  context: SessionMapperContext,
): SessionDetailDto {
  const laPhuHuynh = context.vaiTro === VaiTro.PHU_HUYNH;
  const laGiaSu = context.vaiTro === VaiTro.GIA_SU;

  const khoaHocPhiTheoNtt = new Map<number, boolean>();
  for (const dd of row.diemDanh) {
    if (laPhieuHocPhiDaKhoa(dd.chiTietPhieuHocPhi?.phieuHocPhi.trangThai)) {
      khoaHocPhiTheoNtt.set(dd.nguoiThanhToanId, true);
    }
  }
  const daKhoaThuLao = laBangThuLaoDaKhoa(
    row.chiTietBangThuLao?.bangThuLao.trangThai,
  );
  const daKhoaTaiChinh =
    daKhoaThuLao || [...khoaHocPhiTheoNtt.values()].some(Boolean);

  const diemDanhLoc = laPhuHuynh
    ? row.diemDanh.filter((dd) =>
        hocVienThuocTaiKhoan(dd.ghiDanh.hocVien, context.taiKhoanId),
      )
    : row.diemDanh;

  const xacNhanLoc = laPhuHuynh
    ? row.xacNhan.filter((xn) =>
        nguoiThanhToanThuocTaiKhoan(xn.nguoiThanhToan, context.taiKhoanId),
      )
    : row.xacNhan;

  const diemDanh: SessionAttendanceItemDto[] = diemDanhLoc.map((dd) => ({
    id: dd.id,
    ghiDanhId: dd.ghiDanhId,
    hocVien: {
      id: dd.ghiDanh.hocVien.id,
      ma: dd.ghiDanh.hocVien.ma,
      hoTen: dd.ghiDanh.hocVien.hoTen,
    },
    nguoiThanhToanId: dd.nguoiThanhToanId,
    trangThai: dd.trangThai as TrangThaiDiemDanh,
    ghiChu: dd.ghiChu,
    donGiaSnapshot: laGiaSu ? null : dd.donGiaSnapshot,
    heSoTinhPhi: laGiaSu ? null : dd.heSoTinhPhi,
  }));

  const xacNhan: SessionConfirmationItemDto[] = xacNhanLoc.map((xn) => ({
    id: xn.id,
    nguoiThanhToan: anhXaNguoiThanhToan(xn.nguoiThanhToan),
    trangThai: xn.trangThai as TrangThaiXacNhanBuoiHoc,
    thoiDiemPhanHoi: xn.thoiDiemPhanHoi
      ? xn.thoiDiemPhanHoi.toISOString()
      : null,
    noiDungPhanDoi: xn.noiDungPhanDoi,
    nhanVienXuLy: xn.nhanVienXuLy
      ? {
          id: xn.nhanVienXuLy.id,
          ma: xn.nhanVienXuLy.ma,
          hoTen: xn.nhanVienXuLy.hoTen,
        }
      : null,
    thoiDiemXuLy: xn.thoiDiemXuLy ? xn.thoiDiemXuLy.toISOString() : null,
    lyDoXuLy: xn.lyDoXuLy,
    daKhoaHocPhi: khoaHocPhiTheoNtt.get(xn.nguoiThanhToanId) ?? false,
  }));

  const tomTat = anhXaTomTatBuoi(row, context);

  return {
    ...tomTat,
    noiDungDaDay: row.noiDungDaDay,
    baiTap: row.baiTap,
    nhanXet: row.nhanXet,
    thuLaoSnapshot: laPhuHuynh ? null : row.thuLaoSnapshot,
    kyThuLao: laPhuHuynh ? null : row.kyThuLao,
    daKhoaTaiChinh,
    buoiGoc: row.buoiGoc ? anhXaBuoiNgan(row.buoiGoc) : null,
    cacBuoiHocBu: row.cacBuoiHocBu.map(anhXaBuoiNgan),
    diemDanh,
    xacNhan,
  };
}
