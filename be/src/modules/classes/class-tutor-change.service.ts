import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type LuaChonDoiGiaSu } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import type {
  HinhThucDay,
  TrangThaiGiaSu,
} from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import {
  congNgay,
  dangHieuLuc,
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
  ngaySangDate,
  timeSangChuoi,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import {
  laLoiTrungLichDb23P01,
  maLoiPrisma,
} from '../../common/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  docThamSoGhep,
  khoangTuanCuaLich,
  taiLichDay,
} from '../matching/du-lieu-ghep.js';
import { LY_DO_THIEU_LICH, xetTieuChiCung } from '../matching/quy-tac-ghep.js';
import { ClassSchedulesService } from './class-schedules.service.js';
import type {
  TutorCandidatesDto,
  TutorSelectionDto,
  RecordTutorSelectionDto,
  PreviewTutorChangeDto,
  ConfirmTutorChangeDto,
  TutorChangePreviewDto,
  TutorChangeResultDto,
} from './dto/tutor-change.dto.js';

type Tx = Prisma.TransactionClient;
const selectGiaSu = { id: true, ma: true, hoTen: true } as const;
const includePhuHuynh = { phuHuynh: { select: { hoTen: true } } } as const;
function mapSelection({
  phuHuynh,
  ngayCuoi,
  thoiDiem,
  ...row
}: LuaChonDoiGiaSu & { phuHuynh: { hoTen: string } }): TutorSelectionDto {
  return {
    ...row,
    tenPhuHuynh: phuHuynh.hoTen,
    ngayCuoi: dateSangNgay(ngayCuoi),
    thoiDiem: thoiDiem.toISOString(),
  };
}

function validateInput(id: number, ngayCuoi: string) {
  if (
    id < 1 ||
    id > 2147483647 ||
    ngayCuoi < homNayTaiVietNam() ||
    ngayCuoi >= '9999-12-31'
  )
    throw new BadRequestException('ID lớp hoặc ngày kết thúc không hợp lệ');
}

async function loadClass(tx: Tx, id: number, ngayCuoi: string) {
  validateInput(id, ngayCuoi);
  const ngayHieuLuc = congNgay(ngayCuoi, 1);
  const ngay = ngaySangDate(ngayHieuLuc);
  const lop = await tx.lopHoc.findUnique({
    where: { id },
    select: {
      ma: true,
      monHocId: true,
      capHoc: true,
      hinhThuc: true,
      diaDiem: true,
      trangThai: true,
      soBuoiMoiTuan: true,
      thoiLuongPhut: true,
      ngayKetThucDuKien: true,
      phanCong: {
        where: { loai: 'CHINH', ...dangHieuLuc() },
        select: {
          id: true,
          hieuLucDenNgay: true,
          giaSu: { select: selectGiaSu },
          luaChonDoiGiaSu: {
            orderBy: { id: 'desc' },
            take: 1,
            include: includePhuHuynh,
          },
        },
      },
      lichHocCoDinh: {
        where: dangHieuLuc(ngay),
        orderBy: [{ thu: 'asc' }, { gioBatDau: 'asc' }],
        select: {
          id: true,
          thu: true,
          gioBatDau: true,
          gioKetThuc: true,
          hieuLucTuNgay: true,
          hieuLucDenNgay: true,
        },
      },
      ghiDanh: {
        where: { trangThai: 'DANG_HOC', ...dangHieuLuc(ngay) },
        orderBy: { hocVienId: 'asc' },
        select: {
          hocVien: {
            select: {
              id: true,
              hoTen: true,
              phuHuynh: { select: { id: true, hoTen: true } },
            },
          },
          gia: {
            where: { hieuLucTuNgay: { lte: ngay } },
            orderBy: { hieuLucTuNgay: 'desc' },
            take: 1,
            select: { hocPhiMoiBuoi: true },
          },
        },
      },
    },
  });
  if (!lop) throw new NotFoundException('Không tìm thấy lớp học');
  const pc = lop.phanCong[0];
  if (lop.trangThai !== 'DANG_HOC' || !pc)
    throw new ConflictException(
      'Lớp phải đang học và có phân công chính hiện hành',
    );
  if (pc.hieuLucDenNgay)
    throw new ConflictException('Đã có thay đổi phân công chờ hiệu lực');
  if (lop.ngayKetThucDuKien && ngay > lop.ngayKetThucDuKien)
    throw new ConflictException('Ngày nhận lớp sau ngày kết thúc dự kiến');
  if (!lop.lichHocCoDinh.length || !lop.ghiDanh.length)
    throw new ConflictException(
      'Thiếu lịch cố định hoặc học viên đang ghi danh',
    );
  const hocVien = lop.ghiDanh.map((g) => g.hocVien);
  const phuHuynh = [
    ...new Map(
      hocVien.flatMap((h) =>
        h.phuHuynh ? [[h.phuHuynh.id, h.phuHuynh] as const] : [],
      ),
    ).values(),
  ];
  const lichCoDinh = lop.lichHocCoDinh.map((l) => ({
    thu: l.thu,
    gioBatDau: timeSangChuoi(l.gioBatDau),
    gioKetThuc: timeSangChuoi(l.gioKetThuc),
  }));
  const last = pc.luaChonDoiGiaSu[0];
  const luaChon =
    last &&
    dateSangNgay(last.ngayCuoi) === ngayCuoi &&
    phuHuynh.some((p) => p.id === last.phuHuynhId)
      ? mapSelection(last)
      : null;
  return { lop, pc, hocVien, phuHuynh, lichCoDinh, luaChon, ngay, ngayHieuLuc };
}
type Context = Awaited<ReturnType<typeof loadClass>>;

