import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  KetQuaPhanHoiGiaSu,
  KetQuaPhanHoiPhuHuynh,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import {
  type HinhThucDay,
  TrangThaiGiaSu,
} from '../../common/enums/gia-su.enum.js';
import { TrangThaiTaiKhoan } from '../../common/enums/tai-khoan.enum.js';
import { TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  HanhDongYeuCau,
  LOAI_DOI_TUONG_YEU_CAU,
} from '../requests/quy-tac-yeu-cau.js';
import { StorageService } from '../storage/storage.service.js';
import {
  type ThamSoGhep,
  khoangTuanCuaLich,
  taiLichDay,
} from './du-lieu-ghep.js';
import type { CreateProposalBatchDto } from './dto/create-proposal-batch.dto.js';
import type { RequestProposalsDto } from './dto/proposal.dto.js';
import type {
  ParentRespondProposalDto,
  TutorRespondProposalDto,
} from './dto/respond-proposal.dto.js';
import type {
  ListInvitationsQueryDto,
  TutorInvitationDto,
  TutorInvitationListDto,
} from './dto/tutor-invitation.dto.js';
import {
  MatchingService,
  YEU_CAU_GHEP_SELECT,
  type YeuCauGhep,
  nhuCauGhep,
} from './matching.service.js';
import {
  DE_XUAT_INCLUDE,
  LOI_MOI_SELECT,
  toRequestProposalsDto,
  toTutorInvitationDto,
} from './proposal.mapper.js';
import {
  HanhDongDeXuat,
  LOAI_DOI_TUONG_DE_XUAT,
  congGio,
  daHetHoSo,
  kiemTraGiaSuTraLoi,
  kiemTraPhuHuynhTraLoi,
  maDeXuat,
} from './quy-tac-de-xuat.js';
import { kiemTraNhanLop } from './quy-tac-ghep.js';

type Tx = Prisma.TransactionClient;
type NhatKy = Prisma.NhatKyThayDoiCreateManyInput;

const KHONG_TIM_THAY_YEU_CAU = 'Không tìm thấy yêu cầu tìm gia sư';
const KHONG_CON_DA_DE_XUAT = 'Yêu cầu không còn ở trạng thái DA_DE_XUAT';
const KHONG_PHAI_LOI_MOI_CUA_MINH = 'Bạn không có quyền truy cập dữ liệu này';

/** Lời mời đang chờ gia sư trả lời. */
const DANG_CHO_GIA_SU = {
  phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
  phanHoiGiaSu: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
} as const;

const HO_SO_SELECT = {
  id: true,
  ma: true,
  dot: true,
  phanHoiPhuHuynh: true,
  phanHoiGiaSu: true,
  hanPhanHoi: true,
} satisfies Prisma.DeXuatGiaSuSelect;

function nhatKyDeXuat(
  taiKhoanId: number | null,
  hanhDong: string,
  ma: string,
  thayDoi: { truong: string; giaTriCu?: unknown; giaTriMoi: unknown },
  lyDo?: string | null,
): NhatKy {
  return taoBanGhiNhatKy({
    taiKhoanId,
    hanhDong,
    loaiDoiTuong: LOAI_DOI_TUONG_DE_XUAT,
    maBanGhi: ma,
    ...thayDoi,
    lyDo,
  });
}

function nhatKyYeuCau(
  taiKhoanId: number | null,
  maYeuCau: string,
  giaTriCu: TrangThaiYeuCau,
  giaTriMoi: TrangThaiYeuCau,
): NhatKy {
  return taoBanGhiNhatKy({
    taiKhoanId,
    hanhDong: HanhDongYeuCau.CHUYEN_TRANG_THAI,
    loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
    maBanGhi: maYeuCau,
    truong: 'trangThai',
    giaTriCu,
    giaTriMoi,
  });
}

/**
 * Luồng đề xuất hai phía (Mục 6.3, sơ đồ B1). Mọi thao tác ghi đều khóa dòng
 * YeuCau trước rồi mới ghi DeXuatGiaSu, GiaSu (cùng thứ tự nên không deadlock);
 * điều kiện trạng thái nằm trong WHERE của updateMany nên hai người bấm cùng lúc
 * chỉ một người thắng.
 */
