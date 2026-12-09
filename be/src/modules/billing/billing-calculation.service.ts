import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  dateSangNgay,
  homNayTaiVietNam,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CalculateMonthDto,
  MonthlyCalculationResultDto,
  PayrollCalculationSummaryDto,
  TuitionCalculationSummaryDto,
} from './dto/calculate-month.dto.js';
import {
  type BuoiNguon,
  type DongHocPhiKeHoach,
  type DongThuLaoKeHoach,
  type KeHoachTinhTien,
  gomTheo,
  lapKeHoachTinhTien,
} from './ke-hoach-tinh-tien.js';
import {
  cacMaTheoKy,
  hanThanhToanMacDinh,
  khoangThoiGianKy,
  laKyTuongLai,
  moc48GioTuDongXacNhan,
  tienToMaKy,
  tongHopThuLao,
  tongTienPhieu,
  trongHieuLuc,
  thucNhanThuLao,
} from './quy-tac-tinh-tien.js';
import {
  GHI_CHU_DIEM_DANH_TU_TAO,
  HanhDongTaiChinh,
  LOAI_DOI_TUONG_TAI_CHINH,
  docThamSoTaiChinh,
  layNhanVienId,
} from './tai-chinh.common.js';

type Tx = Prisma.TransactionClient;

/** Mọi lần tính học phí & thù lao chạy tuần tự (pg_advisory_xact_lock, nhả khi transaction kết thúc). */
const KHOA_TINH_TIEN_THANG = 'peasy:billing:calculate';

const BUOI_TINH_TIEN_SELECT = {
  id: true,
  lopHocId: true,
  giaSuThucDayId: true,
  phanCongThucDayId: true,
  thoiGianBatDau: true,
  thoiGianKetThuc: true,
  loai: true,
  trangThai: true,
  benNghi: true,
  ketQuaHocThu: true,
  chiTietBangThuLao: { select: { id: true } },
  xacNhan: { select: { nguoiThanhToanId: true, trangThai: true } },
  diemDanh: {
    select: {
      id: true,
      ghiDanhId: true,
      nguoiThanhToanId: true,
      trangThai: true,
      chiTietPhieuHocPhi: { select: { id: true } },
    },
  },
} satisfies Prisma.BuoiHocSelect;

type BuoiTinhTienRow = Prisma.BuoiHocGetPayload<{
  select: typeof BUOI_TINH_TIEN_SELECT;
}>;

interface PhieuKyRow {
  id: number;
  ma: string;
  nguoiThanhToanId: number;
  trangThai: string;
  dieuChinh: number | null;
  daThanhToan: number;
}

interface BangKyRow {
  id: number;
  ma: string;
  giaSuId: number;
  trangThai: string;
  dieuChinh: number | null;
  khauTru: number | null;
}

function tong(ds: readonly { thanhTien: number }[]): number {
  return ds.reduce((s, d) => s + d.thanhTien, 0);
}

function khongTrung(ds: readonly number[]): number[] {
  return [...new Set(ds)];
}

/**
 * Bản NHAP mà tính lại ra tổng âm: điều chỉnh/khấu trừ nhập từ trước lớn hơn số tiền mới
 * (ví dụ một buổi vừa bị phản đối hoặc đổi sang nghỉ có phép).
 */
function moTaBanNhapBiAm(
  keHoach: Pick<KeHoachTinhTien, 'hocPhi' | 'thuLao'>,
  phieuKy: readonly PhieuKyRow[],
  bangKy: readonly BangKyRow[],
): string[] {
  const moTa: string[] = [];
  const hocPhiTheoNguoi = gomTheo(keHoach.hocPhi, (d) => d.nguoiThanhToanId);
  for (const phieu of phieuKy) {
    if (phieu.trangThai !== 'NHAP' || phieu.dieuChinh === null) continue;
    const thanhTien = tong(hocPhiTheoNguoi.get(phieu.nguoiThanhToanId) ?? []);
    const tongTien = tongTienPhieu(thanhTien, phieu.dieuChinh);
    if (tongTien < 0) {
      moTa.push(
        `${phieu.ma} (thành tiền ${thanhTien}, điều chỉnh ${phieu.dieuChinh} → ${tongTien})`,
      );
    }
  }
  const thuLaoTheoGiaSu = gomTheo(keHoach.thuLao, (d) => d.giaSuId);
  for (const bang of bangKy) {
    if (bang.trangThai !== 'NHAP') continue;
    const { tongThuLao } = tongHopThuLao(
      thuLaoTheoGiaSu.get(bang.giaSuId) ?? [],
    );
    const thucNhan = thucNhanThuLao(tongThuLao, bang.dieuChinh, bang.khauTru);
    if (thucNhan < 0) {
      moTa.push(
        `${bang.ma} (thù lao ${tongThuLao}, điều chỉnh ${bang.dieuChinh ?? 0}, khấu trừ ${bang.khauTru ?? 0} → ${thucNhan})`,
      );
    }
  }
  return moTa;
}

