import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { HinhThucDay, TrangThaiGiaSu } from '../../common/enums/gia-su.enum.js';
import { TrangThaiTaiKhoan } from '../../common/enums/tai-khoan.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { maLoiPrisma, truongBiTrung } from '../../common/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  DIRECT_CONNECTION_SENDER_ITEM_SELECT,
  DIRECT_CONNECTION_TUTOR_ITEM_SELECT,
  DIRECT_TUTOR_DETAIL_SELECT,
  DIRECT_TUTOR_SUMMARY_SELECT,
  toDirectConnectionSenderItemDto,
  toDirectConnectionTutorItemDto,
  toDirectTutorDetailDto,
  toDirectTutorSummaryDto,
} from './direct-connection.mapper.js';
import {
  capNhatLoiMoiKetNoiHetHan,
  GIOI_HAN_LOI_MOI_DANG_CHO,
  HAN_PHAN_HOI_KET_NOI_MS,
  HanhDongKetNoiTrucTiep,
  LOAI_DOI_TUONG_LOI_MOI_KET_NOI,
} from './direct-connections.constants.js';
import type { CreateDirectConnectionDto } from './dto/create-direct-connection.dto.js';
import {
  HanhDongPhanHoiKetNoi,
  LoaiNguoiGuiKetNoi,
  TrangThaiLoiMoiKetNoi,
} from './dto/direct-connection.enum.js';
import type {
  DirectConnectionSenderItemDto,
  DirectConnectionSenderListDto,
  DirectConnectionTutorItemDto,
  DirectConnectionTutorListDto,
} from './dto/direct-connection.dto.js';
import type {
  DirectTutorDetailDto,
  DirectTutorListResponseDto,
} from './dto/direct-tutor.dto.js';
import type { ListDirectConnectionsQueryDto } from './dto/list-direct-connections-query.dto.js';
import type { ListDirectTutorsQueryDto } from './dto/list-direct-tutors-query.dto.js';
import type { RespondDirectConnectionDto } from './dto/respond-direct-connection.dto.js';

const LOI_GIA_SU_KHONG_NHAN = 'Gia sư hiện không nhận lời mời kết nối trực tiếp';
const LOI_KHONG_CO_QUYEN_LOI_MOI =
  'Bạn không có quyền thao tác với lời mời kết nối này';
const LOI_QUA_HAN_48H = 'Lời mời kết nối đã hết hạn sau 48 giờ';
const LOI_DA_XU_LY = 'Lời mời kết nối đã được xử lý trước đó';

