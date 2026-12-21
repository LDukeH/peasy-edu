import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  LoaiDongLop,
  TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import {
  congNgay,
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { docThamSo, soNguyenDuong } from '../../common/tham-so-nghiep-vu.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TRANG_THAI_PHIEU_DA_KHOA } from '../billing/quy-tac-tinh-tien.js';
import { docThamSoTaiChinh } from '../billing/tai-chinh.common.js';
import { anhXaTomTatBuoiHoc } from './class.mapper.js';
import type {
  ClosurePreviewDto,
  ClosurePreviewQueryDto,
  CloseClassDto,
  CloseClassResponseDto,
  PauseClassDto,
  PauseClassResponseDto,
  PausePreviewDto,
  PausePreviewQueryDto,
  ResumeClassDto,
  ResumeClassResponseDto,
} from './dto/class-lifecycle.dto.js';
import {
  type BuoiQuyetToan,
  type GhiDanhQuyetToan,
  type GiaTriNhatKyTamDung,
  HanhDongVongDoiLop,
  LOAI_DOI_TUONG_LOP_HOC,
  MA_THAM_SO_TAM_DUNG_TOI_DA,
  TRUONG_NHAT_KY_DONG_LOP,
  TRUONG_NHAT_KY_TAM_DUNG,
  chonBuoiHuyKhiTamDung,
  chonNgayHocCuoi,
  docThongTinTamDung,
  kiemTraKhoangTamDung,
  kiemTraNgayHocLai,
  loaiDongDuocPhep,
  ngayHocCuoiGoiY,
  ngayKetThucHieuLuc,
  tinhQuyetToanDongLop,
} from './quy-tac-vong-doi-lop.js';

type Db = Pick<Prisma.TransactionClient, 'buoiHoc' | 'ghiDanh'>;

const BUOI_VONG_DOI_SELECT = {
  id: true,
  ma: true,
  thoiGianBatDau: true,
  thoiGianKetThuc: true,
  loai: true,
  trangThai: true,
  benNghi: true,
  ketQuaHocThu: true,
} satisfies Prisma.BuoiHocSelect;

const LOP_SELECT = { id: true, ma: true, trangThai: true } as const;

/**
 * Vòng đời lớp sau học thử (BL-01, sơ đồ B2): tạm dừng ≤ 30 ngày, học lại, kết thúc, hủy và quyết toán đến buổi cuối.
 * Bảng 9 "Lớp học": DIEU_PHOI thao tác; QUAN_LY chỉ xem bản xem trước.
 */
@Injectable()
export class ClassLifecycleService {
  constructor(private readonly prisma: PrismaService) {}

  async previewPause(
    id: number,
    query: PausePreviewQueryDto,
  ): Promise<PausePreviewDto> {
    const lop = await this.timLop(this.prisma, id);
    kiemTraCoTheTamDung(lop.trangThai);

    const bayGio = new Date();
    const soNgayToiDa = await docSoNgayTamDungToiDa(this.prisma);
    const soNgayTamDung = kiemTraKhoangTamDung({
      tuNgay: query.tuNgay,
      ngayHocLai: query.ngayHocLai,
      homNay: homNayTaiVietNam(bayGio),
      soNgayToiDa,
    });
    const buoi = await napBuoiCoTheHuy(this.prisma, id, query.tuNgay);
    const chon = chonBuoiHuyKhiTamDung(
      buoi,
      query.tuNgay,
      query.ngayHocLai,
      bayGio,
    );

    return {
      lopHocId: lop.id,
      maLopHoc: lop.ma,
      tuNgay: query.tuNgay,
      ngayHocLai: query.ngayHocLai,
      soNgayTamDung,
      soNgayToiDa,
      buoiSeHuy: chon.map((c) =>
        Object.assign(anhXaTomTatBuoiHoc(c.buoi), {
          trongThoiGianTamDung: c.trongThoiGianTamDung,
        }),
      ),
    };
  }

  async pause(
    id: number,
    dto: PauseClassDto,
    user: AuthUser,
  ): Promise<PauseClassResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;
      const lop = await this.timLop(tx, id);
      kiemTraCoTheTamDung(lop.trangThai);

      const bayGio = new Date();
      const homNay = homNayTaiVietNam(bayGio);
      const soNgayToiDa = await docSoNgayTamDungToiDa(tx);
      kiemTraKhoangTamDung({
        tuNgay: dto.tuNgay,
        ngayHocLai: dto.ngayHocLai,
        homNay,
        soNgayToiDa,
      });

      const buoi = await napBuoiCoTheHuy(tx, id, dto.tuNgay);
      const ids = chonBuoiHuyKhiTamDung(
        buoi,
        dto.tuNgay,
        dto.ngayHocLai,
        bayGio,
      ).map((c) => c.buoi.id);
      const soBuoiDaHuy =
        ids.length > 0
          ? (
              await tx.buoiHoc.updateMany({
                where: { id: { in: ids }, trangThai: 'CHUA_DIEN_RA' },
                data: { trangThai: 'HUY' },
              })
            ).count
          : 0;

      await tx.lopHoc.update({
        where: { id },
        data: {
          trangThai: TrangThaiLopHoc.TAM_DUNG,
          lyDoTamDungHoacHuy: dto.lyDo,
        },
      });

      const tamDung: GiaTriNhatKyTamDung = {
        nhomLyDo: dto.nhomLyDo,
        tuNgay: dto.tuNgay,
        ngayHocLaiDuKien: dto.ngayHocLai,
        soNgayToiDa,
      };
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongVongDoiLop.TAM_DUNG,
            loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
            maBanGhi: lop.ma,
            truong: 'trangThai',
            giaTriCu: lop.trangThai,
            giaTriMoi: TrangThaiLopHoc.TAM_DUNG,
            lyDo: dto.lyDo,
          }),
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongVongDoiLop.TAM_DUNG,
            loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
            maBanGhi: lop.ma,
            truong: TRUONG_NHAT_KY_TAM_DUNG,
            giaTriMoi: { ...tamDung, soBuoiDaHuy },
            lyDo: dto.lyDo,
          }),
        ],
      });

      return {
        lopHocId: lop.id,
        maLopHoc: lop.ma,
        trangThai: TrangThaiLopHoc.TAM_DUNG,
        tamDung: docThongTinTamDung(tamDung, dto.lyDo, homNay)!,
        soBuoiDaHuy,
      };
    });
  }

  async resume(
    id: number,
    dto: ResumeClassDto,
    user: AuthUser,
  ): Promise<ResumeClassResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;
      const lop = await this.timLop(tx, id);
      if (lop.trangThai !== TrangThaiLopHoc.TAM_DUNG) {
        throw new ConflictException(
          `Chỉ học lại được lớp đang TAM_DUNG (hiện tại: ${lop.trangThai})`,
        );
      }

      const homNay = homNayTaiVietNam();
      const ngayHocLai = dto.ngayHocLai ?? homNay;
      kiemTraNgayHocLai(ngayHocLai, homNay);

      await tx.lopHoc.update({
        where: { id },
        data: { trangThai: TrangThaiLopHoc.DANG_HOC, lyDoTamDungHoacHuy: null },
      });

      const [soLichDangMo, soPhanCongChinh] = await Promise.all([
        tx.lichHocCoDinh.count({
          where: { lopHocId: id, hieuLucDenNgay: null },
        }),
        tx.phanCong.count({
          where: { lopHocId: id, loai: 'CHINH', hieuLucDenNgay: null },
        }),
      ]);

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HanhDongVongDoiLop.HOC_LAI,
          loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
          maBanGhi: lop.ma,
          truong: 'trangThai',
          giaTriCu: lop.trangThai,
          giaTriMoi: TrangThaiLopHoc.DANG_HOC,
          lyDo: dto.ghiChu
            ? `Học lại từ ${ngayHocLai}: ${dto.ghiChu}`
            : `Học lại từ ${ngayHocLai}`,
        }),
      });

      return {
        lopHocId: lop.id,
        maLopHoc: lop.ma,
        trangThai: TrangThaiLopHoc.DANG_HOC,
        ngayHocLai,
        coTheSinhBuoi: soLichDangMo > 0 && soPhanCongChinh > 0,
      };
    });
  }

  async previewClosure(
    id: number,
    query: ClosurePreviewQueryDto,
  ): Promise<ClosurePreviewDto> {
    const lop = await this.timLop(this.prisma, id);
    const bayGio = new Date();
    const homNay = homNayTaiVietNam(bayGio);
    const du = await napDuLieuQuyetToan(this.prisma, id);
    const goiY = ngayHocCuoiGoiY(du.buoi);
    const ngayHocCuoi = chonNgayHocCuoi(query.ngayHocCuoi, goiY, homNay);
    const { tyLe } = await docThamSoTaiChinh(this.prisma);

    const kq = tinhQuyetToanDongLop({
      trangThaiLop: lop.trangThai,
      buoi: du.buoi,
      ghiDanh: du.ghiDanh,
      tyLe,
      ngayHocCuoi,
      bayGio,
    });

    return {
      lopHocId: lop.id,
      maLopHoc: lop.ma,
      trangThai: lop.trangThai as TrangThaiLopHoc,
      loaiDongDuocPhep: loaiDongDuocPhep(lop.trangThai),
      ngayHocCuoi,
      ngayHocCuoiGoiY: goiY,
      ngayXuLy: homNay,
      nhomBuoi: kq.nhomBuoi,
      tongHocPhi: kq.tongHocPhi,
      soBuoiDaVaoPhieu: kq.soBuoiDaVaoPhieu,
      buoiChuaChot: kq.buoiChuaChot.map(anhXaTomTatBuoiHoc),
      buoiSeHuy: kq.buoiSeHuy.map(anhXaTomTatBuoiHoc),
      coTheDong: kq.coTheDong,
      lyDoKhongTheDong: kq.lyDoKhongTheDong,
    };
  }

  async close(
    id: number,
    dto: CloseClassDto,
    user: AuthUser,
  ): Promise<CloseClassResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;
      const lop = await this.timLop(tx, id);
      if (!loaiDongDuocPhep(lop.trangThai).includes(dto.loai)) {
        throw new ConflictException(
          `Không thể chuyển lớp từ ${lop.trangThai} sang ${dto.loai} (KET_THUC chỉ từ DANG_HOC; HUY từ DANG_HOC hoặc TAM_DUNG)`,
        );
      }

      const bayGio = new Date();
      const homNay = homNayTaiVietNam(bayGio);
      const du = await napDuLieuQuyetToan(tx, id);
      const ngayHocCuoi = chonNgayHocCuoi(
        dto.ngayHocCuoi,
        ngayHocCuoiGoiY(du.buoi),
        homNay,
      );
      const { tyLe } = await docThamSoTaiChinh(tx);
      const kq = tinhQuyetToanDongLop({
        trangThaiLop: lop.trangThai,
        buoi: du.buoi,
        ghiDanh: du.ghiDanh,
        tyLe,
        ngayHocCuoi,
        bayGio,
      });
      if (!kq.coTheDong) {
        throw new ConflictException(kq.lyDoKhongTheDong);
      }

      // B3: CHUA_DIEN_RA → HUY khi lớp kết thúc; điều kiện trạng thái lặp lại để không đè thao tác song song.
      const idsHuy = kq.buoiSeHuy.map((b) => b.id);
      const soBuoiDaHuy =
        idsHuy.length > 0
          ? (
              await tx.buoiHoc.updateMany({
                where: { id: { in: idsHuy }, trangThai: 'CHUA_DIEN_RA' },
                data: { trangThai: 'HUY' },
              })
            ).count
          : 0;

      const mocDong = ngaySangDate(congNgay(ngayHocCuoi, 1));
      const conHieuLucSauMoc = {
        OR: [{ hieuLucDenNgay: null }, { hieuLucDenNgay: { gt: mocDong } }],
      };

      let soGhiDanhDaDong = 0;
      for (const gd of du.ghiDanh) {
        if (gd.trangThai !== 'DANG_HOC') continue;
        const den = ngayKetThucHieuLuc(
          ngayHocCuoi,
          dateSangNgay(gd.hieuLucTuNgay),
        );
        const thuHep =
          den !== null &&
          (gd.hieuLucDenNgay === null || dateSangNgay(gd.hieuLucDenNgay) > den);
        await tx.ghiDanh.update({
          where: { id: gd.id },
          data: {
            trangThai: 'DA_ROI',
            ...(thuHep ? { hieuLucDenNgay: ngaySangDate(den) } : {}),
          },
        });
        soGhiDanhDaDong += 1;
      }

      const phanCongMo = await tx.phanCong.findMany({
        where: { lopHocId: id, ...conHieuLucSauMoc },
        select: { id: true, hieuLucTuNgay: true },
      });
      for (const pc of phanCongMo) {
        const den = ngayKetThucHieuLuc(
          ngayHocCuoi,
          dateSangNgay(pc.hieuLucTuNgay),
        );
        await tx.phanCong.update({
          where: { id: pc.id },
          data: {
            lyDoKetThuc: dto.lyDo,
            ...(den !== null ? { hieuLucDenNgay: ngaySangDate(den) } : {}),
          },
        });
      }

      const lichMo = await tx.lichHocCoDinh.findMany({
        where: { lopHocId: id, ...conHieuLucSauMoc },
        select: {
          id: true,
          hieuLucTuNgay: true,
          _count: { select: { buoiHoc: true } },
        },
      });
      // Lịch có hiệu lực từ sau mốc đóng không thu hẹp được (CHECK den > tu): chưa phát sinh buổi
      // thì xóa như ClassSchedulesService.replaceSchedules; đã có buổi (vừa hủy) thì giữ để
      // buổi còn tham chiếu (onDelete Restrict), mapper ẩn vì lớp đã đóng.
      const idsLichXoa: number[] = [];
      for (const lich of lichMo) {
        const den = ngayKetThucHieuLuc(
          ngayHocCuoi,
          dateSangNgay(lich.hieuLucTuNgay),
        );
        if (den === null) {
          if (lich._count.buoiHoc === 0) idsLichXoa.push(lich.id);
          continue;
        }
        await tx.lichHocCoDinh.update({
          where: { id: lich.id },
          data: { hieuLucDenNgay: ngaySangDate(den) },
        });
      }
      const soLichCoDinhDaXoa =
        idsLichXoa.length > 0
          ? (
              await tx.lichHocCoDinh.deleteMany({
                where: { id: { in: idsLichXoa } },
              })
            ).count
          : 0;

      const trangThaiMoi =
        dto.loai === LoaiDongLop.KET_THUC
          ? TrangThaiLopHoc.KET_THUC
          : TrangThaiLopHoc.HUY;
      await tx.lopHoc.update({
        where: { id },
        data: { trangThai: trangThaiMoi, lyDoTamDungHoacHuy: dto.lyDo },
      });

      const hanhDong =
        dto.loai === LoaiDongLop.KET_THUC
          ? HanhDongVongDoiLop.KET_THUC
          : HanhDongVongDoiLop.HUY;
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong,
            loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
            maBanGhi: lop.ma,
            truong: 'trangThai',
            giaTriCu: lop.trangThai,
            giaTriMoi: trangThaiMoi,
            lyDo: dto.lyDo,
          }),
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong,
            loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
            maBanGhi: lop.ma,
            truong: TRUONG_NHAT_KY_DONG_LOP,
            giaTriMoi: {
              loai: dto.loai,
              nhomLyDo: dto.nhomLyDo,
              ngayHocCuoi,
              soBuoiDaHuy,
              soGhiDanhDaDong,
              soLichCoDinhDaXoa,
              tongHocPhi: kq.tongHocPhi,
            },
            lyDo: dto.lyDo,
          }),
        ],
      });

      return {
        lopHocId: lop.id,
        maLopHoc: lop.ma,
        trangThaiCu: lop.trangThai as TrangThaiLopHoc,
        trangThai: trangThaiMoi,
        nhomLyDo: dto.nhomLyDo,
        ngayHocCuoi,
        soBuoiDaHuy,
        soGhiDanhDaDong,
        tongHocPhi: kq.tongHocPhi,
      };
    });
  }

  private async timLop(
    db: Pick<Prisma.TransactionClient, 'lopHoc'>,
    id: number,
  ): Promise<{ id: number; ma: string; trangThai: string }> {
    const lop = await db.lopHoc.findUnique({
      where: { id },
      select: LOP_SELECT,
    });
    if (!lop) throw new NotFoundException('Không tìm thấy lớp học');
    return lop;
  }
}