export function sangBuoiNguon(row: BuoiTinhTienRow, bayGio: Date): BuoiNguon {
  return {
    id: row.id,
    lopHocId: row.lopHocId,
    giaSuThucDayId: row.giaSuThucDayId,
    phanCongThucDayId: row.phanCongThucDayId,
    ngay: homNayTaiVietNam(row.thoiGianBatDau),
    daKetThuc: row.thoiGianKetThuc.getTime() <= bayGio.getTime(),
    daGanBangThuLao: row.chiTietBangThuLao !== null,
    loai: row.loai,
    trangThai: row.trangThai,
    benNghi: row.benNghi,
    ketQuaHocThu: row.ketQuaHocThu,
    xacNhan: row.xacNhan,
    diemDanh: row.diemDanh.map((dd) => ({
      id: dd.id,
      ghiDanhId: dd.ghiDanhId,
      nguoiThanhToanId: dd.nguoiThanhToanId,
      trangThai: dd.trangThai,
      daGanPhieu: dd.chiTietPhieuHocPhi !== null,
    })),
  };
}

/**
 * Nút "Tính học phí & thù lao tháng" (Mục 6.7, A3–A4). Idempotent: phiếu/bảng NHAP của kỳ được
 * gỡ chi tiết và lập lại từ dữ liệu hiện tại (giữ điều chỉnh, khấu trừ); phiếu/bảng đã khóa
 * không bị đụng tới; @@unique(nguoiThanhToanId|giaSuId, kyThang) chặn phiếu trùng.
 */
@Injectable()
export class BillingCalculationService {
  constructor(private readonly prisma: PrismaService) {}

