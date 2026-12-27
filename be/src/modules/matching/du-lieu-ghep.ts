import type { Prisma } from '@prisma/client';
import {
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import {
  type HinhThucHoc,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import {
  dateSangNgay,
  homNayTaiVietNam,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import {
  docThamSo,
  soKhongAm,
  soNguyenDuong,
} from '../../common/tham-so-nghiep-vu.js';
import {
  type KhoangBan,
  type KhoangTuan,
  congNgay,
  dauNgayVietNam,
  docKhungGio,
  khoangNgayCuaBuoi,
  khoangTuanCuaKhung,
} from './quy-tac-ghep.js';

/**
 * Nạp dữ liệu cho tiêu chí ghép. Các hàm nhận `db` để dùng được cả ngoài lẫn
 * trong giao dịch (kiểm lại lúc gia sư NHAN sau khi khóa dòng GiaSu).
 */
type Db = Prisma.TransactionClient;

export interface ThamSoGhep {
  soLopToiDa: number;
  demPhut: number;
  soHoSoToiDa: number;
  hanPhanHoiGio: number;
  phiDichVuPhanTram: number;
}

const SO_LOP = 'gia_su_so_lop_hoat_dong_toi_da';
const DEM_DI_CHUYEN = 'lich_dem_di_chuyen_phut';
const SO_HO_SO = 'de_xuat_so_ho_so_toi_da';
const HAN_PHAN_HOI = 'gia_su_han_phan_hoi_loi_moi_gio';
const PHI_DICH_VU = 'phi_dich_vu_vi_du';

export async function docThamSoGhep(
  db: Pick<Db, 'thamSoNghiepVu'>,
): Promise<ThamSoGhep> {
  const ts = await docThamSo(db, [
    SO_LOP,
    DEM_DI_CHUYEN,
    SO_HO_SO,
    HAN_PHAN_HOI,
    PHI_DICH_VU,
  ]);
  const phiDichVu = ts[PHI_DICH_VU] as { phanTram?: unknown } | null;
  return {
    soLopToiDa: soNguyenDuong(SO_LOP, ts[SO_LOP]),
    demPhut: soKhongAm(DEM_DI_CHUYEN, ts[DEM_DI_CHUYEN]),
    soHoSoToiDa: soNguyenDuong(SO_HO_SO, ts[SO_HO_SO]),
    hanPhanHoiGio: soNguyenDuong(HAN_PHAN_HOI, ts[HAN_PHAN_HOI]),
    phiDichVuPhanTram: soKhongAm(PHI_DICH_VU, phiDichVu?.phanTram),
  };
}

// ---------- Lịch dạy và số lớp ----------

/** Lớp tính vào giới hạn của gia sư; TAM_DUNG có tính (Đức chốt 01/12) vì sẽ học lại. */
const LOP_DANG_HOAT_DONG = ['HOC_THU', 'DANG_HOC', 'TAM_DUNG'] as const;
const LOP_TINH_KINH_NGHIEM = ['DANG_HOC', 'TAM_DUNG', 'KET_THUC'] as const;
/** Buổi không chiếm lịch, cùng điều kiện với ràng buộc EXCLUDE của BuoiHoc. */
const BUOI_KHONG_CHIEM_LICH = [
  'HUY',
  'NGHI_CO_PHEP',
  'NGHI_KHONG_PHEP',
] as const;

export interface LichDay {
  lichBan: KhoangBan[];
  soLopDangDay: number;
}

/** Prisma đọc cột TIME thành Date ngày 1970-01-01 theo UTC. */
function phutCuaGio(gio: Date): number {
  return gio.getUTCHours() * 60 + gio.getUTCMinutes();
}

/** LichRanh / LichHocCoDinh (cột TIME) → khoảng theo phút. */
export function khoangTuanCuaLich(lich: {
  thu: number;
  gioBatDau: Date;
  gioKetThuc: Date;
}): KhoangTuan {
  return {
    thu: lich.thu,
    bd: phutCuaGio(lich.gioBatDau),
    kt: phutCuaGio(lich.gioKetThuc),
  };
}

/**
 * Lịch dạy hiện có của từng gia sư, gồm: lịch cố định của lớp đang phụ trách
 * (kể cả dạy thay), các buổi sắp tới trong tuần bắt đầu (học thử, học bù, buổi dời)
 * và các lời mời đã NHAN mà NV chưa tạo lớp (giữ chỗ để không nhận hai yêu cầu trùng giờ).
 */
export async function taiLichDay(
  db: Pick<Db, 'phanCong' | 'buoiHoc' | 'deXuatGiaSu'>,
  giaSuIds: readonly number[],
  bayGio: Date,
  ngayMuonBatDau: Date | null = null,
  options: { chiLichCoDinh?: boolean } = {},
): Promise<Map<number, LichDay>> {
  const theoGiaSu = new Map<number, LichDay & { lopIds: Set<number> }>(
    giaSuIds.map((id) => [
      id,
      { lichBan: [], soLopDangDay: 0, lopIds: new Set() },
    ]),
  );
  if (giaSuIds.length === 0) return theoGiaSu;

  const trongDanhSach = { in: [...giaSuIds] };
  const homNay = homNayTaiVietNam(bayGio);
  const ngayMongMuon = ngayMuonBatDau ? dateSangNgay(ngayMuonBatDau) : null;
  const ngayTu = ngayMongMuon && ngayMongMuon > homNay ? ngayMongMuon : homNay;
  const mocTu = new Date(
    Math.max(bayGio.getTime(), dauNgayVietNam(ngayTu).getTime()),
  );
  // Bắt đầu từ hôm nay thì khung cùng thứ đã qua giờ hiện tại sẽ rơi vào hôm nay + 7.
  const mocDen = dauNgayVietNam(congNgay(ngayTu, ngayTu === homNay ? 8 : 7));

  // hieuLucDenNgay là mốc mở '[)' như ràng buộc daterange trong migration.
  const conHieuLuc = [
    { hieuLucDenNgay: null },
    {
      hieuLucDenNgay: {
        gt: ngaySangDate(options.chiLichCoDinh ? ngayTu : homNay),
      },
    },
  ];
  const [phanCong, buoiHoc, daNhan] = await Promise.all([
    db.phanCong.findMany({
      where: {
        giaSuId: trongDanhSach,
        OR: conHieuLuc,
        lopHoc: { trangThai: { in: [...LOP_DANG_HOAT_DONG] } },
      },
      select: {
        giaSuId: true,
        loai: true,
        lopHocId: true,
        lopHoc: {
          select: {
            hinhThuc: true,
            diaDiem: true,
            lichHocCoDinh: {
              where: { OR: conHieuLuc },
              select: { thu: true, gioBatDau: true, gioKetThuc: true },
            },
          },
        },
      },
    }),
    options.chiLichCoDinh
      ? []
      : db.buoiHoc.findMany({
          where: {
            giaSuThucDayId: trongDanhSach,
            thoiGianKetThuc: { gt: mocTu },
            thoiGianBatDau: { lt: mocDen },
            trangThai: { notIn: [...BUOI_KHONG_CHIEM_LICH] },
          },
          select: {
            giaSuThucDayId: true,
            thoiGianBatDau: true,
            thoiGianKetThuc: true,
            lopHoc: { select: { hinhThuc: true, diaDiem: true } },
          },
        }),
    db.deXuatGiaSu.findMany({
      where: {
        giaSuId: trongDanhSach,
        phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
        phanHoiGiaSu: PhanHoiDeXuatGiaSu.NHAN,
        yeuCau: { trangThai: TrangThaiYeuCau.DANG_HOC_THU },
      },
      select: {
        giaSuId: true,
        yeuCau: {
          select: {
            hinhThuc: true,
            diaChi: true,
            khungGioMongMuon: true,
            lopHoc: { select: { phanCong: { select: { giaSuId: true } } } },
          },
        },
      },
    }),
  ]);

  const themBan = (
    giaSuId: number,
    khoang: readonly (KhoangTuan & { ngay?: string })[],
    hinhThuc: string,
    diaDiem: string | null,
  ) => {
    theoGiaSu.get(giaSuId)?.lichBan.push(
      ...khoang.map((k) => ({
        ...k,
        hinhThuc: hinhThuc as HinhThucHoc,
        diaDiem,
      })),
    );
  };

  for (const { giaSuId, loai, lopHocId, lopHoc } of phanCong) {
    const khoang = lopHoc.lichHocCoDinh.map(khoangTuanCuaLich);
    themBan(giaSuId, khoang, lopHoc.hinhThuc, lopHoc.diaDiem);
    if (loai === 'CHINH') theoGiaSu.get(giaSuId)?.lopIds.add(lopHocId);
  }
  for (const buoi of buoiHoc) {
    const khoang = khoangNgayCuaBuoi(buoi.thoiGianBatDau, buoi.thoiGianKetThuc);
    const { hinhThuc, diaDiem } = buoi.lopHoc;
    themBan(buoi.giaSuThucDayId, khoang, hinhThuc, diaDiem);
  }
  for (const lich of theoGiaSu.values()) lich.soLopDangDay = lich.lopIds.size;

  for (const { giaSuId, yeuCau } of daNhan) {
    const daCoLop = yeuCau.lopHoc.some((lop) =>
      lop.phanCong.some((pc) => pc.giaSuId === giaSuId),
    );
    const lich = theoGiaSu.get(giaSuId);
    if (daCoLop || !lich) continue;
    lich.soLopDangDay += 1;
    const khoang = docKhungGio(yeuCau.khungGioMongMuon).map(khoangTuanCuaKhung);
    themBan(giaSuId, khoang, yeuCau.hinhThuc, yeuCau.diaChi);
  }

  return new Map(
    [...theoGiaSu].map(([id, { lichBan, soLopDangDay }]) => [
      id,
      { lichBan, soLopDangDay },
    ]),
  );
}

/** Số lớp đã/đang dạy cùng môn, cùng cấp (Bảng 16 – kinh nghiệm); không có thì thiếu khóa. */
export async function taiSoLopCungMonCap(
  db: Pick<Db, 'phanCong'>,
  giaSuIds: readonly number[],
  monHocId: number,
  capHoc: string,
): Promise<Map<number, number>> {
  if (giaSuIds.length === 0) return new Map();
  const phanCong = await db.phanCong.findMany({
    where: {
      giaSuId: { in: [...giaSuIds] },
      loai: 'CHINH',
      lopHoc: {
        monHocId,
        capHoc,
        trangThai: { in: [...LOP_TINH_KINH_NGHIEM] },
      },
    },
    select: { giaSuId: true, lopHocId: true },
  });
  const theoGiaSu = new Map<number, Set<number>>();
  for (const { giaSuId, lopHocId } of phanCong) {
    const lop = theoGiaSu.get(giaSuId) ?? new Set<number>();
    theoGiaSu.set(giaSuId, lop.add(lopHocId));
  }
  return new Map([...theoGiaSu].map(([id, lop]) => [id, lop.size]));
}