@Injectable()
export class DirectConnectionsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Phía Phụ huynh / Học viên ----------

  async listTutors(
    query: ListDirectTutorsQueryDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectTutorListResponseDto> {
    await capNhatLoiMoiKetNoiHetHan(
      this.prisma,
      { nguoiGuiTaiKhoanId: user.id },
      bayGio,
    );

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    const where = this.dieuKienLocGiaSu(query);

    const [tutors, total] = await Promise.all([
      this.prisma.giaSu.findMany({
        where,
        select: DIRECT_TUTOR_SUMMARY_SELECT,
        orderBy: [{ id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.giaSu.count({ where }),
    ]);

    const trangThaiTheoGiaSu = new Map<number, TrangThaiLoiMoiKetNoi>();
    if (tutors.length > 0) {
      const loiMoiList = await this.prisma.loiMoiKetNoi.findMany({
        where: {
          nguoiGuiTaiKhoanId: user.id,
          giaSuId: { in: tutors.map((t) => t.id) },
        },
        select: { giaSuId: true, trangThai: true },
        orderBy: [{ thoiDiemGui: 'desc' }, { id: 'desc' }],
      });
      for (const lm of loiMoiList) {
        if (!trangThaiTheoGiaSu.has(lm.giaSuId)) {
          trangThaiTheoGiaSu.set(
            lm.giaSuId,
            lm.trangThai as TrangThaiLoiMoiKetNoi,
          );
        }
      }
    }

    return {
      items: tutors.map((row) =>
        toDirectTutorSummaryDto(row, trangThaiTheoGiaSu.get(row.id) ?? null),
      ),
      total,
      page,
      pageSize,
    };
  }

  async getTutorDetail(
    id: number,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectTutorDetailDto> {
    await capNhatLoiMoiKetNoiHetHan(
      this.prisma,
      { nguoiGuiTaiKhoanId: user.id, giaSuId: id },
      bayGio,
    );

    const giaSu = await this.prisma.giaSu.findFirst({
      where: {
        id,
        trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
        choPhepTuKetNoi: true,
        taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
        monDay: { some: { monHoc: { dangSuDung: true } } },
      },
      select: DIRECT_TUTOR_DETAIL_SELECT,
    });
    if (!giaSu) {
      throw new NotFoundException(LOI_GIA_SU_KHONG_NHAN);
    }

    const loiMoiGanNhat = await this.prisma.loiMoiKetNoi.findFirst({
      where: { nguoiGuiTaiKhoanId: user.id, giaSuId: id },
      select: { id: true, trangThai: true },
      orderBy: [{ thoiDiemGui: 'desc' }, { id: 'desc' }],
    });

    const trangThai = loiMoiGanNhat
      ? (loiMoiGanNhat.trangThai as TrangThaiLoiMoiKetNoi)
      : null;
    const loiMoiDangChoId =
      loiMoiGanNhat?.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI
        ? loiMoiGanNhat.id
        : null;

    return toDirectTutorDetailDto(giaSu, trangThai, loiMoiDangChoId);
  }

  async create(
    dto: CreateDirectConnectionDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectConnectionSenderItemDto> {
    const hoSoGui = await this.xacDinhHoSoNguoiGui(user.id);

    const giaSu = await this.prisma.giaSu.findFirst({
      where: {
        id: dto.giaSuId,
        trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
        choPhepTuKetNoi: true,
        taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
      },
      select: {
        id: true,
        hinhThucDay: true,
        monDay: {
          where: {
            monHocId: dto.monHocId,
            monHoc: { dangSuDung: true },
          },
          select: { monHocId: true },
        },
      },
    });
    if (!giaSu) {
      throw new ConflictException(LOI_GIA_SU_KHONG_NHAN);
    }
    if (giaSu.monDay.length === 0) {
      throw new BadRequestException('Gia sư hiện không nhận dạy môn học đã chọn');
    }
    if (
      giaSu.hinhThucDay !== HinhThucDay.CA_HAI &&
      (giaSu.hinhThucDay as string) !== (dto.hinhThuc as string)
    ) {
      throw new BadRequestException(
        'Hình thức học không phù hợp với hình thức nhận dạy của gia sư',
      );
    }

    // Lazy-expire NGOÀI và TRƯỚC $transaction để lỗi 409 không rollback bước HET_HAN.
    await capNhatLoiMoiKetNoiHetHan(
      this.prisma,
      { nguoiGuiTaiKhoanId: user.id },
      bayGio,
    );

    const hanPhanHoi = new Date(bayGio.getTime() + HAN_PHAN_HOI_KET_NOI_MS);

    try {
      const created = await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          // Khóa tuần tự các request gửi song song từ cùng một tài khoản.
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(${user.id})`;

          const trungCap = await tx.loiMoiKetNoi.findFirst({
            where: {
              nguoiGuiTaiKhoanId: user.id,
              giaSuId: dto.giaSuId,
              trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
            },
            select: { id: true },
          });
          if (trungCap) {
            throw new ConflictException(
              'Bạn đã gửi lời mời đang chờ phản hồi cho gia sư này',
            );
          }

          const soDangCho = await tx.loiMoiKetNoi.count({
            where: {
              nguoiGuiTaiKhoanId: user.id,
              trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
            },
          });
          if (soDangCho >= GIOI_HAN_LOI_MOI_DANG_CHO) {
            throw new ConflictException(
              'Bạn chỉ được giữ tối đa 5 lời mời kết nối đang chờ phản hồi cùng lúc',
            );
          }

          const ma = await this.sinhMaKetNoi(tx);
          const loiMoi = await tx.loiMoiKetNoi.create({
            data: {
              ma,
              nguoiGuiTaiKhoanId: user.id,
              loaiNguoiGui: hoSoGui.loaiNguoiGui,
              phuHuynhId: hoSoGui.phuHuynhId,
              hocVienId: hoSoGui.hocVienId,
              giaSuId: dto.giaSuId,
              monHocId: dto.monHocId,
              capLop: dto.capLop.trim(),
              hinhThuc: dto.hinhThuc,
              khungGioMongMuon: dto.khungGioMongMuon.trim(),
              loiNhan: dto.loiNhan?.trim() || null,
              trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
              thoiDiemGui: bayGio,
              hanPhanHoi,
              phiMoKhoa: 0,
            },
            select: DIRECT_CONNECTION_SENDER_ITEM_SELECT,
          });

          await tx.nhatKyThayDoi.create({
            data: taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: HanhDongKetNoiTrucTiep.TAO,
              loaiDoiTuong: LOAI_DOI_TUONG_LOI_MOI_KET_NOI,
              maBanGhi: loiMoi.ma,
              truong: 'trangThai',
              giaTriCu: null,
              giaTriMoi: TrangThaiLoiMoiKetNoi.DA_GUI,
            }),
          });

          return loiMoi;
        }),
      );

      return toDirectConnectionSenderItemDto(created);
    } catch (error) {
      if (
        maLoiPrisma(error) === 'P2002' &&
        !truongBiTrung(error).includes('ma')
      ) {
        throw new ConflictException(
          'Bạn đã gửi lời mời đang chờ phản hồi cho gia sư này',
        );
      }
      throw error;
    }
  }

  async listSent(
    query: ListDirectConnectionsQueryDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectConnectionSenderListDto> {
    await capNhatLoiMoiKetNoiHetHan(
      this.prisma,
      { nguoiGuiTaiKhoanId: user.id },
      bayGio,
    );

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.LoiMoiKetNoiWhereInput = {
      nguoiGuiTaiKhoanId: user.id,
      ...(query.trangThai && { trangThai: query.trangThai }),
    };

    const [items, total, soDangCho] = await Promise.all([
      this.prisma.loiMoiKetNoi.findMany({
        where,
        select: DIRECT_CONNECTION_SENDER_ITEM_SELECT,
        orderBy: [{ thoiDiemGui: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.loiMoiKetNoi.count({ where }),
      this.prisma.loiMoiKetNoi.count({
        where: {
          nguoiGuiTaiKhoanId: user.id,
          trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        },
      }),
    ]);

    return {
      soDangCho,
      gioiHanDangCho: GIOI_HAN_LOI_MOI_DANG_CHO,
      items: items.map(toDirectConnectionSenderItemDto),
      total,
      page,
      pageSize,
    };
  }

  async cancel(
    id: number,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectConnectionSenderItemDto> {
    // Lazy-expire NGOÀI và TRƯỚC $transaction để lỗi 409 không rollback bước HET_HAN.
    await capNhatLoiMoiKetNoiHetHan(this.prisma, { id }, bayGio);

    const hienTai = await this.prisma.loiMoiKetNoi.findUnique({
      where: { id },
      select: {
        id: true,
        ma: true,
        nguoiGuiTaiKhoanId: true,
        trangThai: true,
        hanPhanHoi: true,
      },
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy lời mời kết nối');
    }
    if (hienTai.nguoiGuiTaiKhoanId !== user.id) {
      throw new ForbiddenException(LOI_KHONG_CO_QUYEN_LOI_MOI);
    }
    if (hienTai.trangThai === TrangThaiLoiMoiKetNoi.HET_HAN) {
      throw new ConflictException(LOI_QUA_HAN_48H);
    }
    if (hienTai.trangThai !== TrangThaiLoiMoiKetNoi.DA_GUI) {
      throw new ConflictException(LOI_DA_XU_LY);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.loiMoiKetNoi.updateMany({
        where: {
          id,
          trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
          hanPhanHoi: { gt: bayGio },
        },
        data: {
          trangThai: TrangThaiLoiMoiKetNoi.DA_HUY,
          thoiDiemPhanHoi: bayGio,
        },
      });
      if (count !== 1) {
        if (hienTai.hanPhanHoi <= bayGio) {
          throw new ConflictException(LOI_QUA_HAN_48H);
        }
        throw new ConflictException(LOI_DA_XU_LY);
      }

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HanhDongKetNoiTrucTiep.DA_HUY,
          loaiDoiTuong: LOAI_DOI_TUONG_LOI_MOI_KET_NOI,
          maBanGhi: hienTai.ma,
          truong: 'trangThai',
          giaTriCu: TrangThaiLoiMoiKetNoi.DA_GUI,
          giaTriMoi: TrangThaiLoiMoiKetNoi.DA_HUY,
        }),
      });

      return tx.loiMoiKetNoi.findUniqueOrThrow({
        where: { id },
        select: DIRECT_CONNECTION_SENDER_ITEM_SELECT,
      });
    });

    return toDirectConnectionSenderItemDto(updated);
  }

  // ---------- Phía Gia sư ----------

  async listReceived(
    query: ListDirectConnectionsQueryDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectConnectionTutorListDto> {
    const giaSu = await this.prisma.giaSu.findUnique({
      where: { taiKhoanId: user.id },
      select: { id: true },
    });
    if (!giaSu) {
      throw new NotFoundException('Tài khoản chưa liên kết hồ sơ gia sư');
    }

    await capNhatLoiMoiKetNoiHetHan(
      this.prisma,
      { giaSuId: giaSu.id },
      bayGio,
    );

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.LoiMoiKetNoiWhereInput = {
      giaSuId: giaSu.id,
      ...(query.trangThai && { trangThai: query.trangThai }),
    };

    const [items, total] = await Promise.all([
      this.prisma.loiMoiKetNoi.findMany({
        where,
        select: DIRECT_CONNECTION_TUTOR_ITEM_SELECT,
        orderBy: [{ thoiDiemGui: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.loiMoiKetNoi.count({ where }),
    ]);

    return {
      items: items.map(toDirectConnectionTutorItemDto),
      total,
      page,
      pageSize,
    };
  }

  async respond(
    id: number,
    dto: RespondDirectConnectionDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DirectConnectionTutorItemDto> {
    // Lazy-expire NGOÀI và TRƯỚC $transaction để lỗi 409 không rollback bước HET_HAN.
    await capNhatLoiMoiKetNoiHetHan(this.prisma, { id }, bayGio);

    const hienTai = await this.prisma.loiMoiKetNoi.findUnique({
      where: { id },
      select: {
        id: true,
        ma: true,
        trangThai: true,
        hanPhanHoi: true,
        giaSu: { select: { taiKhoanId: true } },
      },
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy lời mời kết nối');
    }
    if (hienTai.giaSu.taiKhoanId !== user.id) {
      throw new ForbiddenException(LOI_KHONG_CO_QUYEN_LOI_MOI);
    }
    if (hienTai.trangThai === TrangThaiLoiMoiKetNoi.HET_HAN) {
      throw new ConflictException(LOI_QUA_HAN_48H);
    }
    if (hienTai.trangThai !== TrangThaiLoiMoiKetNoi.DA_GUI) {
      throw new ConflictException(LOI_DA_XU_LY);
    }

    const dongY = dto.hanhDong === HanhDongPhanHoiKetNoi.DONG_Y;
    const trangThaiMoi = dongY
      ? TrangThaiLoiMoiKetNoi.DONG_Y
      : TrangThaiLoiMoiKetNoi.TU_CHOI;
    const lyDoTuChoi = dongY ? null : dto.lyDoTuChoi?.trim() || null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.loiMoiKetNoi.updateMany({
        where: {
          id,
          trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
          hanPhanHoi: { gt: bayGio },
        },
        data: {
          trangThai: trangThaiMoi,
          thoiDiemPhanHoi: bayGio,
          thoiDiemMoKhoa: dongY ? bayGio : null,
          lyDoTuChoi,
        },
      });
      if (count !== 1) {
        if (hienTai.hanPhanHoi <= bayGio) {
          throw new ConflictException(LOI_QUA_HAN_48H);
        }
        throw new ConflictException(LOI_DA_XU_LY);
      }

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: dongY
            ? HanhDongKetNoiTrucTiep.DONG_Y
            : HanhDongKetNoiTrucTiep.TU_CHOI,
          loaiDoiTuong: LOAI_DOI_TUONG_LOI_MOI_KET_NOI,
          maBanGhi: hienTai.ma,
          truong: 'trangThai',
          giaTriCu: TrangThaiLoiMoiKetNoi.DA_GUI,
          giaTriMoi: trangThaiMoi,
          lyDo: lyDoTuChoi,
        }),
      });

      return tx.loiMoiKetNoi.findUniqueOrThrow({
        where: { id },
        select: DIRECT_CONNECTION_TUTOR_ITEM_SELECT,
      });
    });

    return toDirectConnectionTutorItemDto(updated);
  }

  // ---------- Hàm phụ ----------

  private dieuKienLocGiaSu(
    query: ListDirectTutorsQueryDto,
  ): Prisma.GiaSuWhereInput {
    const tuKhoa = query.tuKhoa?.trim();
    const khop = { contains: tuKhoa, mode: 'insensitive' } as const;
    const khuVuc = query.khuVuc?.trim();
    const capLop = query.capLop?.trim();

    return {
      trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
      choPhepTuKetNoi: true,
      taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
      ...(query.hinhThucDay && {
        hinhThucDay:
          query.hinhThucDay === HinhThucDay.CA_HAI
            ? HinhThucDay.CA_HAI
            : { in: [query.hinhThucDay, HinhThucDay.CA_HAI] },
      }),
      ...(khuVuc && { khuVucNhanDay: { has: khuVuc } }),
      ...(query.daXacMinh === true && {
        hoSoNangLuc: { some: { trangThai: 'DA_XAC_MINH' } },
      }),
      ...(query.daXacMinh === false && {
        hoSoNangLuc: { none: { trangThai: 'DA_XAC_MINH' } },
      }),
      ...(query.thuLaoToiDa !== undefined && {
        thuLaoMongMuon: { lte: query.thuLaoToiDa },
      }),
      monDay: {
        some: {
          monHoc: { dangSuDung: true },
          ...(query.monHocId !== undefined && { monHocId: query.monHocId }),
          ...(capLop && { capLop: { has: capLop } }),
        },
      },
      ...(tuKhoa && {
        OR: [
          { hoTen: khop },
          { truongDaoTao: khop },
          { chuyenNganh: khop },
        ],
      }),
    };
  }

  private async xacDinhHoSoNguoiGui(taiKhoanId: number): Promise<{
    loaiNguoiGui: LoaiNguoiGuiKetNoi;
    phuHuynhId: number | null;
    hocVienId: number | null;
  }> {
    const taiKhoan = await this.prisma.taiKhoan.findUnique({
      where: { id: taiKhoanId },
      select: {
        phuHuynh: {
          select: { id: true, soDienThoai: true, zalo: true, email: true },
        },
        hocVien: {
          select: { id: true, soDienThoai: true, zalo: true, email: true },
        },
      },
    });

    const hoSo = taiKhoan?.phuHuynh ?? taiKhoan?.hocVien;
    if (!hoSo) {
      throw new ForbiddenException(
        'Tài khoản chưa liên kết hồ sơ phụ huynh hoặc học viên',
      );
    }

    const coLienHe = Boolean(
      hoSo.soDienThoai?.trim() || hoSo.zalo?.trim() || hoSo.email?.trim(),
    );
    if (!coLienHe) {
      throw new BadRequestException(
        'Vui lòng cập nhật ít nhất một kênh liên hệ (SĐT, Zalo hoặc Email) trước khi gửi lời mời',
      );
    }

    if (taiKhoan?.phuHuynh) {
      return {
        loaiNguoiGui: LoaiNguoiGuiKetNoi.PHU_HUYNH,
        phuHuynhId: taiKhoan.phuHuynh.id,
        hocVienId: null,
      };
    }
    return {
      loaiNguoiGui: LoaiNguoiGuiKetNoi.HOC_VIEN,
      phuHuynhId: null,
      hocVienId: hoSo.id,
    };
  }

  private async sinhMaKetNoi(tx: Prisma.TransactionClient): Promise<string> {
    const moiNhat = await tx.loiMoiKetNoi.findFirst({
      where: { ma: { startsWith: 'KN' } },
      orderBy: { ma: 'desc' },
      select: { ma: true },
    });
    return maTiepTheo('KN', 5, moiNhat ? [moiNhat.ma] : []);
  }
}
