import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { MaLoiTrungLich } from '../../common/enums/lop-hoc.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { cacMaTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import {
  chuoiSangTime,
  congNgay,
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
  ngaySangDate,
  timeSangChuoi,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { laLoiTrungLichDb23P01 } from '../../common/prisma-errors.js';
import { docThamSo, soKhongAm } from '../../common/tham-so-nghiep-vu.js';
import { nhanTrangThai } from '../../common/utils/trang-thai-label.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  anhXaLichCoDinh,
  anhXaTomTatBuoiHoc,
  taoLoiTrungLich,
} from './class.mapper.js';
import type {
  ClassSchedulesResponseDto,
  GenerateSessionsDto,
  GenerateSessionsResponseDto,
  ListSchedulesQueryDto,
  ReplaceClassSchedulesDto,
  ReplaceSchedulesResponseDto,
} from './dto/fixed-schedule.dto.js';
import type { TravelBufferWarningDto } from './dto/schedule-conflict.dto.js';
import {
  type BuoiHienCoGiaSu,
  type BuoiHienCoHocVien,
  type KhoangDeXuat,
  type SlotBuoiDuKien,
  TRANG_THAI_BUOI_KHONG_CHIEM_LICH,
  kiemTraBoLichCoDinh,
  kiemTraTrungLichVaDem,
  laLopDaDong,
  sinhSlotBuoiHoc,
} from './quy-tac-lop-hoc.js';

const MA_DEM_DI_CHUYEN = 'lich_dem_di_chuyen_phut';

