import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  type GioiTinh,
  type HinhThucDay,
  TrangThaiGiaSu,
} from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { TrangThaiTaiKhoan } from '../../common/enums/tai-khoan.enum.js';
import type {
  HinhThucHoc,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import { dateSangNgay } from '../../common/ngay-gio.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type ThamSoGhep,
  docThamSoGhep,
  khoangTuanCuaLich,
  taiLichDay,
  taiSoLopCungMonCap,
} from './du-lieu-ghep.js';
import type {
  MatchTutorDto,
  MatchTutorListDto,
} from './dto/match-tutor.dto.js';
import type { MatchTutorsQueryDto } from './dto/match-tutors-query.dto.js';
import { kiemTraXemGoiY } from './quy-tac-de-xuat.js';
import {
  type KetQuaXet,
  type NhuCauGhep,
  docKhungGio,
  hinhThucDayPhuHop,
  tinhDiemPhuHop,
  vuotNganSach,
  xetTieuChiCung,
} from './quy-tac-ghep.js';

/** Các cột nhu cầu của YC dùng để ghép. */
export const YEU_CAU_GHEP_SELECT = {
  id: true,
  ma: true,
  trangThai: true,
  monHocId: true,
  capHoc: true,
  hinhThuc: true,
  diaChi: true,
  soBuoiMoiTuan: true,
  thoiLuongPhut: true,
  khungGioMongMuon: true,
  nganSachMoiBuoi: true,
  ngayMuonBatDau: true,
} satisfies Prisma.YeuCauSelect;

export type YeuCauGhep = Prisma.YeuCauGetPayload<{
  select: typeof YEU_CAU_GHEP_SELECT;
}>;

/** Không đọc SĐT, email, CCCD, địa chỉ, ngân hàng của gia sư. */
function giaSuGhepSelect(yeuCau: { id: number; monHocId: number }) {
  return {
    id: true,
    ma: true,
    hoTen: true,
    gioiTinh: true,
    anhChanDung: true,
    trinhDo: true,
    truongDaoTao: true,
    chuyenNganh: true,
    hinhThucDay: true,
    khuVucNhanDay: true,
    thuLaoMongMuon: true,
    kinhNghiem: true,
    soLopToiDa: true,
    trangThai: true,
    taiKhoan: { select: { trangThai: true } },
    monDay: {
      where: { monHocId: yeuCau.monHocId },
      select: { capLop: true },
    },
    lichRanh: { select: { thu: true, gioBatDau: true, gioKetThuc: true } },
    deXuat: {
      where: { yeuCauId: yeuCau.id },
      select: { id: true },
      take: 1,
    },
  } satisfies Prisma.GiaSuSelect;
}

type GiaSuGhep = Prisma.GiaSuGetPayload<{
  select: ReturnType<typeof giaSuGhepSelect>;
}>;

export interface GiaSuDaXet extends KetQuaXet {
  giaSu: GiaSuGhep;
  soLopDangDay: number;
  diemPhuHop: number;
}

