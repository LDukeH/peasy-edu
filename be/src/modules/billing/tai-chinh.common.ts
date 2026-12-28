import {
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { ngaySangDate } from '../../common/ngay-gio.js';
import {
  docThamSo,
  soKhongAm,
  soNguyenDuong,
} from '../../common/tham-so-nghiep-vu.js';
import type { TyLeTinhTien } from './quy-tac-tinh-tien.js';

export const LOAI_DOI_TUONG_TAI_CHINH = {
  KY: 'KyTaiChinh',
  PHIEU_HOC_PHI: 'PhieuHocPhi',
  PHIEU_THU: 'PhieuThu',
  BANG_THU_LAO: 'BangThuLao',
} as const;

export const HanhDongTaiChinh = {
  TINH_HOC_PHI_THU_LAO: 'TINH_HOC_PHI_THU_LAO',
  DIEU_CHINH_PHIEU_HOC_PHI: 'DIEU_CHINH_PHIEU_HOC_PHI',
  PHAT_HANH_PHIEU_HOC_PHI: 'PHAT_HANH_PHIEU_HOC_PHI',
  HUY_PHIEU_HOC_PHI: 'HUY_PHIEU_HOC_PHI',
  GHI_PHIEU_THU: 'GHI_PHIEU_THU',
  HUY_PHIEU_THU: 'HUY_PHIEU_THU',
  DIEU_CHINH_BANG_THU_LAO: 'DIEU_CHINH_BANG_THU_LAO',
  CHOT_BANG_THU_LAO: 'CHOT_BANG_THU_LAO',
  CHI_TRA_THU_LAO: 'CHI_TRA_THU_LAO',
} as const;

/** Ghi chú trên DiemDanh do lần tính học phí tự tạo cho buổi học viên nghỉ không phép. */
export const GHI_CHU_DIEM_DANH_TU_TAO =
  'Tự tạo khi tính học phí: buổi nghỉ không phép do học viên';

/** Nhân viên (NhanVien) gắn với tài khoản đang đăng nhập – người lập/ghi nhận/chi. */
export async function layNhanVienId(
  db: Pick<Prisma.TransactionClient, 'nhanVien'>,
  taiKhoanId: number,
): Promise<number> {
  const nhanVien = await db.nhanVien.findUnique({
    where: { taiKhoanId },
    select: { id: true },
  });
  if (!nhanVien) {
    throw new ForbiddenException(
      'Tài khoản hiện tại chưa gắn hồ sơ nhân viên nên không thể thao tác tài chính',
    );
  }
  return nhanVien.id;
}

export interface ThamSoTaiChinh {
  tyLe: TyLeTinhTien;
  /** buoi_hoc_han_xu_ly_gio.phuHuynhXacNhan (mặc định 48). */
  gioPhuHuynhXacNhan: number;
  /** tai_chinh_lich_theo_thang.hanThanhToan (mặc định ngày 10). */
  ngayHanThanhToan: number;
}

const MA_THAM_SO_TAI_CHINH = [
  'hoc_vien_vang_khong_phep_phan_tram',
  'hoc_thu_khong_dat_thu_lao_phan_tram',
  'buoi_hoc_han_xu_ly_gio',
  'tai_chinh_lich_theo_thang',
] as const;

function phanTram(ma: string, giaTri: unknown): number {
  const so = soKhongAm(ma, giaTri);
  if (so > 100) {
    throw new InternalServerErrorException(
      `Tham số nghiệp vụ ${ma} phải nằm trong 0–100%`,
    );
  }
  return so;
}

function truongCua(ma: string, giaTri: unknown, truong: string): unknown {
  if (typeof giaTri !== 'object' || giaTri === null || Array.isArray(giaTri)) {
    throw new InternalServerErrorException(
      `Tham số nghiệp vụ ${ma} phải là object có trường ${truong}`,
    );
  }
  return (giaTri as Record<string, unknown>)[truong];
}

/** Đọc tỷ lệ và mốc thời gian tài chính từ ThamSoNghiepVu (Phụ lục A – Bảng 32). */
export async function docThamSoTaiChinh(
  db: Pick<Prisma.TransactionClient, 'thamSoNghiepVu'>,
): Promise<ThamSoTaiChinh> {
  const ts = await docThamSo(db, MA_THAM_SO_TAI_CHINH);
  const vangKhongPhep = ts.hoc_vien_vang_khong_phep_phan_tram;
  const ma = 'hoc_vien_vang_khong_phep_phan_tram';
  const ngayHan = soNguyenDuong(
    'tai_chinh_lich_theo_thang.hanThanhToan',
    truongCua(
      'tai_chinh_lich_theo_thang',
      ts.tai_chinh_lich_theo_thang,
      'hanThanhToan',
    ),
  );
  if (ngayHan > 28) {
    throw new InternalServerErrorException(
      'Tham số nghiệp vụ tai_chinh_lich_theo_thang.hanThanhToan phải từ 1 đến 28',
    );
  }
  return {
    tyLe: {
      hocPhiVangKhongPhep: phanTram(
        `${ma}.hocPhi`,
        truongCua(ma, vangKhongPhep, 'hocPhi'),
      ),
      thuLaoVangKhongPhep: phanTram(
        `${ma}.thuLao`,
        truongCua(ma, vangKhongPhep, 'thuLao'),
      ),
      thuLaoHocThuKhongDat: phanTram(
        'hoc_thu_khong_dat_thu_lao_phan_tram',
        ts.hoc_thu_khong_dat_thu_lao_phan_tram,
      ),
    },
    gioPhuHuynhXacNhan: soNguyenDuong(
      'buoi_hoc_han_xu_ly_gio.phuHuynhXacNhan',
      truongCua(
        'buoi_hoc_han_xu_ly_gio',
        ts.buoi_hoc_han_xu_ly_gio,
        'phuHuynhXacNhan',
      ),
    ),
    ngayHanThanhToan: ngayHan,
  };
}

const PHIEU_QUA_HAN_SYNC_TTL_MS = 60_000;
let lastPhieuQuaHanSyncKey = '';
let lastPhieuQuaHanSyncAt = 0;
let phieuQuaHanInFlight: Promise<number> | null = null;

/**
 * Phiếu đã phát hành, chưa thu đủ, đã qua hạn (giờ Việt Nam) → QUA_HAN (sơ đồ B4).
 * Không có cron trong MVP nên chạy trước khi đọc/ghi phiếu để trạng thái và bộ lọc luôn đúng;
 * throttle 60s/ngày ở runtime (tắt khi chạy VITEST) để tránh lặp UPDATE trên mọi GET.
 */
export async function capNhatPhieuQuaHan(
  db: Pick<Prisma.TransactionClient, 'phieuHocPhi'>,
  homNay: string,
): Promise<number> {
  const useThrottle = !process.env.VITEST;
  if (useThrottle) {
    const now = Date.now();
    if (
      lastPhieuQuaHanSyncKey === homNay &&
      now - lastPhieuQuaHanSyncAt < PHIEU_QUA_HAN_SYNC_TTL_MS
    ) {
      return 0;
    }
    if (phieuQuaHanInFlight) {
      return phieuQuaHanInFlight;
    }
  }

  const task = db.phieuHocPhi
    .updateMany({
      where: {
        trangThai: { in: ['DA_PHAT_HANH', 'THANH_TOAN_MOT_PHAN'] },
        hanThanhToan: { lt: ngaySangDate(homNay) },
        conNo: { gt: 0 },
      },
      data: { trangThai: 'QUA_HAN' },
    })
    .then((kq) => {
      if (useThrottle) {
        lastPhieuQuaHanSyncKey = homNay;
        lastPhieuQuaHanSyncAt = Date.now();
      }
      return kq.count;
    })
    .finally(() => {
      phieuQuaHanInFlight = null;
    });

  if (useThrottle) {
    phieuQuaHanInFlight = task;
  }
  return task;
}

/** Khóa dòng phiếu học phí trong transaction (thu tiền, phát hành, điều chỉnh đồng thời phải chờ). */
export async function khoaPhieuHocPhi(
  tx: Prisma.TransactionClient,
  id: number,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "PhieuHocPhi" WHERE id = ${id} FOR UPDATE`;
}

export async function khoaBangThuLao(
  tx: Prisma.TransactionClient,
  id: number,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "BangThuLao" WHERE id = ${id} FOR UPDATE`;
}

/** Lý do / mã giao dịch: bỏ khoảng trắng hai đầu, chuỗi rỗng → null. */
export function chuanHoaChuoi(
  giaTri: string | undefined | null,
): string | null {
  const s = giaTri?.trim();
  return s ? s : null;
}