function kiemTraCoTheTamDung(trangThai: string): void {
  if (trangThai !== TrangThaiLopHoc.DANG_HOC) {
    throw new ConflictException(
      `Chỉ tạm dừng được lớp đang DANG_HOC (hiện tại: ${trangThai})`,
    );
  }
}

async function docSoNgayTamDungToiDa(
  db: Pick<Prisma.TransactionClient, 'thamSoNghiepVu'>,
): Promise<number> {
  const ts = await docThamSo(db, [MA_THAM_SO_TAM_DUNG_TOI_DA]);
  return soNguyenDuong(
    MA_THAM_SO_TAM_DUNG_TOI_DA,
    ts[MA_THAM_SO_TAM_DUNG_TOI_DA],
  );
}

/** Buổi CHUA_DIEN_RA THUONG/HOC_BU từ đầu ngày tuNgay; hàm thuần lọc tiếp buổi đã bắt đầu. */
function napBuoiCoTheHuy(
  db: Pick<Prisma.TransactionClient, 'buoiHoc'>,
  lopHocId: number,
  tuNgay: string,
) {
  return db.buoiHoc.findMany({
    where: {
      lopHocId,
      trangThai: 'CHUA_DIEN_RA',
      loai: { in: ['THUONG', 'HOC_BU'] },
      thoiGianBatDau: { gte: dauNgayVietNam(tuNgay) },
    },
    orderBy: [{ thoiGianBatDau: 'asc' }],
    select: BUOI_VONG_DOI_SELECT,
  });
}