export function nhuCauGhep(yeuCau: YeuCauGhep, bayGio?: Date): NhuCauGhep {
  return {
    capHoc: yeuCau.capHoc as CapHoc,
    hinhThuc: yeuCau.hinhThuc as HinhThucHoc,
    diaChi: yeuCau.diaChi,
    soBuoiMoiTuan: yeuCau.soBuoiMoiTuan,
    thoiLuongPhut: yeuCau.thoiLuongPhut,
    khungGioMongMuon: docKhungGio(yeuCau.khungGioMongMuon),
    nganSachMoiBuoi: yeuCau.nganSachMoiBuoi,
    ngayMuonBatDau: yeuCau.ngayMuonBatDau
      ? dateSangNgay(yeuCau.ngayMuonBatDau)
      : null,
    bayGio,
  };
}

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  docThamSo(): Promise<ThamSoGhep> {
    return docThamSoGhep(this.prisma);
  }

  // ---------- Gợi ý gia sư ----------

  async matchTutors(
    yeuCauId: number,
    query: MatchTutorsQueryDto,
  ): Promise<MatchTutorListDto> {
    const yeuCau = await this.prisma.yeuCau.findUnique({
      where: { id: yeuCauId },
      select: YEU_CAU_GHEP_SELECT,
    });
    if (!yeuCau) {
      throw new NotFoundException('Không tìm thấy yêu cầu tìm gia sư');
    }
    kiemTraXemGoiY(yeuCau.trangThai as TrangThaiYeuCau);

    const [thamSo, ungVien, soGiaSuDaXet] = await Promise.all([
      this.docThamSo(),
      this.prisma.giaSu.findMany({
        where: this.dieuKienSoBo(yeuCau, query),
        select: giaSuGhepSelect(yeuCau),
      }),
      this.prisma.giaSu.count({
        where: {
          trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
          taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
        },
      }),
    ]);

    const duTieuChi = (await this.xet(yeuCau, ungVien, thamSo))
      .filter((gs) => gs.lyDoLoai.length === 0)
      .sort(
        (a, b) =>
          b.diemPhuHop - a.diemPhuHop ||
          a.soLopDangDay - b.soLopDangDay ||
          a.giaSu.id - b.giaSu.id,
      );

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const batDau = (page - 1) * pageSize;
    const tranThuLaoMoiBuoi =
      yeuCau.nganSachMoiBuoi !== null
        ? Math.floor(
            (yeuCau.nganSachMoiBuoi * (100 - thamSo.phiDichVuPhanTram)) / 100,
          )
        : null;
    return {
      items: duTieuChi
        .slice(batDau, batDau + pageSize)
        .map((gs) => this.toMatchTutorDto(gs, yeuCau, thamSo)),
      total: duTieuChi.length,
      page,
      pageSize,
      soGiaSuDaXet,
      phiDichVuPhanTram: thamSo.phiDichVuPhanTram,
      tranThuLaoMoiBuoi,
    };
  }

  // ---------- Kiểm lại lúc gửi đợt đề xuất ----------

  /** Kết quả theo đúng thứ tự giaSuIds; có id không tồn tại → 404. */
  async xetGiaSu(
    yeuCau: YeuCauGhep,
    giaSuIds: readonly number[],
    thamSo: ThamSoGhep,
  ): Promise<GiaSuDaXet[]> {
    const giaSu = await this.prisma.giaSu.findMany({
      where: { id: { in: [...giaSuIds] } },
      select: giaSuGhepSelect(yeuCau),
    });
    const theoId = new Map(giaSu.map((gs) => [gs.id, gs]));
    const thieu = giaSuIds.filter((id) => !theoId.has(id));
    if (thieu.length > 0) {
      throw new NotFoundException(
        `Không tìm thấy gia sư có id: ${thieu.join(', ')}`,
      );
    }
    return this.xet(
      yeuCau,
      giaSuIds.map((id) => theoId.get(id)!),
      thamSo,
    );
  }

  // ---------- Hàm phụ ----------

  private async xet(
    yeuCau: YeuCauGhep,
    danhSach: readonly GiaSuGhep[],
    thamSo: ThamSoGhep,
  ): Promise<GiaSuDaXet[]> {
    const ids = danhSach.map((gs) => gs.id);
    const bayGio = new Date();
    const [lichDay, soLopCungMonCap] = await Promise.all([
      taiLichDay(this.prisma, ids, bayGio, yeuCau.ngayMuonBatDau),
      taiSoLopCungMonCap(this.prisma, ids, yeuCau.monHocId, yeuCau.capHoc),
    ]);
    const nhuCau = nhuCauGhep(yeuCau, bayGio);

    return danhSach.map((giaSu) => {
      const { lichBan, soLopDangDay } = lichDay.get(giaSu.id)!;
      const ketQua = xetTieuChiCung(
        nhuCau,
        {
          trangThai: giaSu.trangThai as TrangThaiGiaSu,
          taiKhoanHoatDong:
            giaSu.taiKhoan?.trangThai === TrangThaiTaiKhoan.HOAT_DONG,
          daCoDeXuat: giaSu.deXuat.length > 0,
          capDayMon: giaSu.monDay[0]?.capLop ?? null,
          hinhThucDay: giaSu.hinhThucDay as HinhThucDay,
          khuVucNhanDay: giaSu.khuVucNhanDay,
          lichRanh: giaSu.lichRanh.map(khoangTuanCuaLich),
          lichBan,
          soLopDangDay,
          soLopToiDaRieng: giaSu.soLopToiDa,
        },
        thamSo,
      );
      const diemPhuHop = tinhDiemPhuHop({
        soLopCungMonCap: soLopCungMonCap.get(giaSu.id) ?? 0,
        soLopDangDay,
        soLopToiDa: ketQua.soLopToiDa,
        nganSachMoiBuoi: yeuCau.nganSachMoiBuoi,
        thuLaoMongMuon: giaSu.thuLaoMongMuon,
        phiDichVuPhanTram: thamSo.phiDichVuPhanTram,
      });
      return { ...ketQua, giaSu, soLopDangDay, diemPhuHop };
    });
  }

  /** Lọc phần biểu diễn được bằng SQL; khu vực, lịch, số lớp xét ở xetTieuChiCung. */
  private dieuKienSoBo(
    yeuCau: YeuCauGhep,
    query: MatchTutorsQueryDto,
  ): Prisma.GiaSuWhereInput {
    const tuKhoa = query.q?.trim();
    const khop = { contains: tuKhoa, mode: 'insensitive' } as const;
    return {
      trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
      taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
      monDay: {
        some: { monHocId: yeuCau.monHocId, capLop: { has: yeuCau.capHoc } },
      },
      hinhThucDay: { in: hinhThucDayPhuHop(yeuCau.hinhThuc as HinhThucHoc) },
      deXuat: { none: { yeuCauId: yeuCau.id } },
      ...(query.gioiTinh && { gioiTinh: query.gioiTinh }),
      ...(tuKhoa && { OR: [{ ma: khop }, { hoTen: khop }] }),
    };
  }

  private toMatchTutorDto(
    { giaSu, ...daXet }: GiaSuDaXet,
    yeuCau: YeuCauGhep,
    thamSo: ThamSoGhep,
  ): MatchTutorDto {
    return {
      id: giaSu.id,
      ma: giaSu.ma,
      hoTen: giaSu.hoTen,
      gioiTinh: giaSu.gioiTinh as GioiTinh,
      anhChanDung: giaSu.anhChanDung,
      trinhDo: giaSu.trinhDo,
      truongDaoTao: giaSu.truongDaoTao,
      chuyenNganh: giaSu.chuyenNganh,
      hinhThucDay: giaSu.hinhThucDay as HinhThucDay,
      khuVucNhanDay: giaSu.khuVucNhanDay,
      thuLaoMongMuon: giaSu.thuLaoMongMuon,
      vuotNganSach: vuotNganSach(
        yeuCau.nganSachMoiBuoi,
        giaSu.thuLaoMongMuon,
        thamSo.phiDichVuPhanTram,
      ),
      kinhNghiem: giaSu.kinhNghiem,
      soLopDangDay: daXet.soLopDangDay,
      soLopToiDa: daXet.soLopToiDa,
      khungGioKhop: daXet.khungGioKhop,
      diemPhuHop: daXet.diemPhuHop,
    };
  }
}