@Injectable()
export class ClassSchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findSchedules(
    lopHocId: number,
    query: ListSchedulesQueryDto,
  ): Promise<ClassSchedulesResponseDto> {
    const lopHoc = await this.prisma.lopHoc.findUnique({
      where: { id: lopHocId },
      select: {
        id: true,
        ma: true,
        soBuoiMoiTuan: true,
        thoiLuongPhut: true,
        trangThai: true,
      },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học');
    }

    // Lớp KET_THUC/HUY không còn lịch hiện hành: lịch có hiệu lực từ sau ngày đóng
    // vẫn null hieuLucDenNgay (CHECK den > tu), chỉ hiện khi xem cả lịch sử.
    const rows =
      !query.baoGomLichSu && laLopDaDong(lopHoc.trangThai)
        ? []
        : await this.prisma.lichHocCoDinh.findMany({
            where: query.baoGomLichSu
              ? { lopHocId }
              : { lopHocId, hieuLucDenNgay: null },
            select: {
              id: true,
              ma: true,
              thu: true,
              gioBatDau: true,
              gioKetThuc: true,
              hieuLucTuNgay: true,
              hieuLucDenNgay: true,
            },
          });

    rows.sort((a, b) => {
      const aActive = a.hieuLucDenNgay === null ? 0 : 1;
      const bActive = b.hieuLucDenNgay === null ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      if (a.thu !== b.thu) return a.thu - b.thu;
      return a.gioBatDau.getTime() - b.gioBatDau.getTime();
    });

    return {
      lopHocId: lopHoc.id,
      maLopHoc: lopHoc.ma,
      soBuoiMoiTuan: lopHoc.soBuoiMoiTuan,
      thoiLuongPhut: lopHoc.thoiLuongPhut,
      lichCoDinh: rows.map(anhXaLichCoDinh),
    };
  }

  async replaceSchedules(
    lopHocId: number,
    dto: ReplaceClassSchedulesDto,
    user: AuthUser,
  ): Promise<ReplaceSchedulesResponseDto> {
    return thuLaiKhiTrungMa(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${lopHocId} FOR UPDATE`;

        const lopHoc = await tx.lopHoc.findUnique({
          where: { id: lopHocId },
          select: {
            id: true,
            ma: true,
            trangThai: true,
            ngayBatDau: true,
            soBuoiMoiTuan: true,
            thoiLuongPhut: true,
          },
        });
        if (!lopHoc) {
          throw new NotFoundException('Không tìm thấy lớp học');
        }
        if (lopHoc.trangThai === 'KET_THUC' || lopHoc.trangThai === 'HUY') {
          throw new ConflictException(
            `Không thể cập nhật lịch cố định khi lớp ở trạng thái ${lopHoc.trangThai}`,
          );
        }

        const homNay = homNayTaiVietNam();
        const ngayBatDauLop = dateSangNgay(lopHoc.ngayBatDau);
        const hieuLucTuNgay =
          dto.hieuLucTuNgay ??
          (homNay > ngayBatDauLop ? homNay : ngayBatDauLop);
        const ngayHieuLucDate = ngaySangDate(hieuLucTuNgay);

        kiemTraBoLichCoDinh(
          dto.lichHoc,
          lopHoc.soBuoiMoiTuan,
          lopHoc.thoiLuongPhut,
        );

        const lichDangMo = await tx.lichHocCoDinh.findMany({
          where: { lopHocId, hieuLucDenNgay: null },
          select: {
            id: true,
            hieuLucTuNgay: true,
            _count: { select: { buoiHoc: true } },
          },
        });

        const idsCanDong: number[] = [];
        const idsCanXoa: number[] = [];
        for (const l of lichDangMo) {
          const tuNgayCu = dateSangNgay(l.hieuLucTuNgay);
          if (tuNgayCu < hieuLucTuNgay) {
            idsCanDong.push(l.id);
          } else {
            if (l._count.buoiHoc > 0) {
              throw new BadRequestException(
                `Ngày hiệu lực (${hieuLucTuNgay}) phải lớn hơn ngày hiệu lực của bộ lịch hiện hành (${tuNgayCu}) vì lịch cũ đã phát sinh buổi học`,
              );
            }
            idsCanXoa.push(l.id);
          }
        }

        if (idsCanDong.length > 0) {
          await tx.lichHocCoDinh.updateMany({
            where: { id: { in: idsCanDong } },
            data: { hieuLucDenNgay: ngayHieuLucDate },
          });
        }
        if (idsCanXoa.length > 0) {
          await tx.lichHocCoDinh.deleteMany({
            where: { id: { in: idsCanXoa } },
          });
        }

        const maHienCo = (
          await tx.lichHocCoDinh.findMany({
            where: { lopHocId },
            select: { ma: true },
          })
        ).map((r) => r.ma);

        const cacMaMoi = cacMaTiepTheo(
          `${lopHoc.ma}-LC`,
          2,
          maHienCo,
          dto.lichHoc.length,
        );

        const lichDaTao = [];
        for (let i = 0; i < dto.lichHoc.length; i += 1) {
          const khung = dto.lichHoc[i];
          const created = await tx.lichHocCoDinh.create({
            data: {
              ma: cacMaMoi[i],
              lopHocId,
              thu: khung.thu,
              gioBatDau: chuoiSangTime(khung.gioBatDau),
              gioKetThuc: chuoiSangTime(khung.gioKetThuc),
              hieuLucTuNgay: ngayHieuLucDate,
            },
            select: {
              id: true,
              ma: true,
              thu: true,
              gioBatDau: true,
              gioKetThuc: true,
              hieuLucTuNgay: true,
              hieuLucDenNgay: true,
            },
          });
          lichDaTao.push(created);
        }

        lichDaTao.sort((a, b) => {
          if (a.thu !== b.thu) return a.thu - b.thu;
          return a.gioBatDau.getTime() - b.gioBatDau.getTime();
        });

        const { count: soBuoiTuongLaiDaHuy } = await tx.buoiHoc.updateMany({
          where: {
            lopHocId,
            loai: 'THUONG',
            trangThai: 'CHUA_DIEN_RA',
            thoiGianBatDau: { gte: dauNgayVietNam(hieuLucTuNgay) },
          },
          data: { trangThai: 'HUY' },
        });

        await tx.nhatKyThayDoi.create({
          data: taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: 'CAP_NHAT_LICH_CO_DINH',
            loaiDoiTuong: 'LopHoc',
            maBanGhi: lopHoc.ma,
            truong: 'lichHocCoDinh',
            giaTriMoi: {
              hieuLucTuNgay,
              lichHoc: dto.lichHoc,
              soBuoiTuongLaiDaHuy,
            },
          }),
        });

        return {
          lopHocId,
          hieuLucTuNgay,
          lichHieuLuc: lichDaTao.map(anhXaLichCoDinh),
          soBuoiTuongLaiDaHuy,
        };
      }),
    );
  }

  /**
   * Kiểm tra trùng lịch cứng S05 (gia sư + học viên) và đệm di chuyển < demPhut trong cùng transaction.
   * Ném 409 ScheduleConflictErrorDto (LICH_TRUNG) nếu có bất kỳ xung đột cứng nào.
   */
  async kiemTraTrungLichTrongTx(
    tx: Prisma.TransactionClient,
    params: Parameters<ClassSchedulesService['xemTrungLichTrongTx']>[1],
  ): Promise<TravelBufferWarningDto[]> {
    const { xungDot, canhBao } = await this.xemTrungLichTrongTx(tx, params);
    if (xungDot.length)
      throw taoLoiTrungLich(
        MaLoiTrungLich.LICH_TRUNG,
        'Buổi học dự kiến bị trùng lịch gia sư hoặc học viên',
        xungDot,
      );
    return canhBao;
  }

  async xemTrungLichTrongTx(
    tx: Prisma.TransactionClient,
    params: {
      slots: readonly KhoangDeXuat[];
      giaSu: { id: number; hoTen: string };
      hocVien: readonly { id: number; hoTen: string }[];
      hinhThucLop: HinhThucHoc;
      diaDiemLop: string | null;
      excludeBuoiIds?: readonly number[];
    },
  ) {
    if (params.slots.length === 0) return { xungDot: [], canhBao: [] };

    const ts = await docThamSo(tx, [MA_DEM_DI_CHUYEN]);
    const demPhut = soKhongAm(MA_DEM_DI_CHUYEN, ts[MA_DEM_DI_CHUYEN]);
    const demMs = demPhut * 60_000;

    let minStart = params.slots[0].thoiGianBatDau.getTime();
    let maxEnd = params.slots[0].thoiGianKetThuc.getTime();
    for (const s of params.slots) {
      if (s.thoiGianBatDau.getTime() < minStart) {
        minStart = s.thoiGianBatDau.getTime();
      }
      if (s.thoiGianKetThuc.getTime() > maxEnd) {
        maxEnd = s.thoiGianKetThuc.getTime();
      }
    }

    const excludeFilter =
      params.excludeBuoiIds && params.excludeBuoiIds.length > 0
        ? { notIn: [...params.excludeBuoiIds] }
        : undefined;

    const rawBuoiGiaSu = await tx.buoiHoc.findMany({
      where: {
        giaSuThucDayId: params.giaSu.id,
        trangThai: { notIn: [...TRANG_THAI_BUOI_KHONG_CHIEM_LICH] },
        ...(excludeFilter ? { id: excludeFilter } : {}),
        thoiGianBatDau: { lt: new Date(maxEnd + demMs) },
        thoiGianKetThuc: { gt: new Date(minStart - demMs) },
      },
      select: {
        id: true,
        ma: true,
        lopHocId: true,
        thoiGianBatDau: true,
        thoiGianKetThuc: true,
        lopHoc: { select: { ma: true, hinhThuc: true, diaDiem: true } },
      },
    });

    const buoiGiaSu: BuoiHienCoGiaSu[] = rawBuoiGiaSu.map((b) => ({
      id: b.id,
      ma: b.ma,
      lopHocId: b.lopHocId,
      maLopHoc: b.lopHoc.ma,
      hinhThuc: b.lopHoc.hinhThuc as HinhThucHoc,
      diaDiem: b.lopHoc.diaDiem,
      thoiGianBatDau: b.thoiGianBatDau,
      thoiGianKetThuc: b.thoiGianKetThuc,
    }));

    const hocVienIds = params.hocVien.map((hv) => hv.id);
    const buoiHocVien: BuoiHienCoHocVien[] = [];
    if (hocVienIds.length > 0) {
      const rawBuoiHv = await tx.buoiHoc.findMany({
        where: {
          trangThai: { notIn: [...TRANG_THAI_BUOI_KHONG_CHIEM_LICH] },
          ...(excludeFilter ? { id: excludeFilter } : {}),
          thoiGianBatDau: { lt: new Date(maxEnd) },
          thoiGianKetThuc: { gt: new Date(minStart) },
          lopHoc: {
            ghiDanh: {
              some: {
                hocVienId: { in: hocVienIds },
                trangThai: 'DANG_HOC',
              },
            },
          },
        },
        select: {
          id: true,
          ma: true,
          lopHocId: true,
          thoiGianBatDau: true,
          thoiGianKetThuc: true,
          lopHoc: {
            select: {
              ma: true,
              ghiDanh: {
                where: {
                  hocVienId: { in: hocVienIds },
                  trangThai: 'DANG_HOC',
                },
                select: { hocVienId: true },
              },
            },
          },
        },
      });

      for (const b of rawBuoiHv) {
        for (const gd of b.lopHoc.ghiDanh) {
          buoiHocVien.push({
            hocVienId: gd.hocVienId,
            id: b.id,
            ma: b.ma,
            lopHocId: b.lopHocId,
            maLopHoc: b.lopHoc.ma,
            thoiGianBatDau: b.thoiGianBatDau,
            thoiGianKetThuc: b.thoiGianKetThuc,
          });
        }
      }
    }

    const hocVienMap = new Map(params.hocVien.map((hv) => [hv.id, hv]));
    return kiemTraTrungLichVaDem({
      slots: params.slots,
      buoiGiaSu,
      buoiHocVien,
      giaSu: params.giaSu,
      hocVienMap,
      hinhThucLop: params.hinhThucLop,
      diaDiemLop: params.diaDiemLop,
      demPhut,
    });
  }

  async generateSessions(
    lopHocId: number,
    dto: GenerateSessionsDto,
    _user: AuthUser,
  ): Promise<GenerateSessionsResponseDto> {
    try {
      return await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${lopHocId} FOR UPDATE`;

          const lopHoc = await tx.lopHoc.findUnique({
            where: { id: lopHocId },
            select: {
              id: true,
              ma: true,
              trangThai: true,
              hinhThuc: true,
              diaDiem: true,
              ngayBatDau: true,
            },
          });
          if (!lopHoc) {
            throw new NotFoundException('Không tìm thấy lớp học');
          }
          if (lopHoc.trangThai !== 'DANG_HOC') {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Chỉ sinh buổi tự động cho lớp ở trạng thái "${nhanTrangThai('DANG_HOC')}" (hiện tại: "${nhanTrangThai(lopHoc.trangThai)}")`,
            );
          }

          const homNay = homNayTaiVietNam();
          const ngayBatDauLop = dateSangNgay(lopHoc.ngayBatDau);
          const tuNgay =
            dto.tuNgay ?? (homNay > ngayBatDauLop ? homNay : ngayBatDauLop);
          const soTuan = dto.soTuan ?? 4;
          const assignments = await tx.phanCong.findMany({
            where: {
              lopHocId,
              loai: 'CHINH',
              hieuLucTuNgay: { lt: ngaySangDate(congNgay(tuNgay, soTuan * 7)) },
              OR: [
                { hieuLucDenNgay: null },
                { hieuLucDenNgay: { gt: ngaySangDate(tuNgay) } },
              ],
            },
            orderBy: { giaSuId: 'asc' },
            select: {
              id: true,
              giaSuId: true,
              hieuLucTuNgay: true,
              hieuLucDenNgay: true,
              giaSu: { select: { id: true, hoTen: true } },
            },
          });
          if (!assignments.length) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Lớp chưa có phân công gia sư chính đang hiệu lực',
            );
          }

          const lichCoDinh = await tx.lichHocCoDinh.findMany({
            where: { lopHocId, hieuLucDenNgay: null },
            orderBy: [{ thu: 'asc' }, { gioBatDau: 'asc' }],
            select: {
              id: true,
              thu: true,
              gioBatDau: true,
              gioKetThuc: true,
              hieuLucTuNgay: true,
            },
          });
          if (lichCoDinh.length === 0) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Lớp chưa có lịch cố định đang hiệu lực',
            );
          }

          // Canonical Lock Ordering: LopHoc → GiaSu → HocVien[] (ORDER BY id ASC)
          await tx.$queryRaw`SELECT id FROM "GiaSu" WHERE id IN (${Prisma.join(assignments.map((p) => p.giaSuId))}) ORDER BY id FOR UPDATE`;

          const ghiDanhList = await tx.ghiDanh.findMany({
            where: { lopHocId, trangThai: 'DANG_HOC' },
            orderBy: [{ hocVienId: 'asc' }],
            select: {
              hocVien: { select: { id: true, hoTen: true } },
            },
          });
          const hocVienList = ghiDanhList.map((g) => g.hocVien);
          if (hocVienList.length > 0) {
            const hvIds = hocVienList.map((hv) => hv.id);
            await tx.$queryRaw`SELECT id FROM "HocVien" WHERE id IN (${Prisma.join(hvIds)}) ORDER BY id ASC FOR UPDATE`;
          }

          const { denNgay, slots } = sinhSlotBuoiHoc(
            lichCoDinh.map((l) => ({
              id: l.id,
              thu: l.thu,
              gioBatDau: timeSangChuoi(l.gioBatDau),
              gioKetThuc: timeSangChuoi(l.gioKetThuc),
              hieuLucTuNgay: dateSangNgay(l.hieuLucTuNgay),
            })),
            tuNgay,
            soTuan,
          );

          if (slots.length === 0) {
            return {
              lopHocId,
              tuNgay,
              denNgay,
              soBuoiTaoMoi: 0,
              soBuoiDaTonTai: 0,
              buoiMoi: [],
              canhBao: [],
            };
          }

          const buoiHienCo = await tx.buoiHoc.findMany({
            where: {
              lopHocId,
              thoiGianBatDau: {
                gte: dauNgayVietNam(tuNgay),
                lt: dauNgayVietNam(congNgay(denNgay, 1)),
              },
            },
            select: {
              id: true,
              loai: true,
              trangThai: true,
              thoiGianBatDau: true,
              lichHocCoDinhId: true,
              thoiGianBatDauGoc: true,
              _count: { select: { diemDanh: true, xacNhan: true } },
              chiTietBangThuLao: { select: { id: true } },
            },
          });

          const theoBatDau = new Map(
            buoiHienCo.map((b) => [b.thoiGianBatDau.getTime(), b]),
          );
          const theoKhoaSinh = new Map(
            buoiHienCo
              .filter(
                (b) =>
                  b.lichHocCoDinhId !== null && b.thoiGianBatDauGoc !== null,
              )
              .map((b) => [
                `${b.lichHocCoDinhId}:${b.thoiGianBatDauGoc!.getTime()}`,
                b,
              ]),
          );

          let soBuoiDaTonTai = 0;
          const canTaoMoi: SlotBuoiDuKien[] = [];
          const canKichHoatLai: { existingId: number; slot: SlotBuoiDuKien }[] =
            [];

          for (const slot of slots) {
            const existing =
              theoKhoaSinh.get(
                `${slot.lichHocCoDinhId}:${slot.thoiGianBatDau.getTime()}`,
              ) ?? theoBatDau.get(slot.thoiGianBatDau.getTime());

            if (!existing) {
              canTaoMoi.push(slot);
            } else if (
              existing.trangThai === 'HUY' &&
              existing.loai === 'THUONG' &&
              existing._count.diemDanh === 0 &&
              existing._count.xacNhan === 0 &&
              existing.chiTietBangThuLao === null
            ) {
              canKichHoatLai.push({ existingId: existing.id, slot });
            } else {
              soBuoiDaTonTai += 1;
            }
          }

          const tatCaSlotCanGhi = [
            ...canTaoMoi,
            ...canKichHoatLai.map((x) => x.slot),
          ];
          if (tatCaSlotCanGhi.length === 0) {
            return {
              lopHocId,
              tuNgay,
              denNgay,
              soBuoiTaoMoi: 0,
              soBuoiDaTonTai,
              buoiMoi: [],
              canhBao: [],
            };
          }

          const phanCongCua = (slot: SlotBuoiDuKien) => {
            const ngay = ngaySangDate(homNayTaiVietNam(slot.thoiGianBatDau));
            const pc = assignments.find(
              (p) =>
                p.hieuLucTuNgay <= ngay &&
                (!p.hieuLucDenNgay || ngay < p.hieuLucDenNgay),
            );
            if (!pc)
              throw taoLoiTrungLich(
                MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
                'Thiếu phân công chính vào ngày ' + dateSangNgay(ngay),
              );
            return pc;
          };
          const canhBao: TravelBufferWarningDto[] = [];
          for (const phanCong of assignments) {
            const slots = tatCaSlotCanGhi.filter(
              (slot) => phanCongCua(slot).id === phanCong.id,
            );
            if (!slots.length) continue;
            canhBao.push(
              ...(await this.kiemTraTrungLichTrongTx(tx, {
                slots,
                giaSu: phanCong.giaSu,
                hocVien: hocVienList,
                hinhThucLop: lopHoc.hinhThuc as HinhThucHoc,
                diaDiemLop: lopHoc.diaDiem,
                excludeBuoiIds: canKichHoatLai.map((x) => x.existingId),
              })),
            );
          }

          const buoiMoiRows = [];
          for (const item of canKichHoatLai) {
            const phanCong = phanCongCua(item.slot);
            const updated = await tx.buoiHoc.update({
              where: { id: item.existingId },
              data: {
                giaSuThucDayId: phanCong.giaSuId,
                phanCongThucDayId: phanCong.id,
                thoiGianKetThuc: item.slot.thoiGianKetThuc,
                loai: 'THUONG',
                trangThai: 'CHUA_DIEN_RA',
                lichHocCoDinhId: item.slot.lichHocCoDinhId,
                thoiGianBatDauGoc: item.slot.thoiGianBatDau,
                benNghi: null,
                lyDoNghi: null,
                thoiDiemBaoNghi: null,
              },
              select: {
                id: true,
                ma: true,
                thoiGianBatDau: true,
                thoiGianKetThuc: true,
                loai: true,
                trangThai: true,
                ketQuaHocThu: true,
              },
            });
            buoiMoiRows.push(updated);
          }

          if (canTaoMoi.length > 0) {
            const maBuoiHienCo = (
              await tx.buoiHoc.findMany({ select: { ma: true } })
            ).map((b) => b.ma);
            const cacMaBuoi = cacMaTiepTheo(
              'BH',
              6,
              maBuoiHienCo,
              canTaoMoi.length,
            );

            for (let i = 0; i < canTaoMoi.length; i += 1) {
              const slot = canTaoMoi[i];
              const phanCong = phanCongCua(slot);
              const created = await tx.buoiHoc.create({
                data: {
                  ma: cacMaBuoi[i],
                  lopHocId,
                  giaSuThucDayId: phanCong.giaSuId,
                  phanCongThucDayId: phanCong.id,
                  thoiGianBatDau: slot.thoiGianBatDau,
                  thoiGianKetThuc: slot.thoiGianKetThuc,
                  loai: 'THUONG',
                  trangThai: 'CHUA_DIEN_RA',
                  lichHocCoDinhId: slot.lichHocCoDinhId,
                  thoiGianBatDauGoc: slot.thoiGianBatDau,
                },
                select: {
                  id: true,
                  ma: true,
                  thoiGianBatDau: true,
                  thoiGianKetThuc: true,
                  loai: true,
                  trangThai: true,
                  ketQuaHocThu: true,
                },
              });
              buoiMoiRows.push(created);
            }
          }

          buoiMoiRows.sort(
            (a, b) => a.thoiGianBatDau.getTime() - b.thoiGianBatDau.getTime(),
          );

          return {
            lopHocId,
            tuNgay,
            denNgay,
            soBuoiTaoMoi: buoiMoiRows.length,
            soBuoiDaTonTai,
            buoiMoi: buoiMoiRows.map(anhXaTomTatBuoiHoc),
            canhBao,
          };
        }),
      );
    } catch (error) {
      if (laLoiTrungLichDb23P01(error)) {
        throw taoLoiTrungLich(
          MaLoiTrungLich.LICH_TRUNG_DB,
          'Buổi học dự kiến bị trùng lịch gia sư ở tầng cơ sở dữ liệu (EXCLUDE 23P01)',
          [],
        );
      }
      throw error;
    }
  }
}