  async calculate(
    dto: CalculateMonthDto,
    user: AuthUser,
  ): Promise<MonthlyCalculationResultDto> {
    const bayGio = new Date();
    const ky = dto.kyThang;
    if (laKyTuongLai(ky, homNayTaiVietNam(bayGio))) {
      throw new BadRequestException(
        `Không tính được kỳ ${ky} vì là tháng trong tương lai (giờ Việt Nam)`,
      );
    }

    return this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${KHOA_TINH_TIEN_THANG}))::text AS khoa`;
        const nhanVienId = await layNhanVienId(tx, user.id);
        const thamSo = await docThamSoTaiChinh(tx);
        const { ketThuc } = khoangThoiGianKy(ky);

        // Phát hành / chốt / điều chỉnh đồng thời trên phiếu, bảng của kỳ phải chờ lần tính này.
        await tx.$queryRaw`SELECT id FROM "PhieuHocPhi" WHERE "kyThang" = ${ky} FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM "BangThuLao" WHERE "kyThang" = ${ky} FOR UPDATE`;

        // (1) Quá 48 giờ phụ huynh chưa phản hồi → TU_DONG_XAC_NHAN (Mục 6.6).
        const tuDong = await tx.xacNhanBuoiHoc.updateMany({
          where: {
            trangThai: 'CHUA_XAC_NHAN',
            buoiHoc: {
              trangThai: 'DA_DIEN_RA',
              thoiGianBatDau: { lt: ketThuc },
              thoiGianKetThuc: {
                lte: moc48GioTuDongXacNhan(bayGio, thamSo.gioPhuHuynhXacNhan),
              },
            },
          },
          data: { trangThai: 'TU_DONG_XAC_NHAN', thoiDiemPhanHoi: bayGio },
        });

        // (2) Phiếu/bảng hiện có của kỳ; gỡ chi tiết của bản NHAP để tính lại từ đầu.
        const phieuKy: PhieuKyRow[] = await tx.phieuHocPhi.findMany({
          where: { kyThang: ky },
          select: {
            id: true,
            ma: true,
            nguoiThanhToanId: true,
            trangThai: true,
            dieuChinh: true,
            daThanhToan: true,
          },
        });
        const bangKy: BangKyRow[] = await tx.bangThuLao.findMany({
          where: { kyThang: ky },
          select: {
            id: true,
            ma: true,
            giaSuId: true,
            trangThai: true,
            dieuChinh: true,
            khauTru: true,
          },
        });
        const idPhieuNhap = phieuKy
          .filter((p) => p.trangThai === 'NHAP')
          .map((p) => p.id);
        const idBangNhap = bangKy
          .filter((b) => b.trangThai === 'NHAP')
          .map((b) => b.id);
        // Snapshot chỉ đúng khi dòng còn nằm trong phiếu/bảng: gỡ trước, dòng còn được tính
        // sẽ ghi lại ở bước (5); dòng bị loại (đổi trạng thái, phản đối…) không còn kỳ/đơn giá cũ.
        if (idPhieuNhap.length > 0) {
          await tx.diemDanh.updateMany({
            where: {
              chiTietPhieuHocPhi: {
                is: { phieuHocPhiId: { in: idPhieuNhap } },
              },
            },
            data: { donGiaSnapshot: null, heSoTinhPhi: null },
          });
          await tx.chiTietPhieuHocPhi.deleteMany({
            where: { phieuHocPhiId: { in: idPhieuNhap } },
          });
        }
        if (idBangNhap.length > 0) {
          await tx.buoiHoc.updateMany({
            where: {
              chiTietBangThuLao: { is: { bangThuLaoId: { in: idBangNhap } } },
            },
            data: { thuLaoSnapshot: null, kyThuLao: null },
          });
          await tx.chiTietBangThuLao.deleteMany({
            where: { bangThuLaoId: { in: idBangNhap } },
          });
        }

        // (3) Buổi NGHI_KHONG_PHEP do học viên chưa có điểm danh → tạo dòng VANG_KHONG_PHEP.
        await this.taoDiemDanhHocVienNghi(tx, ketThuc, bayGio);

        // (4) Nạp buổi của kỳ này và các kỳ trước còn dòng chưa vào phiếu/bảng nào.
        const buoiRows = await tx.buoiHoc.findMany({
          where: {
            thoiGianBatDau: { lt: ketThuc },
            AND: [
              {
                OR: [
                  {
                    trangThai: {
                      in: ['DA_DIEN_RA', 'NGHI_KHONG_PHEP', 'CHO_XAC_NHAN'],
                    },
                  },
                  {
                    trangThai: 'CHUA_DIEN_RA',
                    thoiGianKetThuc: { lte: bayGio },
                  },
                ],
              },
              {
                OR: [
                  { chiTietBangThuLao: { is: null } },
                  { diemDanh: { some: { chiTietPhieuHocPhi: { is: null } } } },
                ],
              },
            ],
          },
          orderBy: [{ thoiGianBatDau: 'asc' }, { id: 'asc' }],
          select: BUOI_TINH_TIEN_SELECT,
        });

        const ghiDanhIds = khongTrung(
          buoiRows.flatMap((b) => b.diemDanh.map((dd) => dd.ghiDanhId)),
        );
        const lopHocIds = khongTrung(buoiRows.map((b) => b.lopHocId));
        const giaRows =
          ghiDanhIds.length > 0
            ? await tx.giaGhiDanh.findMany({
                where: { ghiDanhId: { in: ghiDanhIds } },
                select: {
                  ghiDanhId: true,
                  hieuLucTuNgay: true,
                  hocPhiMoiBuoi: true,
                },
              })
            : [];
        const phanCongRows =
          lopHocIds.length > 0
            ? await tx.phanCong.findMany({
                where: { lopHocId: { in: lopHocIds } },
                select: {
                  id: true,
                  lopHocId: true,
                  giaSuId: true,
                  hieuLucTuNgay: true,
                  hieuLucDenNgay: true,
                  thuLaoMoiBuoi: true,
                },
              })
            : [];

        // (5) Lập kế hoạch (thuần) rồi ghi xuống DB.
        const giaTheoGhiDanh = new Map<
          number,
          { hieuLucTuNgay: string; hocPhiMoiBuoi: number }[]
        >();
        for (const [ghiDanhId, ds] of gomTheo(giaRows, (g) => g.ghiDanhId)) {
          giaTheoGhiDanh.set(
            ghiDanhId,
            ds.map((g) => ({
              hieuLucTuNgay: dateSangNgay(g.hieuLucTuNgay),
              hocPhiMoiBuoi: g.hocPhiMoiBuoi,
            })),
          );
        }
        const keHoach = lapKeHoachTinhTien({
          buoi: buoiRows.map((b) => sangBuoiNguon(b, bayGio)),
          giaGhiDanh: giaTheoGhiDanh,
          phanCong: phanCongRows.map((pc) => ({
            id: pc.id,
            lopHocId: pc.lopHocId,
            giaSuId: pc.giaSuId,
            tuNgay: dateSangNgay(pc.hieuLucTuNgay),
            denNgay: pc.hieuLucDenNgay ? dateSangNgay(pc.hieuLucDenNgay) : null,
            thuLaoMoiBuoi: pc.thuLaoMoiBuoi,
          })),
          tyLe: thamSo.tyLe,
          nguoiThanhToanDaKhoa: new Set(
            phieuKy
              .filter((p) => p.trangThai !== 'NHAP')
              .map((p) => p.nguoiThanhToanId),
          ),
          giaSuDaKhoa: new Set(
            bangKy.filter((b) => b.trangThai !== 'NHAP').map((b) => b.giaSuId),
          ),
        });

        const biAm = moTaBanNhapBiAm(keHoach, phieuKy, bangKy);
        if (biAm.length > 0) {
          // Không tự bỏ điều chỉnh/khấu trừ người dùng đã nhập: hủy cả lần tính để họ sửa.
          throw new ConflictException(
            `Tính lại làm tổng tiền bị âm nên chưa ghi gì: ${biAm.join('; ')}. ` +
              'Sửa điều chỉnh/khấu trừ của bản nháp rồi tính lại.',
          );
        }

        const hocPhi = await this.ghiPhieuHocPhi(tx, {
          ky,
          dong: keHoach.hocPhi,
          phieuKy,
          nhanVienId,
          bayGio,
          hanThanhToan: hanThanhToanMacDinh(ky, thamSo.ngayHanThanhToan),
        });
        const thuLao = await this.ghiBangThuLao(tx, {
          ky,
          dong: keHoach.thuLao,
          bangKy,
        });

        const ketQua: MonthlyCalculationResultDto = {
          kyThang: ky,
          soBuoiTuDongXacNhan: tuDong.count,
          soBuoiChuaDuDieuKien: keHoach.soBuoiChuaDuDieuKien,
          hocPhi,
          thuLao,
          thoiDiemTinh: bayGio.toISOString(),
        };
        await tx.nhatKyThayDoi.createMany({
          data: [
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: HanhDongTaiChinh.TINH_HOC_PHI_THU_LAO,
              loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.KY,
              maBanGhi: ky,
              truong: 'ketQuaTinh',
              giaTriMoi: ketQua,
            }),
          ],
        });
        return ketQua;
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
  }

  /**
   * NGHI_KHONG_PHEP do học viên (lớp nhóm: cả lớp cùng vắng) vẫn thu 50% học phí, mà chi tiết
   * phiếu gắn theo DiemDanh → tạo DiemDanh VANG_KHONG_PHEP cho từng học viên ghi danh hiệu lực
   * hôm đó, kèm XacNhanBuoiHoc TU_DONG_XAC_NHAN (khóa ngoại của DiemDanh) nếu chưa có.
   */
  private async taoDiemDanhHocVienNghi(
    tx: Tx,
    ketThuc: Date,
    bayGio: Date,
  ): Promise<number> {
    const buoiNghi = await tx.buoiHoc.findMany({
      where: {
        thoiGianBatDau: { lt: ketThuc },
        trangThai: 'NGHI_KHONG_PHEP',
        benNghi: 'HOC_VIEN',
        diemDanh: { none: {} },
      },
      select: {
        id: true,
        lopHocId: true,
        thoiGianBatDau: true,
        xacNhan: { select: { nguoiThanhToanId: true } },
      },
    });
    if (buoiNghi.length === 0) return 0;

    const ghiDanh = await tx.ghiDanh.findMany({
      where: { lopHocId: { in: khongTrung(buoiNghi.map((b) => b.lopHocId)) } },
      select: {
        id: true,
        lopHocId: true,
        hocVienId: true,
        nguoiThanhToanId: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
      },
    });

    const xacNhanMoi: Prisma.XacNhanBuoiHocCreateManyInput[] = [];
    const diemDanhMoi: Prisma.DiemDanhCreateManyInput[] = [];
    for (const buoi of buoiNghi) {
      const ngay = homNayTaiVietNam(buoi.thoiGianBatDau);
      const daCoXacNhan = new Set(buoi.xacNhan.map((x) => x.nguoiThanhToanId));
      const hieuLuc = ghiDanh.filter(
        (gd) =>
          gd.lopHocId === buoi.lopHocId &&
          trongHieuLuc(
            {
              tuNgay: dateSangNgay(gd.hieuLucTuNgay),
              denNgay: gd.hieuLucDenNgay
                ? dateSangNgay(gd.hieuLucDenNgay)
                : null,
            },
            ngay,
          ),
      );
      for (const gd of hieuLuc) {
        if (!daCoXacNhan.has(gd.nguoiThanhToanId)) {
          daCoXacNhan.add(gd.nguoiThanhToanId);
          xacNhanMoi.push({
            buoiHocId: buoi.id,
            nguoiThanhToanId: gd.nguoiThanhToanId,
            trangThai: 'TU_DONG_XAC_NHAN',
            thoiDiemPhanHoi: bayGio,
          });
        }
        diemDanhMoi.push({
          buoiHocId: buoi.id,
          lopHocId: buoi.lopHocId,
          ghiDanhId: gd.id,
          hocVienId: gd.hocVienId,
          nguoiThanhToanId: gd.nguoiThanhToanId,
          trangThai: 'VANG_KHONG_PHEP',
          ghiChu: GHI_CHU_DIEM_DANH_TU_TAO,
        });
      }
    }
    if (xacNhanMoi.length > 0) {
      await tx.xacNhanBuoiHoc.createMany({
        data: xacNhanMoi,
        skipDuplicates: true,
      });
    }
    if (diemDanhMoi.length > 0) {
      await tx.diemDanh.createMany({ data: diemDanhMoi, skipDuplicates: true });
    }
    return diemDanhMoi.length;
  }

  /**
   * Phiếu học phí theo người thanh toán. Người chỉ có dòng 0% (vắng có phép, học thử không đạt)
   * mà chưa có phiếu nháp kèm điều chỉnh thì không lập phiếu 0 đồng.
   */
  private async ghiPhieuHocPhi(
    tx: Tx,
    thamSo: {
      ky: string;
      dong: readonly DongHocPhiKeHoach[];
      phieuKy: readonly PhieuKyRow[];
      nhanVienId: number;
      bayGio: Date;
      hanThanhToan: string;
    },
  ): Promise<TuitionCalculationSummaryDto> {
    const { ky, phieuKy } = thamSo;
    const phieuTheoNguoi = new Map(phieuKy.map((p) => [p.nguoiThanhToanId, p]));
    const theoNguoi = gomTheo(thamSo.dong, (d) => d.nguoiThanhToanId);
    for (const [nguoiId, dong] of theoNguoi) {
      const phieu = phieuTheoNguoi.get(nguoiId);
      const coTien = dong.some((d) => d.heSo > 0);
      const giuVi = phieu?.trangThai === 'NHAP' && phieu.dieuChinh !== null;
      if (!coTien && !giuVi) theoNguoi.delete(nguoiId);
    }

    const ketQua: TuitionCalculationSummaryDto = {
      soPhieuTaoMoi: 0,
      soPhieuTinhLai: 0,
      soPhieuDaKhoa: phieuKy.filter((p) => p.trangThai !== 'NHAP').length,
      tongTienNhap: 0,
    };
    const dongDaGhi: DongHocPhiKeHoach[] = [];

    for (const phieu of phieuKy.filter((p) => p.trangThai === 'NHAP')) {
      const dong = theoNguoi.get(phieu.nguoiThanhToanId) ?? [];
      if (dong.length === 0 && phieu.dieuChinh === null) {
        // Phiếu nháp không còn dòng nào và không có điều chỉnh: bỏ để không giữ chỗ kỳ.
        await tx.phieuHocPhi.delete({ where: { id: phieu.id } });
        continue;
      }
      ketQua.soPhieuTinhLai += 1;
      const tongTien = tongTienPhieu(tong(dong), phieu.dieuChinh);
      await tx.phieuHocPhi.update({
        where: { id: phieu.id },
        data: { tongTien, conNo: tongTien - phieu.daThanhToan },
      });
      await this.ghiChiTietPhieu(tx, phieu.id, dong);
      dongDaGhi.push(...dong);
      ketQua.tongTienNhap += tongTien;
    }

    const nguoiCanPhieuMoi = [...theoNguoi.keys()]
      .filter((id) => !phieuTheoNguoi.has(id))
      .sort((a, b) => a - b);
    if (nguoiCanPhieuMoi.length > 0) {
      const maHienCo = await tx.phieuHocPhi.findMany({
        where: { ma: { startsWith: tienToMaKy('HP', ky) } },
        select: { ma: true },
      });
      const cacMa = cacMaTheoKy(
        'HP',
        ky,
        maHienCo.map((p) => p.ma),
        nguoiCanPhieuMoi.length,
      );
      for (const [i, nguoiId] of nguoiCanPhieuMoi.entries()) {
        const dong = theoNguoi.get(nguoiId) ?? [];
        const tongTien = tong(dong);
        const phieu = await tx.phieuHocPhi.create({
          data: {
            ma: cacMa[i],
            nguoiThanhToanId: nguoiId,
            kyThang: ky,
            nguoiLapId: thamSo.nhanVienId,
            ngayLap: thamSo.bayGio,
            hanThanhToan: ngaySangDate(thamSo.hanThanhToan),
            tongTien,
            conNo: tongTien,
            trangThai: 'NHAP',
          },
          select: { id: true },
        });
        await this.ghiChiTietPhieu(tx, phieu.id, dong);
        dongDaGhi.push(...dong);
        ketQua.soPhieuTaoMoi += 1;
        ketQua.tongTienNhap += tongTien;
      }
    }

    // Snapshot đơn giá + hệ số vào DiemDanh để đổi giá sau này không lệch kỳ này (A1).
    for (const nhom of gomTheo(
      dongDaGhi,
      (d) => `${d.donGia}:${d.heSo}`,
    ).values()) {
      await tx.diemDanh.updateMany({
        where: { id: { in: nhom.map((d) => d.diemDanhId) } },
        data: { donGiaSnapshot: nhom[0].donGia, heSoTinhPhi: nhom[0].heSo },
      });
    }
    return ketQua;
  }

  private async ghiChiTietPhieu(
    tx: Tx,
    phieuHocPhiId: number,
    dong: readonly DongHocPhiKeHoach[],
  ): Promise<void> {
    if (dong.length === 0) return;
    await tx.chiTietPhieuHocPhi.createMany({
      data: dong.map((d) => ({
        phieuHocPhiId,
        diemDanhId: d.diemDanhId,
        donGiaSnapshot: d.donGia,
        heSoTinhPhi: d.heSo,
        thanhTien: d.thanhTien,
      })),
    });
  }

  /** Bảng thù lao theo gia sư thực dạy (kể cả dạy thay). */
  private async ghiBangThuLao(
    tx: Tx,
    thamSo: {
      ky: string;
      dong: readonly DongThuLaoKeHoach[];
      bangKy: readonly BangKyRow[];
    },
  ): Promise<PayrollCalculationSummaryDto> {
    const { ky, bangKy } = thamSo;
    const bangTheoGiaSu = new Map(bangKy.map((b) => [b.giaSuId, b]));
    const theoGiaSu = gomTheo(thamSo.dong, (d) => d.giaSuId);
    const ketQua: PayrollCalculationSummaryDto = {
      soBangTaoMoi: 0,
      soBangTinhLai: 0,
      soBangDaKhoa: bangKy.filter((b) => b.trangThai !== 'NHAP').length,
      tongThucNhanNhap: 0,
    };
    const dongDaGhi: DongThuLaoKeHoach[] = [];

    for (const bang of bangKy.filter((b) => b.trangThai === 'NHAP')) {
      const dong = theoGiaSu.get(bang.giaSuId) ?? [];
      if (
        dong.length === 0 &&
        bang.dieuChinh === null &&
        bang.khauTru === null
      ) {
        await tx.bangThuLao.delete({ where: { id: bang.id } });
        continue;
      }
      ketQua.soBangTinhLai += 1;
      const tongHop = tongHopThuLao(dong);
      const thucNhan = thucNhanThuLao(
        tongHop.tongThuLao,
        bang.dieuChinh,
        bang.khauTru,
      );
      await tx.bangThuLao.update({
        where: { id: bang.id },
        data: {
          soBuoiDaDay: tongHop.soBuoiDaDay,
          soBuoiHvNghiKhongPhep: tongHop.soBuoiHvNghiKhongPhep,
          tongThuLao: tongHop.tongThuLao,
          thucNhan,
        },
      });
      await this.ghiChiTietBang(tx, bang.id, dong);
      dongDaGhi.push(...dong);
      ketQua.tongThucNhanNhap += thucNhan;
    }

    const giaSuCanBangMoi = [...theoGiaSu.keys()]
      .filter((id) => !bangTheoGiaSu.has(id))
      .sort((a, b) => a - b);
    if (giaSuCanBangMoi.length > 0) {
      const maHienCo = await tx.bangThuLao.findMany({
        where: { ma: { startsWith: tienToMaKy('TL', ky) } },
        select: { ma: true },
      });
      const cacMa = cacMaTheoKy(
        'TL',
        ky,
        maHienCo.map((b) => b.ma),
        giaSuCanBangMoi.length,
      );
      for (const [i, giaSuId] of giaSuCanBangMoi.entries()) {
        const dong = theoGiaSu.get(giaSuId) ?? [];
        const tongHop = tongHopThuLao(dong);
        const bang = await tx.bangThuLao.create({
          data: {
            ma: cacMa[i],
            giaSuId,
            kyThang: ky,
            soBuoiDaDay: tongHop.soBuoiDaDay,
            soBuoiHvNghiKhongPhep: tongHop.soBuoiHvNghiKhongPhep,
            tongThuLao: tongHop.tongThuLao,
            thucNhan: tongHop.tongThuLao,
            trangThai: 'NHAP',
          },
          select: { id: true },
        });
        await this.ghiChiTietBang(tx, bang.id, dong);
        dongDaGhi.push(...dong);
        ketQua.soBangTaoMoi += 1;
        ketQua.tongThucNhanNhap += tongHop.tongThuLao;
      }
    }

    // Snapshot thù lao/buổi (đơn giá, không phải số tiền sau hệ số) + kỳ thù lao vào BuoiHoc (A1).
    for (const nhom of gomTheo(dongDaGhi, (d) => d.thuLao).values()) {
      await tx.buoiHoc.updateMany({
        where: { id: { in: nhom.map((d) => d.buoiHocId) } },
        data: { thuLaoSnapshot: nhom[0].thuLao, kyThuLao: ky },
      });
    }
    return ketQua;
  }

  private async ghiChiTietBang(
    tx: Tx,
    bangThuLaoId: number,
    dong: readonly DongThuLaoKeHoach[],
  ): Promise<void> {
    if (dong.length === 0) return;
    await tx.chiTietBangThuLao.createMany({
      data: dong.map((d) => ({
        bangThuLaoId,
        buoiHocId: d.buoiHocId,
        thuLaoSnapshot: d.thuLao,
        heSoThuLao: d.heSo,
        thanhTien: d.thanhTien,
      })),
    });
  }
}