@Injectable()
export class ProposalsService {
  private static readonly EXPIRE_THROTTLE_MS = 30_000;
  private static readonly EXPIRE_CACHE_MAX = 500;
  private readonly lastExpireAt = new Map<string, number>();
  private readonly expireInFlight = new Map<string, Promise<void>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly matching: MatchingService,
    private readonly storage: StorageService,
  ) {}

  private async ghiQuaHanCoGioiHan(
    cacheKey: string,
    pham: Prisma.DeXuatGiaSuWhereInput,
  ): Promise<void> {
    const useThrottle = !process.env.VITEST;
    if (useThrottle) {
      const last = this.lastExpireAt.get(cacheKey);
      if (last && Date.now() - last < ProposalsService.EXPIRE_THROTTLE_MS) {
        return;
      }
      const pending = this.expireInFlight.get(cacheKey);
      if (pending) return pending;
    }

    const task = this.ghiQuaHan(pham)
      .then(() => {
        if (useThrottle) {
          if (this.lastExpireAt.size >= ProposalsService.EXPIRE_CACHE_MAX) {
            this.lastExpireAt.clear();
          }
          this.lastExpireAt.set(cacheKey, Date.now());
        }
      })
      .finally(() => {
        this.expireInFlight.delete(cacheKey);
      });

    if (useThrottle) {
      this.expireInFlight.set(cacheKey, task);
    }
    return task;
  }

  // ---------- Đề xuất của một yêu cầu ----------

  async findByRequest(
    yeuCauId: number,
    user: AuthUser,
  ): Promise<RequestProposalsDto> {
    await this.ghiQuaHanCoGioiHan(`yc:${yeuCauId}`, { yeuCauId });
    return this.layTheoYeuCau(yeuCauId, user);
  }

  // ---------- NV gửi một đợt ----------

  async create(
    dto: CreateProposalBatchDto,
    user: AuthUser,
  ): Promise<RequestProposalsDto> {
    const { yeuCauId, giaSuIds } = dto;
    // Lời mời cuối của đợt trước có thể vừa quá hạn: ghi để YC về DANG_TIM_GS.
    await this.ghiQuaHan({ yeuCauId });

    const yeuCau = await this.prisma.yeuCau.findUnique({
      where: { id: yeuCauId },
      select: YEU_CAU_GHEP_SELECT,
    });
    if (!yeuCau) throw new NotFoundException(KHONG_TIM_THAY_YEU_CAU);
    if (yeuCau.trangThai !== TrangThaiYeuCau.DANG_TIM_GS) {
      throw new ConflictException(
        `Chỉ gửi đề xuất khi yêu cầu ở DANG_TIM_GS (hiện tại: ${yeuCau.trangThai})`,
      );
    }

    const thamSo = await this.matching.docThamSo();
    if (giaSuIds.length > thamSo.soHoSoToiDa) {
      throw new BadRequestException(
        `Mỗi đợt đề xuất tối đa ${thamSo.soHoSoToiDa} hồ sơ`,
      );
    }
    const daXet = await this.matching.xetGiaSu(yeuCau, giaSuIds, thamSo);
    const biLoai = daXet.filter((gs) => gs.lyDoLoai.length > 0);
    if (biLoai.length > 0) {
      const chiTiet = biLoai.map(
        (gs) => `${gs.giaSu.ma} (${gs.lyDoLoai.join('; ')})`,
      );
      throw new ConflictException(
        `Gia sư không còn đủ tiêu chí: ${chiTiet.join(', ')}`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Khóa YC và bảo đảm nhu cầu vẫn đúng như lúc kiểm tiêu chí ở trên.
      const { count } = await tx.yeuCau.updateMany({
        where: this.dieuKienNhuCauKhongDoi(yeuCau),
        data: { trangThai: TrangThaiYeuCau.DA_DE_XUAT },
      });
      if (count === 0) {
        throw new ConflictException(
          'Yêu cầu vừa thay đổi, vui lòng tải lại và thử lại',
        );
      }
      const dotTruoc = await tx.deXuatGiaSu.findFirst({
        where: { yeuCauId },
        orderBy: [{ dot: 'desc' }],
        select: { dot: true },
      });
      const dot = (dotTruoc?.dot ?? 0) + 1;
      const thoiDiemGui = new Date();
      const hoSo = daXet.map((gs, i) => ({
        ma: maDeXuat(yeuCau.ma, dot, i + 1),
        yeuCauId,
        giaSuId: gs.giaSu.id,
        dot,
        thuTu: i + 1,
        diemPhuHop: gs.diemPhuHop,
        thoiDiemGui,
        // Cột bắt buộc: giá trị tạm, ghi lại khi PH chọn.
        hanPhanHoi: congGio(thoiDiemGui, thamSo.hanPhanHoiGio),
      }));
      await tx.deXuatGiaSu.createMany({ data: hoSo });
      await tx.nhatKyThayDoi.createMany({
        data: [
          ...hoSo.map((hs, i) =>
            nhatKyDeXuat(user.id, HanhDongDeXuat.GUI_DE_XUAT, hs.ma, {
              truong: 'giaSu',
              giaTriMoi: {
                ma: daXet[i].giaSu.ma,
                diemPhuHop: hs.diemPhuHop,
              },
            }),
          ),
          nhatKyYeuCau(
            user.id,
            yeuCau.ma,
            TrangThaiYeuCau.DANG_TIM_GS,
            TrangThaiYeuCau.DA_DE_XUAT,
          ),
        ],
      });
    });
    return this.layTheoYeuCau(yeuCauId, user);
  }

  // ---------- Phụ huynh (hoặc NV ghi nhận hộ) trả lời ----------

  async respondAsParent(
    id: number,
    dto: ParentRespondProposalDto,
    user: AuthUser,
  ): Promise<RequestProposalsDto> {
    const deXuat = await this.prisma.deXuatGiaSu.findUnique({
      where: { id },
      select: { yeuCau: { select: { id: true, ma: true } } },
    });
    if (!deXuat) throw new NotFoundException('Không tìm thấy đề xuất');
    const { yeuCau } = deXuat;
    await this.ghiQuaHan({ yeuCauId: yeuCau.id });

    const chon = dto.phanHoi === KetQuaPhanHoiPhuHuynh.CHON;
    const lyDo = dto.lyDo?.trim() ?? null;
    const thamSo = chon ? await this.matching.docThamSo() : null;

    await this.prisma.$transaction(async (tx) => {
      await this.khoaYeuCauDaDeXuat(tx, yeuCau.id);
      const bayGio = new Date();
      // Đóng lời mời vừa hết hạn giữa ghiQuaHan và lúc khóa YC để không kẹt CHON.
      const nhatKy = await this.dongLoiMoiHetHanCuaYeuCau(
        tx,
        yeuCau.id,
        bayGio,
      );
      const cacHoSo = await tx.deXuatGiaSu.findMany({
        where: { yeuCauId: yeuCau.id },
        select: HO_SO_SELECT,
      });
      const hoSo = cacHoSo.find((hs) => hs.id === id)!;
      kiemTraPhuHuynhTraLoi(hoSo, dotMoiNhat(cacHoSo), dto.phanHoi, bayGio);
      const hanPhanHoi = thamSo
        ? congGio(bayGio, thamSo.hanPhanHoiGio)
        : undefined;

      const { count } = await tx.deXuatGiaSu.updateMany({
        where: { id, phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHUA_PHAN_HOI },
        data: {
          phanHoiPhuHuynh: dto.phanHoi,
          lyDoPhuHuynh: lyDo,
          hanPhanHoi,
        },
      });
      if (count === 0) {
        throw new ConflictException('Phụ huynh đã trả lời hồ sơ này');
      }
      nhatKy.push(
        nhatKyDeXuat(
          user.id,
          chon
            ? HanhDongDeXuat.PHU_HUYNH_CHON
            : HanhDongDeXuat.PHU_HUYNH_TU_CHOI,
          hoSo.ma,
          {
            truong: 'phanHoiPhuHuynh',
            giaTriCu: PhanHoiDeXuatPhuHuynh.CHUA_PHAN_HOI,
            giaTriMoi: dto.phanHoi,
          },
          lyDo,
        ),
      );
      if (!chon) {
        nhatKy.push(
          ...(await this.traYeuCauNeuHetHoSo(tx, yeuCau, user.id, bayGio)),
        );
      }
      await tx.nhatKyThayDoi.createMany({ data: nhatKy });
    });
    return this.layTheoYeuCau(yeuCau.id, user);
  }

  // ---------- Lời mời của gia sư ----------

  async findMyInvitations(
    query: ListInvitationsQueryDto,
    user: AuthUser,
  ): Promise<TutorInvitationListDto> {
    const cuaToi = {
      giaSu: { taiKhoanId: user.id },
      phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
    };
    await this.ghiQuaHanCoGioiHan(`gs:${user.id}`, {
      giaSu: { taiKhoanId: user.id },
    });

    // Hai nhóm nối tiếp: đang chờ (hạn gần nhất trước), rồi đã xong (mới nhất trước).
    const loc = query.phanHoiGiaSu;
    const choTraLoi = PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI;
    const cacNhom: Pick<Prisma.DeXuatGiaSuFindManyArgs, 'where' | 'orderBy'>[] =
      [];
    if (loc === undefined || loc === choTraLoi) {
      cacNhom.push({
        where: { ...cuaToi, phanHoiGiaSu: choTraLoi },
        orderBy: [{ hanPhanHoi: 'asc' }, { id: 'asc' }],
      });
    }
    if (loc !== choTraLoi) {
      cacNhom.push({
        where: { ...cuaToi, phanHoiGiaSu: loc ?? { not: choTraLoi } },
        orderBy: [{ hanPhanHoi: 'desc' }, { id: 'desc' }],
      });
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    if (cacNhom.length === 1) {
      const nhom = cacNhom[0];
      const [total, loiMoi] = await Promise.all([
        this.prisma.deXuatGiaSu.count({ where: nhom.where }),
        this.prisma.deXuatGiaSu.findMany({
          ...nhom,
          select: LOI_MOI_SELECT,
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);
      return {
        items: loiMoi.map(toTutorInvitationDto),
        total,
        page,
        pageSize,
      };
    }

    let boQua = (page - 1) * pageSize;
    let total = 0;
    const items: TutorInvitationDto[] = [];
    for (const nhom of cacNhom) {
      const soDong = await this.prisma.deXuatGiaSu.count({
        where: nhom.where,
      });
      total += soDong;
      const conThieu = pageSize - items.length;
      if (conThieu > 0 && boQua < soDong) {
        const loiMoi = await this.prisma.deXuatGiaSu.findMany({
          ...nhom,
          select: LOI_MOI_SELECT,
          skip: boQua,
          take: conThieu,
        });
        items.push(...loiMoi.map(toTutorInvitationDto));
      }
      boQua = Math.max(0, boQua - soDong);
    }
    return { items, total, page, pageSize };
  }

  async findInvitation(
    id: number,
    user: AuthUser,
  ): Promise<TutorInvitationDto> {
    await this.ghiQuaHan({ id, giaSu: { taiKhoanId: user.id } });
    return this.layLoiMoi(id, user);
  }

  // ---------- Gia sư trả lời lời mời ----------

  async respondAsTutor(
    id: number,
    dto: TutorRespondProposalDto,
    user: AuthUser,
  ): Promise<TutorInvitationDto> {
    const loiMoi = await this.prisma.deXuatGiaSu.findFirst({
      where: {
        id,
        giaSu: { taiKhoanId: user.id },
        phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
      },
      select: { giaSuId: true, yeuCau: { select: YEU_CAU_GHEP_SELECT } },
    });
    if (!loiMoi) throw new ForbiddenException(KHONG_PHAI_LOI_MOI_CUA_MINH);
    const { giaSuId, yeuCau } = loiMoi;
    // Giao dịch riêng: lời mời quá hạn vẫn được ghi dù request này trả 409.
    await this.ghiQuaHan({ yeuCauId: yeuCau.id });

    const nhan = dto.phanHoi === KetQuaPhanHoiGiaSu.NHAN;
    const lyDo = dto.lyDo?.trim() ?? null;
    // Đọc trước giao dịch để không chiếm thêm kết nối khi đang giữ khóa.
    const thamSo = nhan ? await this.matching.docThamSo() : null;

    await this.prisma.$transaction(async (tx) => {
      const bayGio = new Date();
      const hoSo = await tx.deXuatGiaSu.findUniqueOrThrow({
        where: { id },
        select: HO_SO_SELECT,
      });
      kiemTraGiaSuTraLoi(hoSo, bayGio);
      await this.khoaYeuCauDaDeXuat(tx, yeuCau.id);
      if (thamSo) await this.kiemTraNhan(tx, giaSuId, yeuCau, thamSo, bayGio);

      const { count } = await tx.deXuatGiaSu.updateMany({
        where: { id, ...DANG_CHO_GIA_SU, hanPhanHoi: { gte: bayGio } },
        data: { phanHoiGiaSu: dto.phanHoi, lyDoGiaSu: lyDo },
      });
      if (count === 0) {
        throw new ConflictException('Lời mời đã được trả lời hoặc quá hạn');
      }
      const nhatKy = [
        nhatKyDeXuat(
          user.id,
          nhan ? HanhDongDeXuat.GIA_SU_NHAN : HanhDongDeXuat.GIA_SU_TU_CHOI,
          hoSo.ma,
          {
            truong: 'phanHoiGiaSu',
            giaTriCu: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
            giaTriMoi: dto.phanHoi,
          },
          lyDo,
        ),
      ];
      if (nhan) {
        nhatKy.push(
          await this.chuyenTuDaDeXuat(
            tx,
            yeuCau,
            TrangThaiYeuCau.DANG_HOC_THU,
            user.id,
          ),
        );
      } else {
        nhatKy.push(
          ...(await this.traYeuCauNeuHetHoSo(tx, yeuCau, user.id, bayGio)),
        );
      }
      await tx.nhatKyThayDoi.createMany({ data: nhatKy });
    });
    return this.layLoiMoi(id, user);
  }

  // ---------- Quá hạn (ghi lười, MVP không có cron) ----------

  /** Ghi QUA_HAN cho lời mời hết hạn; hết hồ sơ trong đợt thì YC về DANG_TIM_GS. */
  private async ghiQuaHan(pham: Prisma.DeXuatGiaSuWhereInput): Promise<void> {
    const hetHan = {
      ...DANG_CHO_GIA_SU,
      hanPhanHoi: { lt: new Date() },
    } satisfies Prisma.DeXuatGiaSuWhereInput;
    const quaHan = await this.prisma.deXuatGiaSu.findMany({
      where: { ...pham, ...hetHan },
      select: {
        id: true,
        ma: true,
        yeuCau: { select: { id: true, ma: true } },
      },
    });
    const theoYeuCau = new Map<number, typeof quaHan>();
    for (const dx of quaHan) {
      const nhom = theoYeuCau.get(dx.yeuCau.id) ?? [];
      theoYeuCau.set(dx.yeuCau.id, [...nhom, dx]);
    }

    for (const nhom of theoYeuCau.values()) {
      const { yeuCau } = nhom[0];
      await this.prisma.$transaction(async (tx) => {
        const dangDeXuat = await this.khoaYeuCau(tx, yeuCau.id);
        const bayGio = new Date();
        const nhatKy = await this.dongLoiMoiHetHanCuaYeuCau(
          tx,
          yeuCau.id,
          bayGio,
        );
        // Request khác đã ghi trước: không ghi nhật ký lần hai.
        if (nhatKy.length === 0) return;
        if (dangDeXuat) {
          nhatKy.push(
            ...(await this.traYeuCauNeuHetHoSo(tx, yeuCau, null, bayGio)),
          );
        }
        await tx.nhatKyThayDoi.createMany({ data: nhatKy });
      });
    }
  }

  // ---------- Hàm phụ trong giao dịch ----------

  /** Ghi QUA_HAN cho các lời mời đã hết hạn của một yêu cầu đang giữ khóa. */
  private async dongLoiMoiHetHanCuaYeuCau(
    tx: Tx,
    yeuCauId: number,
    bayGio: Date,
  ): Promise<NhatKy[]> {
    const hetHan = {
      ...DANG_CHO_GIA_SU,
      hanPhanHoi: { lt: bayGio },
    } satisfies Prisma.DeXuatGiaSuWhereInput;
    const danhSach = await tx.deXuatGiaSu.findMany({
      where: { yeuCauId, ...hetHan },
      select: { id: true, ma: true },
    });
    const nhatKy: NhatKy[] = [];
    for (const { id, ma } of danhSach) {
      const { count } = await tx.deXuatGiaSu.updateMany({
        where: { id, ...hetHan },
        data: { phanHoiGiaSu: PhanHoiDeXuatGiaSu.QUA_HAN },
      });
      if (count === 0) continue;
      nhatKy.push(
        nhatKyDeXuat(null, HanhDongDeXuat.GIA_SU_QUA_HAN, ma, {
          truong: 'phanHoiGiaSu',
          giaTriCu: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
          giaTriMoi: PhanHoiDeXuatGiaSu.QUA_HAN,
        }),
      );
    }
    return nhatKy;
  }

  /** UPDATE không đổi giá trị để khóa dòng YC tới hết giao dịch; false nếu YC không ở DA_DE_XUAT. */
  private async khoaYeuCau(tx: Tx, yeuCauId: number): Promise<boolean> {
    const { count } = await tx.yeuCau.updateMany({
      where: { id: yeuCauId, trangThai: TrangThaiYeuCau.DA_DE_XUAT },
      data: { trangThai: TrangThaiYeuCau.DA_DE_XUAT },
    });
    return count > 0;
  }

  private async khoaYeuCauDaDeXuat(tx: Tx, yeuCauId: number): Promise<void> {
    if (!(await this.khoaYeuCau(tx, yeuCauId))) {
      throw new ConflictException(KHONG_CON_DA_DE_XUAT);
    }
  }

  private async chuyenTuDaDeXuat(
    tx: Tx,
    yeuCau: { id: number; ma: string },
    dich: TrangThaiYeuCau,
    taiKhoanId: number | null,
  ): Promise<NhatKy> {
    const { count } = await tx.yeuCau.updateMany({
      where: { id: yeuCau.id, trangThai: TrangThaiYeuCau.DA_DE_XUAT },
      data: { trangThai: dich },
    });
    if (count === 0) throw new ConflictException(KHONG_CON_DA_DE_XUAT);
    return nhatKyYeuCau(
      taiKhoanId,
      yeuCau.ma,
      TrangThaiYeuCau.DA_DE_XUAT,
      dich,
    );
  }

  /** Gọi khi đã khóa YC; trả nhật ký chuyển trạng thái (rỗng nếu đợt còn hồ sơ mở). */
  private async traYeuCauNeuHetHoSo(
    tx: Tx,
    yeuCau: { id: number; ma: string },
    taiKhoanId: number | null,
    bayGio: Date,
  ): Promise<NhatKy[]> {
    const cacHoSo = await tx.deXuatGiaSu.findMany({
      where: { yeuCauId: yeuCau.id },
      select: HO_SO_SELECT,
    });
    if (!daHetHoSo(dotMoiNhat(cacHoSo), bayGio)) return [];
    return [
      await this.chuyenTuDaDeXuat(
        tx,
        yeuCau,
        TrangThaiYeuCau.DANG_TIM_GS,
        taiKhoanId,
      ),
    ];
  }

  /**
   * Khóa dòng GiaSu rồi mới đọc hồ sơ và lịch: gia sư bấm nhận hai lời mời cùng
   * lúc thì lượt sau thấy chỗ lượt trước đã giữ, hoặc sửa hồ sơ thì bị chặn.
   */
  private async kiemTraNhan(
    tx: Tx,
    giaSuId: number,
    yeuCau: YeuCauGhep,
    thamSo: ThamSoGhep,
    bayGio: Date,
  ): Promise<void> {
    const { count } = await tx.giaSu.updateMany({
      where: { id: giaSuId, trangThai: TrangThaiGiaSu.DANG_HOAT_DONG },
      data: { trangThai: TrangThaiGiaSu.DANG_HOAT_DONG },
    });
    if (count === 0) {
      throw new ConflictException(
        'Hồ sơ gia sư không còn hoạt động, không thể nhận lớp',
      );
    }
    const giaSu = await tx.giaSu.findUniqueOrThrow({
      where: { id: giaSuId },
      select: {
        trangThai: true,
        hinhThucDay: true,
        khuVucNhanDay: true,
        soLopToiDa: true,
        taiKhoan: { select: { trangThai: true } },
        monDay: {
          where: { monHocId: yeuCau.monHocId },
          select: { monHocId: true, capLop: true },
        },
        lichRanh: { select: { thu: true, gioBatDau: true, gioKetThuc: true } },
      },
    });
    const soCoTaiKhoan = await tx.giaSu.count({
      where: { id: giaSuId, taiKhoanNganHangMaHoa: { not: null } },
    });
    const lichDay = await taiLichDay(
      tx,
      [giaSuId],
      bayGio,
      yeuCau.ngayMuonBatDau,
    );
    const loi = kiemTraNhanLop(
      nhuCauGhep(yeuCau, bayGio),
      {
        coTaiKhoanNganHang: soCoTaiKhoan > 0,
        trangThai: giaSu.trangThai as TrangThaiGiaSu,
        taiKhoanHoatDong:
          giaSu.taiKhoan?.trangThai === TrangThaiTaiKhoan.HOAT_DONG,
        capDayMon:
          giaSu.monDay.find((m) => m.monHocId === yeuCau.monHocId)?.capLop ??
          null,
        hinhThucDay: giaSu.hinhThucDay as HinhThucDay,
        khuVucNhanDay: giaSu.khuVucNhanDay,
        soLopToiDaRieng: giaSu.soLopToiDa,
        lichRanh: giaSu.lichRanh.map(khoangTuanCuaLich),
        ...lichDay.get(giaSuId)!,
      },
      thamSo,
    );
    if (loi) throw new ConflictException(loi);
  }

  private dieuKienNhuCauKhongDoi(yeuCau: YeuCauGhep): Prisma.YeuCauWhereInput {
    const { ma: _ma, khungGioMongMuon, ...conLai } = yeuCau;
    return {
      ...conLai,
      khungGioMongMuon: { equals: khungGioMongMuon as Prisma.InputJsonValue },
    };
  }

  // ---------- Dựng phản hồi ----------

  private async layTheoYeuCau(
    yeuCauId: number,
    user: AuthUser,
  ): Promise<RequestProposalsDto> {
    const yeuCau = await this.prisma.yeuCau.findUnique({
      where: { id: yeuCauId },
      select: { id: true, ma: true, trangThai: true },
    });
    if (!yeuCau) throw new NotFoundException(KHONG_TIM_THAY_YEU_CAU);
    const deXuat = await this.prisma.deXuatGiaSu.findMany({
      where: { yeuCauId },
      include: DE_XUAT_INCLUDE,
    });
    const anh = await this.taoUrlAnh(
      deXuat.map((dx) => dx.giaSu.anhChanDung),
      user,
    );
    return toRequestProposalsDto(yeuCau, deXuat, anh, user.vaiTro);
  }

  private async layLoiMoi(
    id: number,
    user: AuthUser,
  ): Promise<TutorInvitationDto> {
    const loiMoi = await this.prisma.deXuatGiaSu.findFirst({
      where: {
        id,
        giaSu: { taiKhoanId: user.id },
        phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
      },
      select: LOI_MOI_SELECT,
    });
    if (!loiMoi) throw new ForbiddenException(KHONG_PHAI_LOI_MOI_CUA_MINH);
    return toTutorInvitationDto(loiMoi);
  }

  /** Ảnh không phải dữ liệu cốt lõi: thiếu tệp hoặc Storage lỗi thì trả null, không làm hỏng API. */
  private async taoUrlAnh(
    cacPath: readonly string[],
    user: AuthUser,
  ): Promise<Map<string, string | null>> {
    const khacNhau = [...new Set(cacPath)];
    const url = await Promise.all(
      khacNhau.map((path) =>
        this.storage.createSignedUrl({ path }, user).then(
          (kq) => kq.url,
          () => null,
        ),
      ),
    );
    return new Map(khacNhau.map((path, i) => [path, url[i]]));
  }
}

function dotMoiNhat<T extends { dot: number }>(cacHoSo: readonly T[]): T[] {
  const dot = Math.max(...cacHoSo.map((hs) => hs.dot));
  return cacHoSo.filter((hs) => hs.dot === dot);
}