/** Nạp mọi buổi + điểm danh (kèm cờ đã vào phiếu khóa) và ghi danh + bảng giá của lớp. */
async function napDuLieuQuyetToan(
  db: Db,
  lopHocId: number,
): Promise<{
  buoi: (BuoiQuyetToan & { ma: string })[];
  ghiDanh: GhiDanhQuyetToan[];
}> {
  const [buoiRows, ghiDanhRows] = await Promise.all([
    db.buoiHoc.findMany({
      where: { lopHocId },
      orderBy: [{ thoiGianBatDau: 'asc' }],
      select: {
        ...BUOI_VONG_DOI_SELECT,
        diemDanh: {
          select: {
            ghiDanhId: true,
            trangThai: true,
            chiTietPhieuHocPhi: {
              select: { phieuHocPhi: { select: { trangThai: true } } },
            },
          },
        },
      },
    }),
    db.ghiDanh.findMany({
      where: { lopHocId },
      orderBy: [{ id: 'asc' }],
      select: {
        id: true,
        trangThai: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
        gia: { select: { hieuLucTuNgay: true, hocPhiMoiBuoi: true } },
      },
    }),
  ]);

  return {
    buoi: buoiRows.map(({ diemDanh, ...b }) => ({
      ...b,
      diemDanh: diemDanh.map((d) => ({
        ghiDanhId: d.ghiDanhId,
        trangThai: d.trangThai,
        daVaoPhieuKhoa:
          d.chiTietPhieuHocPhi !== null &&
          TRANG_THAI_PHIEU_DA_KHOA.includes(
            d.chiTietPhieuHocPhi.phieuHocPhi.trangThai,
          ),
      })),
    })),
    ghiDanh: ghiDanhRows.map((gd) => ({
      ...gd,
      gia: gd.gia.map((g) => ({
        hieuLucTuNgay: dateSangNgay(g.hieuLucTuNgay),
        hocPhiMoiBuoi: g.hocPhiMoiBuoi,
      })),
    })),
  };
}