async function candidatesFor(
  tx: Tx,
  { lop, pc, lichCoDinh, ngay, ngayHieuLuc }: Context,
  giaSuMoiId?: number,
) {
  const list = await tx.giaSu.findMany({
    where: {
      id: { not: pc.giaSu.id, equals: giaSuMoiId },
      trangThai: 'DANG_HOAT_DONG',
      taiKhoan: { trangThai: 'HOAT_DONG' },
      monDay: { some: { monHocId: lop.monHocId, capLop: { has: lop.capHoc } } },
    },
    select: {
      ...selectGiaSu,
      trangThai: true,
      hinhThucDay: true,
      khuVucNhanDay: true,
      soLopToiDa: true,
      monDay: { where: { monHocId: lop.monHocId }, select: { capLop: true } },
      lichRanh: { select: { thu: true, gioBatDau: true, gioKetThuc: true } },
    },
  });
  const thamSo = await docThamSoGhep(tx);
  const lich = await taiLichDay(
    tx,
    list.map((g) => g.id),
    new Date(),
    ngay,
    { chiLichCoDinh: true },
  );
  return list
    .flatMap((gs) => {
      const { lichBan, soLopDangDay } = lich.get(gs.id)!;
      // Kiểm tra lịch tuần riêng với các buổi lẻ. Đệm di chuyển chỉ cảnh báo ở bước xem trước.
      const kq = xetTieuChiCung(
        {
          capHoc: lop.capHoc as CapHoc,
          hinhThuc: lop.hinhThuc as HinhThucHoc,
          diaChi: lop.diaDiem,
          soBuoiMoiTuan: lop.soBuoiMoiTuan,
          thoiLuongPhut: lop.thoiLuongPhut,
          khungGioMongMuon: lichCoDinh,
          nganSachMoiBuoi: null,
          ngayMuonBatDau: ngayHieuLuc,
        },
        {
          trangThai: gs.trangThai as TrangThaiGiaSu,
          taiKhoanHoatDong: true,
          daCoDeXuat: false,
          capDayMon: gs.monDay[0]?.capLop ?? null,
          hinhThucDay: gs.hinhThucDay as HinhThucDay,
          khuVucNhanDay: gs.khuVucNhanDay,
          lichRanh: gs.lichRanh.map(khoangTuanCuaLich),
          lichBan,
          soLopDangDay,
          soLopToiDaRieng: gs.soLopToiDa,
        },
        { ...thamSo, demPhut: 0 },
      );
      if (kq.lyDoLoai.some((l) => l !== LY_DO_THIEU_LICH)) return [];
      return [
        {
          id: gs.id,
          ma: gs.ma,
          hoTen: gs.hoTen,
          soLopDangDay,
          soLopToiDa: kq.soLopToiDa,
          khopLich: kq.khungGioKhop.length === lichCoDinh.length,
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(b.khopLich) - Number(a.khopLich) ||
        a.soLopDangDay - b.soLopDangDay ||
        a.id - b.id,
    );
}

async function target(
  tx: Tx,
  c: Context,
  dto: RecordTutorSelectionDto | PreviewTutorChangeDto,
) {
  if (c.pc.id !== dto.phanCongCuId)
    throw new ConflictException('Phân công cũ đã thay đổi');
  const [gs] = await candidatesFor(tx, c, dto.giaSuMoiId);
  if (!gs)
    throw new ConflictException('Gia sư mới không đủ điều kiện nhận lớp');
  return gs;
}
async function lockClass(tx: Tx, id: number, giaSuId: number) {
  await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "GiaSu" WHERE id = ${giaSuId} FOR UPDATE`;
}

@Injectable()
export class ClassTutorChangeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly schedules: ClassSchedulesService,
  ) {}
  candidates(id: number, ngayCuoi: string): Promise<TutorCandidatesDto> {
    return this.prisma.$transaction(
      async (tx) => {
        const c = await loadClass(tx, id, ngayCuoi);
        return {
          phanCongCuId: c.pc.id,
          giaSuCu: c.pc.giaSu,
          ngayHieuLuc: c.ngayHieuLuc,
          phuHuynh: c.phuHuynh,
          lichCoDinh: c.lichCoDinh,
          luaChon: c.luaChon,
          ungVien: await candidatesFor(tx, c),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async selection(
    id: number,
    dto: RecordTutorSelectionDto,
    user: AuthUser,
  ): Promise<TutorSelectionDto> {
    validateInput(id, dto.ngayCuoi);
    return this.prisma.$transaction(async (tx) => {
      await lockClass(tx, id, dto.giaSuMoiId);
      const c = await loadClass(tx, id, dto.ngayCuoi);
      if (!c.phuHuynh.some((p) => p.id === dto.phuHuynhId))
        throw new BadRequestException('Phụ huynh không thuộc lớp');
      if (c.phuHuynh.length !== 1 || c.hocVien.some((h) => !h.phuHuynh))
        throw new ConflictException(
          'Lớp chưa xác định được một phụ huynh đại diện',
        );
      await target(tx, c, dto);
      return mapSelection(
        await tx.luaChonDoiGiaSu.create({
          data: {
            phanCongCuId: c.pc.id,
            giaSuMoiId: dto.giaSuMoiId,
            phuHuynhId: dto.phuHuynhId,
            ngayCuoi: ngaySangDate(dto.ngayCuoi),
            nguoiGhiNhanId: user.id,
          },
          include: includePhuHuynh,
        }),
      );
    });
  }

  preview(
    id: number,
    dto: PreviewTutorChangeDto,
  ): Promise<TutorChangePreviewDto> {
    return this.prisma.$transaction(
      async (tx) =>
        this.check(tx, id, dto, await loadClass(tx, id, dto.ngayCuoi)),
      { isolationLevel: 'RepeatableRead' },
    );
  }

  private async check(
    tx: Tx,
    id: number,
    dto: PreviewTutorChangeDto,
    c: Context,
  ): Promise<TutorChangePreviewDto> {
    const gs = await target(tx, c, dto);
    const { lop, pc, hocVien, ngayHieuLuc, luaChon } = c;
    const lyDoChan: string[] = [];
    if (!gs.khopLich) lyDoChan.push('Gia sư chưa khớp toàn bộ lịch cố định');
    if (
      luaChon?.giaSuMoiId !== gs.id ||
      c.phuHuynh.length !== 1 ||
      hocVien.some((h) => !h.phuHuynh)
    )
      lyDoChan.push('Chưa có lựa chọn hợp lệ của phụ huynh');
    if (lop.ghiDanh.some((g) => !g.gia.length))
      lyDoChan.push('Thiếu học phí có hiệu lực');
    else if (
      dto.thuLaoMoiBuoi >
      lop.ghiDanh.reduce((sum, g) => sum + g.gia[0].hocPhiMoiBuoi, 0)
    )
      lyDoChan.push('Thù lao vượt tổng học phí mỗi buổi');
    const rows = await tx.buoiHoc.findMany({
      where: {
        lopHocId: id,
        thoiGianBatDau: { gte: dauNgayVietNam(ngayHieuLuc) },
        trangThai: 'CHUA_DIEN_RA',
      },
      orderBy: [{ thoiGianBatDau: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        ma: true,
        loai: true,
        thoiGianBatDau: true,
        thoiGianKetThuc: true,
        giaSuThucDayId: true,
        phanCongThucDayId: true,
        phanCongThucDay: { select: { loai: true } },
        thuLaoSnapshot: true,
        noiDungDaDay: true,
        baiTap: true,
        nhanXet: true,
        _count: { select: { diemDanh: true, xacNhan: true } },
        chiTietBangThuLao: { select: { id: true } },
      },
    });
    const slots = rows.filter((b) => b.phanCongThucDay?.loai !== 'DAY_THAY');
    for (const [i, b] of slots.entries()) {
      if (
        b.phanCongThucDayId !== pc.id ||
        b.giaSuThucDayId !== pc.giaSu.id ||
        b.loai === 'HOC_THU' ||
        b.thuLaoSnapshot !== null ||
        b._count.diemDanh ||
        b._count.xacNhan ||
        b.chiTietBangThuLao ||
        b.noiDungDaDay ||
        b.baiTap ||
        b.nhanXet
      )
        lyDoChan.push(
          'Kiểm tra phân công hoặc dữ liệu đã ghi của buổi ' + b.ma,
        );
      if (i > 0 && slots[i - 1].thoiGianKetThuc > b.thoiGianBatDau)
        lyDoChan.push('Các buổi cần chuyển chồng giờ tại ' + b.ma);
    }
    const { xungDot, canhBao } = await this.schedules.xemTrungLichTrongTx(tx, {
      slots,
      giaSu: gs,
      hocVien,
      hinhThucLop: lop.hinhThuc as HinhThucHoc,
      diaDiemLop: lop.diaDiem,
      excludeBuoiIds: slots.map((b) => b.id),
    });
    if (xungDot.length)
      lyDoChan.push('Có buổi trùng lịch gia sư hoặc học viên');
    const buoiHoc = slots.map((b) => ({
      id: b.id,
      ma: b.ma,
      thoiGianBatDau: b.thoiGianBatDau.toISOString(),
      thoiGianKetThuc: b.thoiGianKetThuc.toISOString(),
      xungDot: xungDot.filter(
        (x) => x.thoiGianDeXuatBatDau === b.thoiGianBatDau.toISOString(),
      ),
    }));
    const phienBan = createHash('sha256')
      .update(
        JSON.stringify([
          id,
          lop,
          gs.id,
          ngayHieuLuc,
          dto.thuLaoMoiBuoi,
          rows,
          canhBao.map((w) => JSON.stringify(w)).sort(),
        ]),
      )
      .digest('hex');
    return {
      ngayHieuLuc,
      phienBan,
      buoiHoc,
      canhBao,
      lyDoChan,
      coTheXacNhan: !lyDoChan.length,
      luaChon,
    };
  }

  async confirm(
    id: number,
    dto: ConfirmTutorChangeDto,
    user: AuthUser,
  ): Promise<TutorChangeResultDto> {
    validateInput(id, dto.ngayCuoi);
    try {
      return await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(
          async (tx) => {
            await lockClass(tx, id, dto.giaSuMoiId);
            const c = await loadClass(tx, id, dto.ngayCuoi);
            const ids = c.hocVien.map((h) => h.id);
            await tx.$queryRaw`SELECT id FROM "HocVien" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
            const result = await this.check(tx, id, dto, c);
            if (
              result.phienBan !== dto.phienBan ||
              result.luaChon?.id !== dto.luaChonId
            )
              throw new ConflictException(
                'Dữ liệu đã thay đổi, vui lòng kiểm tra lại',
              );
            if (!result.coTheXacNhan)
              throw new ConflictException(result.lyDoChan.join('. '));
            const lyDo = dto.lyDo.trim();
            const { pc, ngayHieuLuc, ngay } = c;
            const ma = maTiepTheo(
              'PC',
              5,
              (
                await tx.phanCong.findMany({
                  select: { ma: true },
                  orderBy: { ma: 'desc' },
                  take: 1,
                })
              ).map((p) => p.ma),
            );
            await tx.phanCong.update({
              where: { id: pc.id },
              data: { hieuLucDenNgay: ngay, lyDoKetThuc: lyDo },
            });
            const moi = await tx.phanCong.create({
              data: {
                ma,
                lopHocId: id,
                giaSuId: dto.giaSuMoiId,
                loai: 'CHINH',
                hieuLucTuNgay: ngay,
                thuLaoMoiBuoi: dto.thuLaoMoiBuoi,
              },
              select: { id: true },
            });
            const buoiIds = result.buoiHoc.map((b) => b.id);
            const { count } = await tx.buoiHoc.updateMany({
              where: {
                id: { in: buoiIds },
                trangThai: 'CHUA_DIEN_RA',
                phanCongThucDayId: pc.id,
              },
              data: {
                giaSuThucDayId: dto.giaSuMoiId,
                phanCongThucDayId: moi.id,
              },
            });
            if (count !== buoiIds.length)
              throw new ConflictException(
                'Các buổi đã thay đổi, vui lòng kiểm tra lại',
              );
            await tx.nhatKyThayDoi.create({
              data: taoBanGhiNhatKy({
                taiKhoanId: user.id,
                hanhDong: 'DOI_GIA_SU',
                loaiDoiTuong: 'LopHoc',
                maBanGhi: c.lop.ma,
                truong: 'phanCong',
                giaTriCu: { phanCongId: pc.id, giaSuId: pc.giaSu.id },
                giaTriMoi: {
                  phanCongId: moi.id,
                  giaSuId: dto.giaSuMoiId,
                  ngayHieuLuc,
                  thuLaoMoiBuoi: dto.thuLaoMoiBuoi,
                  luaChonId: dto.luaChonId,
                  buoiIds,
                },
                lyDo,
              }),
            });
            return {
              phanCongCuId: pc.id,
              phanCongMoiId: moi.id,
              ngayHieuLuc,
              soBuoiDaChuyen: count,
            };
          },
          { isolationLevel: 'Serializable' },
        ),
      );
    } catch (e) {
      if (laLoiTrungLichDb23P01(e) || maLoiPrisma(e) === 'P2034')
        throw new ConflictException(
          'Lịch hoặc phân công đã thay đổi, vui lòng kiểm tra lại',
        );
      throw e;
    }
  }
}
