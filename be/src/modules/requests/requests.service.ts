import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { chuanHoaEmail } from '../../common/chuan-hoa.js';
import {
  hocVienCuaMinh,
  nguoiThanhToanCuaMinh,
} from '../../common/auth/ownership.service.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import {
  TrangThaiTaiKhoan,
  VaiTro,
} from '../../common/enums/tai-khoan.enum.js';
import {
  HinhThucHoc,
  LoaiDangKyYeuCau,
  TrangThaiCapNhatYeuCau,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import {
  type KhungGio,
  dateSangNgay,
  homNayTaiVietNam,
  kiemTraKhungGio,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy, timTruongThayDoi } from '../../common/nhat-ky.js';
import { maLoiPrisma, truongBiTrung } from '../../common/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { BCRYPT_ROUNDS } from '../auth/auth.constants.js';
import { LOAI_DOI_TUONG_PHU_HUYNH } from '../parents/parents.service.js';
import {
  LOAI_DOI_TUONG_HOC_VIEN,
  QUAN_HE_BAN_THAN,
  kiemTraDongYPhuHuynh,
  kiemTraNgaySinhVaTuoi,
  kiemTraQuyTacDaiDien,
} from '../students/quy-tac-hoc-vien.js';
import type { CreateRequestDto } from './dto/create-request.dto.js';
import type { ListRequestsQueryDto } from './dto/list-requests-query.dto.js';
import type { RequestListResponseDto } from './dto/request-list-response.dto.js';
import type { RequestDetailDto } from './dto/request.dto.js';
import type {
  SubmitParentRegistrationDto,
  SubmitRequestDto,
  SubmitRequestResultDto,
  SubmitSelfRegistrationDto,
} from './dto/submit-request.dto.js';
import type { UpdateRequestStatusDto } from './dto/update-request-status.dto.js';
import type { UpdateRequestDto } from './dto/update-request.dto.js';
import {
  HanhDongYeuCau,
  LOAI_DOI_TUONG_YEU_CAU,
  TRANG_THAI_DUOC_SUA_NHU_CAU,
  kiemTraChuyenTrangThai,
  kiemTraDiaChiHoc,
  kiemTraMonHocVaTT29,
} from './quy-tac-yeu-cau.js';
import {
  YEU_CAU_CHI_TIET_INCLUDE,
  toRequestDetailDto,
  toRequestDto,
} from './request.mapper.js';

const TRUONG_SUA_YEU_CAU = [
  'monHocId',
  'capHoc',
  'khoiLop',
  'mucTieu',
  'hinhThuc',
  'diaChi',
  'soBuoiMoiTuan',
  'thoiLuongPhut',
  'khungGioMongMuon',
  'hocLucHienTai',
  'tieuChiGiaSu',
  'nganSachMoiBuoi',
  'ngayMuonBatDau',
  'nhanVienPhuTrachId',
] as const;

function chuanHoaKhungGio(khungGio: readonly KhungGio[]): Prisma.InputJsonValue {
  return khungGio.map((k) => ({
    thu: k.thu,
    gioBatDau: k.gioBatDau,
    gioKetThuc: k.gioKetThuc,
  })) as unknown as Prisma.InputJsonValue;
}

function chuyenLoiTrungSubmit(error: unknown): unknown {
  if (maLoiPrisma(error) !== 'P2002') return error;
  const truong = truongBiTrung(error);
  if (truong.includes('tenDangNhap') || truong.includes('soDienThoai')) {
    return new ConflictException(
      'Số điện thoại đã có tài khoản hoặc hồ sơ phụ huynh; vui lòng đăng nhập hoặc liên hệ trung tâm',
    );
  }
  return new ConflictException('Dữ liệu đã tồn tại');
}

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Gửi yêu cầu lần đầu (công khai) ----------

  async submit(dto: SubmitRequestDto): Promise<SubmitRequestResultDto> {
    const { dangKy, nhuCau } = dto;
    const laPhuHuynh = dangKy.loaiDangKy === LoaiDangKyYeuCau.PHU_HUYNH;

    const capHocHocViens = laPhuHuynh
      ? (dangKy as SubmitParentRegistrationDto).hocVien.map((hv) => hv.capHoc)
      : [(dangKy as SubmitSelfRegistrationDto).banThan.capHoc];

    await this.kiemTraNhuCau(
      {
        monHocId: nhuCau.monHocId,
        capHoc: nhuCau.capHoc,
        hinhThuc: nhuCau.hinhThuc,
        diaChi: nhuCau.diaChi,
        khungGioMongMuon: nhuCau.khungGioMongMuon,
      },
      capHocHocViens,
      true,
    );

    let danhSachHvChuan: {
      hoTen: string;
      ngaySinh: Date;
      gioiTinh: string | null;
      capHoc: CapHoc;
      khoiLop: string;
      quanHeVoiNguoiDaiDien: string;
      truong: string | null;
      hocLuc: string | null;
      soDienThoai: string | null;
      email: string | null;
      diaChi: string | null;
    }[] = [];

    if (laPhuHuynh) {
      const dkPh = dangKy as SubmitParentRegistrationDto;
      danhSachHvChuan = dkPh.hocVien.map((hv) => {
        const tuoi = kiemTraNgaySinhVaTuoi(hv.ngaySinh);
        const quanHe = kiemTraQuyTacDaiDien({
          tuoi,
          coPhuHuynh: true,
          quanHe: hv.quanHeVoiNguoiDaiDien,
        });
        return {
          hoTen: hv.hoTen.trim(),
          ngaySinh: ngaySangDate(hv.ngaySinh),
          gioiTinh: hv.gioiTinh ?? null,
          capHoc: hv.capHoc,
          khoiLop: hv.khoiLop.trim(),
          quanHeVoiNguoiDaiDien: quanHe,
          truong: hv.truong?.trim() ?? null,
          hocLuc: hv.hocLuc?.trim() ?? null,
          soDienThoai: hv.soDienThoai ?? null,
          email: chuanHoaEmail(hv.email) ?? null,
          diaChi: hv.diaChi?.trim() ?? null,
        };
      });
    } else {
      const dkBt = dangKy as SubmitSelfRegistrationDto;
      const tuoi = kiemTraNgaySinhVaTuoi(dkBt.banThan.ngaySinh);
      kiemTraQuyTacDaiDien({
        tuoi,
        coPhuHuynh: false,
        quanHe: QUAN_HE_BAN_THAN,
      });
      danhSachHvChuan = [
        {
          hoTen: dkBt.banThan.hoTen.trim(),
          ngaySinh: ngaySangDate(dkBt.banThan.ngaySinh),
          gioiTinh: dkBt.banThan.gioiTinh ?? null,
          capHoc: dkBt.banThan.capHoc,
          khoiLop: dkBt.banThan.khoiLop.trim(),
          quanHeVoiNguoiDaiDien: QUAN_HE_BAN_THAN,
          truong: dkBt.banThan.truong?.trim() ?? null,
          hocLuc: dkBt.banThan.hocLuc?.trim() ?? null,
          soDienThoai: dkBt.banThan.soDienThoai,
          email: chuanHoaEmail(dkBt.banThan.email) ?? null,
          diaChi: dkBt.banThan.diaChi?.trim() ?? null,
        },
      ];
    }

    const soDienThoaiDangNhap = laPhuHuynh
      ? (dangKy as SubmitParentRegistrationDto).phuHuynh.soDienThoai
      : (dangKy as SubmitSelfRegistrationDto).banThan.soDienThoai;

    await this.kiemTraTrungSoDienThoai(soDienThoaiDangNhap);
    const nhanVienPhuTrachId = null;
    const matKhauHash = await bcrypt.hash(dangKy.matKhau, BCRYPT_ROUNDS);
    const thoiDiem = new Date();
    const diaChiYeuCau =
      nhuCau.hinhThuc === HinhThucHoc.TAI_NHA
        ? (nhuCau.diaChi?.trim() ?? null)
        : null;

    try {
      const yeuCau = await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          const taiKhoan = await tx.taiKhoan.create({
            data: {
              tenDangNhap: soDienThoaiDangNhap,
              matKhauHash,
              vaiTro: { connect: { ma: VaiTro.PHU_HUYNH } },
            },
            select: { id: true },
          });

          const nhatKy: Prisma.NhatKyThayDoiCreateManyInput[] = [];
          let nguoiThanhToanId: number;
          const hocVienIds: number[] = [];

          if (laPhuHuynh) {
            const dkPh = dangKy as SubmitParentRegistrationDto;
            const phMoiNhat = await tx.phuHuynh.findFirst({
              where: { ma: { startsWith: 'PH' } },
              orderBy: { id: 'desc' },
              select: { ma: true },
            });
            const maPh = maTiepTheo('PH', 5, phMoiNhat ? [phMoiNhat.ma] : []);
            const ph = await tx.phuHuynh.create({
              data: {
                ma: maPh,
                hoTen: dkPh.phuHuynh.hoTen.trim(),
                soDienThoai: dkPh.phuHuynh.soDienThoai,
                email: chuanHoaEmail(dkPh.phuHuynh.email) ?? null,
                zalo: dkPh.phuHuynh.zalo?.trim() ?? null,
                diaChi: dkPh.phuHuynh.diaChi?.trim() ?? null,
                kenhTiepNhan: 'WEBSITE',
                dongYXuLyDuLieu: true,
                thoiDiemGhiNhanDongY: thoiDiem,
                taiKhoanId: taiKhoan.id,
                nguoiThanhToan: { create: {} },
              },
              select: {
                id: true,
                ma: true,
                nguoiThanhToan: { select: { id: true } },
              },
            });
            nguoiThanhToanId = ph.nguoiThanhToan!.id;
            nhatKy.push(
              taoBanGhiNhatKy({
                taiKhoanId: taiKhoan.id,
                hanhDong: 'TAO_MOI',
                loaiDoiTuong: LOAI_DOI_TUONG_PHU_HUYNH,
                maBanGhi: ph.ma,
                truong: 'hoSo',
                giaTriCu: null,
                giaTriMoi: { dongYXuLyDuLieu: true, kenhTiepNhan: 'WEBSITE' },
              }),
            );

            const hvMoiNhat = await tx.hocVien.findFirst({
              where: { ma: { startsWith: 'HV' } },
              orderBy: { id: 'desc' },
              select: { ma: true },
            });
            let maHvTruoc = hvMoiNhat?.ma;
            for (const hvData of danhSachHvChuan) {
              const maHv = maTiepTheo('HV', 5, maHvTruoc ? [maHvTruoc] : []);
              maHvTruoc = maHv;
              const hv = await tx.hocVien.create({
                data: {
                  ma: maHv,
                  ...hvData,
                  phuHuynhId: ph.id,
                },
                select: { id: true, ma: true },
              });
              hocVienIds.push(hv.id);
            }
          } else {
            const hvMoiNhat = await tx.hocVien.findFirst({
              where: { ma: { startsWith: 'HV' } },
              orderBy: { id: 'desc' },
              select: { ma: true },
            });
            const maHv = maTiepTheo('HV', 5, hvMoiNhat ? [hvMoiNhat.ma] : []);
            const hv = await tx.hocVien.create({
              data: {
                ma: maHv,
                ...danhSachHvChuan[0],
                phuHuynhId: null,
                taiKhoanId: taiKhoan.id,
                nguoiThanhToan: { create: {} },
              },
              select: {
                id: true,
                ma: true,
                nguoiThanhToan: { select: { id: true } },
              },
            });
            nguoiThanhToanId = hv.nguoiThanhToan!.id;
            hocVienIds.push(hv.id);
            nhatKy.push(
              taoBanGhiNhatKy({
                taiKhoanId: taiKhoan.id,
                hanhDong: 'DONG_Y_XU_LY_DU_LIEU',
                loaiDoiTuong: LOAI_DOI_TUONG_HOC_VIEN,
                maBanGhi: hv.ma,
                truong: 'dongYXuLyDuLieu',
                giaTriCu: null,
                giaTriMoi: {
                  dongY: true,
                  thoiDiem: thoiDiem.toISOString(),
                },
              }),
            );
          }

          const ycMoiNhat = await tx.yeuCau.findFirst({
            where: { ma: { startsWith: 'YC' } },
            orderBy: { id: 'desc' },
            select: { ma: true },
          });
          const maYc = maTiepTheo('YC', 5, ycMoiNhat ? [ycMoiNhat.ma] : []);
          const yc = await tx.yeuCau.create({
            data: {
              ma: maYc,
              nguoiThanhToanId,
              monHocId: nhuCau.monHocId,
              nhanVienPhuTrachId,
              ngayTiepNhan: thoiDiem,
              kenhTiepNhan: 'WEBSITE',
              capHoc: nhuCau.capHoc,
              khoiLop: nhuCau.khoiLop.trim(),
              mucTieu: nhuCau.mucTieu.trim(),
              hinhThuc: nhuCau.hinhThuc,
              diaChi: diaChiYeuCau,
              soBuoiMoiTuan: nhuCau.soBuoiMoiTuan,
              thoiLuongPhut: nhuCau.thoiLuongPhut,
              khungGioMongMuon: chuanHoaKhungGio(nhuCau.khungGioMongMuon),
              hocLucHienTai: nhuCau.hocLucHienTai?.trim() ?? null,
              tieuChiGiaSu: nhuCau.tieuChiGiaSu?.trim() ?? null,
              nganSachMoiBuoi: nhuCau.nganSachMoiBuoi ?? null,
              ngayMuonBatDau: nhuCau.ngayMuonBatDau
                ? ngaySangDate(nhuCau.ngayMuonBatDau)
                : null,
              trangThai: TrangThaiYeuCau.MOI,
              hocVien: {
                create: hocVienIds.map((hocVienId) => ({ hocVienId })),
              },
            },
            select: { ma: true, ngayTiepNhan: true },
          });

          nhatKy.push(
            taoBanGhiNhatKy({
              taiKhoanId: taiKhoan.id,
              hanhDong: HanhDongYeuCau.TAO_MOI,
              loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
              maBanGhi: yc.ma,
              truong: 'trangThai',
              giaTriCu: null,
              giaTriMoi: TrangThaiYeuCau.MOI,
            }),
          );
          await tx.nhatKyThayDoi.createMany({ data: nhatKy });
          return yc;
        }),
      );

      return {
        ma: yeuCau.ma,
        trangThai: TrangThaiYeuCau.MOI,
        ngayTiepNhan: yeuCau.ngayTiepNhan,
        tenDangNhap: soDienThoaiDangNhap,
        loaiDangKy: dangKy.loaiDangKy,
      };
    } catch (error) {
      throw chuyenLoiTrungSubmit(error);
    }
  }

  // ---------- Tạo yêu cầu từ hồ sơ có sẵn (riêng tư) ----------

  async create(
    dto: CreateRequestDto,
    user: AuthUser,
  ): Promise<RequestDetailDto> {
    const laPhuHuynh = user.vaiTro === VaiTro.PHU_HUYNH;
    let kenhTiepNhan: string;
    let nhanVienPhuTrachId: number | null;
    let payer: {
      id: number;
      phuHuynhId: number | null;
      hocVienId: number | null;
      phuHuynh: { dongYXuLyDuLieu: boolean | null } | null;
    };
    let hocViens: { id: number; phuHuynhId: number | null; capHoc: string }[];

    if (laPhuHuynh) {
      if (
        dto.kenhTiepNhan !== undefined ||
        dto.nhanVienPhuTrachId !== undefined
      ) {
        throw new ForbiddenException(
          'Phụ huynh không được tự chỉ định kênh tiếp nhận hoặc nhân viên phụ trách',
        );
      }

      const timPayer = await this.prisma.nguoiThanhToan.findFirst({
        where: {
          id: dto.nguoiThanhToanId,
          ...nguoiThanhToanCuaMinh(user.id),
        },
        select: {
          id: true,
          phuHuynhId: true,
          hocVienId: true,
          phuHuynh: { select: { dongYXuLyDuLieu: true } },
        },
      });
      if (!timPayer) {
        throw new ForbiddenException(
          'Không có quyền sử dụng hồ sơ người thanh toán này',
        );
      }
      payer = timPayer;

      hocViens = await this.prisma.hocVien.findMany({
        where: {
          id: { in: dto.hocVienIds },
          ...hocVienCuaMinh(user.id),
        },
        select: { id: true, phuHuynhId: true, capHoc: true },
      });
      if (hocViens.length !== dto.hocVienIds.length) {
        throw new ForbiddenException(
          'Không có quyền chọn một hoặc nhiều học viên đã chỉ định',
        );
      }

      kenhTiepNhan = 'WEBSITE';
      nhanVienPhuTrachId = null;
    } else {
      if (!dto.kenhTiepNhan || !dto.kenhTiepNhan.trim()) {
        throw new BadRequestException(
          'Nhân viên điều phối bắt buộc ghi kênh tiếp nhận',
        );
      }
      kenhTiepNhan = dto.kenhTiepNhan.trim();

      const timPayer = await this.prisma.nguoiThanhToan.findUnique({
        where: { id: dto.nguoiThanhToanId },
        select: {
          id: true,
          phuHuynhId: true,
          hocVienId: true,
          phuHuynh: { select: { dongYXuLyDuLieu: true } },
        },
      });
      if (!timPayer) {
        throw new NotFoundException('Không tìm thấy người thanh toán');
      }
      payer = timPayer;

      hocViens = await this.prisma.hocVien.findMany({
        where: { id: { in: dto.hocVienIds } },
        select: { id: true, phuHuynhId: true, capHoc: true },
      });
      if (hocViens.length !== dto.hocVienIds.length) {
        throw new NotFoundException('Không tìm thấy một hoặc nhiều học viên');
      }

      if (dto.nhanVienPhuTrachId !== undefined) {
        nhanVienPhuTrachId = await this.kiemTraNhanVienDieuPhoi(
          dto.nhanVienPhuTrachId,
        );
      } else {
        const nvCuaUser = await this.prisma.nhanVien.findUnique({
          where: { taiKhoanId: user.id },
          select: { id: true, trangThai: true },
        });
        if (!nvCuaUser || nvCuaUser.trangThai !== TrangThaiTaiKhoan.HOAT_DONG) {
          throw new ForbiddenException(
            'Tài khoản điều phối không có hồ sơ nhân viên đang hoạt động',
          );
        }
        nhanVienPhuTrachId = nvCuaUser.id;
      }
    }

    const coPh = payer.phuHuynhId !== null;
    const coHv = payer.hocVienId !== null;
    if (coPh === coHv) {
      throw new InternalServerErrorException(
        'Dữ liệu người thanh toán không hợp lệ (vi phạm XOR)',
      );
    }

    if (coPh) {
      kiemTraDongYPhuHuynh(payer.phuHuynh?.dongYXuLyDuLieu ?? null);
      const khongCungPh = hocViens.some(
        (hv) => hv.phuHuynhId !== payer.phuHuynhId,
      );
      if (khongCungPh) {
        throw laPhuHuynh
          ? new ForbiddenException('Học viên không thuộc người thanh toán này')
          : new BadRequestException(
              'Tất cả học viên phải thuộc cùng một phụ huynh thanh toán',
            );
      }
    } else {
      if (
        dto.hocVienIds.length !== 1 ||
        dto.hocVienIds[0] !== payer.hocVienId
      ) {
        throw laPhuHuynh
          ? new ForbiddenException(
              'Học viên tự đại diện chỉ được tạo yêu cầu cho chính mình',
            )
          : new BadRequestException(
              'Người thanh toán tự đại diện chỉ được chọn đúng học viên đó',
            );
      }
    }

    await this.kiemTraNhuCau(
      {
        monHocId: dto.nhuCau.monHocId,
        capHoc: dto.nhuCau.capHoc,
        hinhThuc: dto.nhuCau.hinhThuc,
        diaChi: dto.nhuCau.diaChi,
        khungGioMongMuon: dto.nhuCau.khungGioMongMuon,
      },
      hocViens.map((hv) => hv.capHoc),
      false,
    );

    const thoiDiem = new Date();
    const diaChiYeuCau =
      dto.nhuCau.hinhThuc === HinhThucHoc.TAI_NHA
        ? (dto.nhuCau.diaChi?.trim() ?? null)
        : null;

    const taoMoi = await thuLaiKhiTrungMa(() =>
      this.prisma.$transaction(async (tx) => {
        const moiNhat = await tx.yeuCau.findFirst({
          where: { ma: { startsWith: 'YC' } },
          orderBy: { id: 'desc' },
          select: { ma: true },
        });
        const ma = maTiepTheo('YC', 5, moiNhat ? [moiNhat.ma] : []);
        const yc = await tx.yeuCau.create({
          data: {
            ma,
            nguoiThanhToanId: payer.id,
            monHocId: dto.nhuCau.monHocId,
            nhanVienPhuTrachId,
            ngayTiepNhan: thoiDiem,
            kenhTiepNhan,
            capHoc: dto.nhuCau.capHoc,
            khoiLop: dto.nhuCau.khoiLop.trim(),
            mucTieu: dto.nhuCau.mucTieu.trim(),
            hinhThuc: dto.nhuCau.hinhThuc,
            diaChi: diaChiYeuCau,
            soBuoiMoiTuan: dto.nhuCau.soBuoiMoiTuan,
            thoiLuongPhut: dto.nhuCau.thoiLuongPhut,
            khungGioMongMuon: chuanHoaKhungGio(dto.nhuCau.khungGioMongMuon),
            hocLucHienTai: dto.nhuCau.hocLucHienTai?.trim() ?? null,
            tieuChiGiaSu: dto.nhuCau.tieuChiGiaSu?.trim() ?? null,
            nganSachMoiBuoi: dto.nhuCau.nganSachMoiBuoi ?? null,
            ngayMuonBatDau: dto.nhuCau.ngayMuonBatDau
              ? ngaySangDate(dto.nhuCau.ngayMuonBatDau)
              : null,
            trangThai: TrangThaiYeuCau.MOI,
            hocVien: {
              create: dto.hocVienIds.map((hocVienId) => ({ hocVienId })),
            },
          },
          include: YEU_CAU_CHI_TIET_INCLUDE,
        });
        await tx.nhatKyThayDoi.create({
          data: taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongYeuCau.TAO_MOI,
            loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
            maBanGhi: yc.ma,
            truong: 'trangThai',
            giaTriCu: null,
            giaTriMoi: TrangThaiYeuCau.MOI,
          }),
        });
        return yc;
      }),
    );

    return toRequestDetailDto(taoMoi);
  }

  // ---------- Danh sách & Chi tiết ----------

  async findAll(
    query: ListRequestsQueryDto,
    user: AuthUser,
  ): Promise<RequestListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const tuKhoa = query.q?.trim();

    const dieuKien: Prisma.YeuCauWhereInput[] = [];
    if (user.vaiTro === VaiTro.PHU_HUYNH) {
      dieuKien.push({ nguoiThanhToan: nguoiThanhToanCuaMinh(user.id) });
    }
    if (query.trangThai !== undefined) {
      dieuKien.push({ trangThai: query.trangThai });
    }
    if (query.monHocId !== undefined) {
      dieuKien.push({ monHocId: query.monHocId });
    }
    if (query.nguoiThanhToanId !== undefined) {
      dieuKien.push({ nguoiThanhToanId: query.nguoiThanhToanId });
    }
    if (
      query.chuaPhanCong === true &&
      query.nhanVienPhuTrachId !== undefined
    ) {
      throw new BadRequestException(
        'Không thể lọc đồng thời nhanVienPhuTrachId và chuaPhanCong=true',
      );
    }
    if (query.nhanVienPhuTrachId !== undefined) {
      dieuKien.push({ nhanVienPhuTrachId: query.nhanVienPhuTrachId });
    }
    if (query.chuaPhanCong === true) {
      dieuKien.push({ nhanVienPhuTrachId: null });
    }
    if (tuKhoa) {
      dieuKien.push({ ma: { contains: tuKhoa, mode: 'insensitive' } });
    }

    const where: Prisma.YeuCauWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};

    const [items, total] = await Promise.all([
      this.prisma.yeuCau.findMany({
        where,
        include: YEU_CAU_CHI_TIET_INCLUDE,
        orderBy: [{ ngayTiepNhan: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.yeuCau.count({ where }),
    ]);

    return { items: items.map(toRequestDto), total, page, pageSize };
  }

  async findOne(id: number): Promise<RequestDetailDto> {
    const yc = await this.prisma.yeuCau.findUnique({
      where: { id },
      include: YEU_CAU_CHI_TIET_INCLUDE,
    });
    if (!yc) {
      throw new NotFoundException('Không tìm thấy yêu cầu tìm gia sư');
    }
    return toRequestDetailDto(yc);
  }

  // ---------- Sửa nhu cầu / NV phụ trách ----------

  async update(
    id: number,
    dto: UpdateRequestDto,
    user: AuthUser,
  ): Promise<RequestDetailDto> {
    if (user.vaiTro !== VaiTro.DIEU_PHOI) {
      throw new ForbiddenException(
        'Chỉ nhân viên điều phối được sửa yêu cầu',
      );
    }

    const hienTai = await this.prisma.yeuCau.findUnique({
      where: { id },
      include: YEU_CAU_CHI_TIET_INCLUDE,
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy yêu cầu tìm gia sư');
    }

    if (
      !TRANG_THAI_DUOC_SUA_NHU_CAU.includes(
        hienTai.trangThai as TrangThaiYeuCau,
      )
    ) {
      throw new ConflictException(
        `Không thể sửa nhu cầu khi yêu cầu đang ở trạng thái ${hienTai.trangThai}`,
      );
    }

    const nhanVienHienTai = await this.layNhanVienDieuPhoiCuaTaiKhoan(user.id);
    const nhanVienMoiId = dto.nhanVienPhuTrachId;
    const doiNguoiPhuTrach =
      nhanVienMoiId !== undefined &&
      nhanVienMoiId !== hienTai.nhanVienPhuTrachId;
    const lyDo = dto.lyDo?.trim();

    if (
      !doiNguoiPhuTrach &&
      dto.nhuCau === undefined &&
      nhanVienMoiId !== undefined &&
      nhanVienMoiId === hienTai.nhanVienPhuTrachId
    ) {
      return toRequestDetailDto(hienTai);
    }

    if (dto.lyDo !== undefined && !doiNguoiPhuTrach) {
      throw new BadRequestException(
        'Chỉ gửi lý do khi thay đổi người phụ trách',
      );
    }

    if (doiNguoiPhuTrach) {
      if (hienTai.nhanVienPhuTrachId === null) {
        if (nhanVienMoiId !== nhanVienHienTai) {
          throw new ForbiddenException(
            'Bạn chỉ có thể nhận phụ trách yêu cầu cho chính mình',
          );
        }
        if (dto.lyDo !== undefined) {
          throw new BadRequestException(
            'Không gửi lý do khi tự nhận yêu cầu chưa có người phụ trách',
          );
        }
      } else {
        if (
          hienTai.nhanVienPhuTrachId !== nhanVienHienTai &&
          (await this.laNhanVienDieuPhoiDangHoatDong(
            hienTai.nhanVienPhuTrachId,
          ))
        ) {
          throw new ForbiddenException(
            'Chỉ người đang phụ trách mới được bàn giao yêu cầu',
          );
        }
        if (!lyDo) {
          throw new BadRequestException(
            'Cần nhập lý do bàn giao (1–500 ký tự)',
          );
        }
      }

      await this.kiemTraNhanVienDieuPhoi(nhanVienMoiId);
    }

    const nc = dto.nhuCau;
    if (
      nc !== undefined &&
      hienTai.nhanVienPhuTrachId !== nhanVienHienTai &&
      !(doiNguoiPhuTrach && nhanVienMoiId === nhanVienHienTai)
    ) {
      throw new ForbiddenException(
        'Chỉ người đang phụ trách mới được sửa nhu cầu yêu cầu',
      );
    }
    const monHocIdMoi = nc?.monHocId ?? hienTai.monHocId;
    const capHocMoi = (nc?.capHoc ?? hienTai.capHoc) as CapHoc;
    const hinhThucMoi = (nc?.hinhThuc ?? hienTai.hinhThuc) as HinhThucHoc;
    const diaChiMoi =
      nc?.diaChi !== undefined
        ? nc.diaChi === null
          ? null
          : nc.diaChi.trim()
        : hienTai.diaChi;
    const khungGioMoi =
      nc?.khungGioMongMuon !== undefined
        ? nc.khungGioMongMuon
        : (hienTai.khungGioMongMuon as unknown as KhungGio[]);

    if (nc !== undefined) {
      await this.kiemTraNhuCau(
        {
          monHocId: monHocIdMoi,
          capHoc: capHocMoi,
          hinhThuc: hinhThucMoi,
          diaChi: diaChiMoi,
          khungGioMongMuon: khungGioMoi,
        },
        hienTai.hocVien.map((hv) => hv.hocVien.capHoc),
        false,
      );
    }

    const soSanhCu: Record<string, unknown> = {
      monHocId: hienTai.monHocId,
      capHoc: hienTai.capHoc,
      khoiLop: hienTai.khoiLop,
      mucTieu: hienTai.mucTieu,
      hinhThuc: hienTai.hinhThuc,
      diaChi: hienTai.diaChi,
      soBuoiMoiTuan: hienTai.soBuoiMoiTuan,
      thoiLuongPhut: hienTai.thoiLuongPhut,
      khungGioMongMuon: hienTai.khungGioMongMuon,
      hocLucHienTai: hienTai.hocLucHienTai,
      tieuChiGiaSu: hienTai.tieuChiGiaSu,
      nganSachMoiBuoi: hienTai.nganSachMoiBuoi,
      ngayMuonBatDau: hienTai.ngayMuonBatDau
        ? dateSangNgay(hienTai.ngayMuonBatDau)
        : null,
      nhanVienPhuTrachId: hienTai.nhanVienPhuTrachId,
    };

    const soSanhMoi: Record<string, unknown> = {
      ...(nc?.monHocId !== undefined && { monHocId: nc.monHocId }),
      ...(nc?.capHoc !== undefined && { capHoc: nc.capHoc }),
      ...(nc?.khoiLop !== undefined && { khoiLop: nc.khoiLop.trim() }),
      ...(nc?.mucTieu !== undefined && { mucTieu: nc.mucTieu.trim() }),
      ...(nc?.hinhThuc !== undefined && { hinhThuc: nc.hinhThuc }),
      ...(nc?.diaChi !== undefined && { diaChi: diaChiMoi }),
      ...(nc?.soBuoiMoiTuan !== undefined && {
        soBuoiMoiTuan: nc.soBuoiMoiTuan,
      }),
      ...(nc?.thoiLuongPhut !== undefined && {
        thoiLuongPhut: nc.thoiLuongPhut,
      }),
      ...(nc?.khungGioMongMuon !== undefined && {
        khungGioMongMuon: chuanHoaKhungGio(nc.khungGioMongMuon),
      }),
      ...(nc?.hocLucHienTai !== undefined && {
        hocLucHienTai:
          nc.hocLucHienTai === null ? null : nc.hocLucHienTai.trim(),
      }),
      ...(nc?.tieuChiGiaSu !== undefined && {
        tieuChiGiaSu: nc.tieuChiGiaSu === null ? null : nc.tieuChiGiaSu.trim(),
      }),
      ...(nc?.nganSachMoiBuoi !== undefined && {
        nganSachMoiBuoi: nc.nganSachMoiBuoi,
      }),
      ...(nc?.ngayMuonBatDau !== undefined && {
        ngayMuonBatDau: nc.ngayMuonBatDau,
      }),
      ...(dto.nhanVienPhuTrachId !== undefined && {
        nhanVienPhuTrachId: dto.nhanVienPhuTrachId,
      }),
    };

    const thayDoi = timTruongThayDoi(soSanhCu, soSanhMoi, TRUONG_SUA_YEU_CAU);
    if (thayDoi.length === 0) {
      return toRequestDetailDto(hienTai);
    }

    const duLieuDb: Prisma.YeuCauUncheckedUpdateManyInput = {
      ...(nc?.monHocId !== undefined && { monHocId: nc.monHocId }),
      ...(nc?.capHoc !== undefined && { capHoc: nc.capHoc }),
      ...(nc?.khoiLop !== undefined && { khoiLop: nc.khoiLop.trim() }),
      ...(nc?.mucTieu !== undefined && { mucTieu: nc.mucTieu.trim() }),
      ...(nc?.hinhThuc !== undefined && { hinhThuc: nc.hinhThuc }),
      ...(nc?.diaChi !== undefined && { diaChi: diaChiMoi }),
      ...(nc?.soBuoiMoiTuan !== undefined && {
        soBuoiMoiTuan: nc.soBuoiMoiTuan,
      }),
      ...(nc?.thoiLuongPhut !== undefined && {
        thoiLuongPhut: nc.thoiLuongPhut,
      }),
      ...(nc?.khungGioMongMuon !== undefined && {
        khungGioMongMuon: chuanHoaKhungGio(nc.khungGioMongMuon),
      }),
      ...(nc?.hocLucHienTai !== undefined && {
        hocLucHienTai:
          nc.hocLucHienTai === null ? null : nc.hocLucHienTai.trim(),
      }),
      ...(nc?.tieuChiGiaSu !== undefined && {
        tieuChiGiaSu: nc.tieuChiGiaSu === null ? null : nc.tieuChiGiaSu.trim(),
      }),
      ...(nc?.nganSachMoiBuoi !== undefined && {
        nganSachMoiBuoi: nc.nganSachMoiBuoi,
      }),
      ...(nc?.ngayMuonBatDau !== undefined && {
        ngayMuonBatDau:
          nc.ngayMuonBatDau === null ? null : ngaySangDate(nc.ngayMuonBatDau),
      }),
      ...(dto.nhanVienPhuTrachId !== undefined && {
        nhanVienPhuTrachId: dto.nhanVienPhuTrachId,
      }),
    };

    const capNhat = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.yeuCau.updateMany({
        where: {
          id,
          trangThai: { in: [...TRANG_THAI_DUOC_SUA_NHU_CAU] },
          // Khóa các cặp phụ thuộc chéo đã validate ở trên (hình thức – địa chỉ,
          // môn – cấp học theo TT 29/2024) để 2 PATCH song song không làm lệch cặp.
          ...(nc !== undefined && {
            hinhThuc: hienTai.hinhThuc,
            diaChi: hienTai.diaChi,
            monHocId: hienTai.monHocId,
            capHoc: hienTai.capHoc,
          }),
          ...((doiNguoiPhuTrach || nc !== undefined) && {
            nhanVienPhuTrachId: hienTai.nhanVienPhuTrachId,
          }),
        },
        data: duLieuDb,
      });
      if (count === 0) {
        throw new ConflictException(
          'Dữ liệu hoặc trạng thái yêu cầu vừa thay đổi, vui lòng tải lại và thử lại',
        );
      }
      await tx.nhatKyThayDoi.createMany({
        data: thayDoi.map((muc) =>
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongYeuCau.CAP_NHAT_NHU_CAU,
            loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
            maBanGhi: hienTai.ma,
            truong: muc.truong,
            giaTriCu: muc.giaTriCu,
            giaTriMoi: muc.giaTriMoi,
            ...(muc.truong === 'nhanVienPhuTrachId' && {
              lyDo: lyDo ?? null,
            }),
          }),
        ),
      });
      return tx.yeuCau.findUniqueOrThrow({
        where: { id },
        include: YEU_CAU_CHI_TIET_INCLUDE,
      });
    });

    return toRequestDetailDto(capNhat);
  }

  // ---------- Chuyển trạng thái kèm lịch sử ----------

  async updateStatus(
    id: number,
    dto: UpdateRequestStatusDto,
    user: AuthUser,
  ): Promise<RequestDetailDto> {
    const hienTai = await this.prisma.yeuCau.findUnique({
      where: { id },
      select: { id: true, ma: true, trangThai: true, nhanVienPhuTrachId: true },
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy yêu cầu tìm gia sư');
    }

    const trangThaiHienTai = hienTai.trangThai as TrangThaiYeuCau;
    kiemTraChuyenTrangThai(user.vaiTro, trangThaiHienTai, dto.trangThai);

    const tuGanNhanVienId =
      user.vaiTro === VaiTro.DIEU_PHOI && hienTai.nhanVienPhuTrachId === null
        ? await this.layNhanVienDieuPhoiCuaTaiKhoan(user.id)
        : null;

    const laHuy = dto.trangThai === TrangThaiCapNhatYeuCau.HUY;
    const lyDoHuy = laHuy ? (dto.lyDoHuy?.trim() ?? null) : null;

    const capNhat = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.yeuCau.updateMany({
        where: {
          id,
          trangThai: trangThaiHienTai,
          ...(tuGanNhanVienId !== null && { nhanVienPhuTrachId: null }),
        },
        data: {
          trangThai: dto.trangThai,
          ...(laHuy && { lyDoHuy }),
          ...(tuGanNhanVienId !== null && {
            nhanVienPhuTrachId: tuGanNhanVienId,
          }),
        },
      });
      if (count === 0) {
        throw new ConflictException(
          'Yêu cầu vừa được cập nhật trạng thái bởi thao tác khác',
        );
      }
      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: laHuy
            ? HanhDongYeuCau.HUY_YEU_CAU
            : HanhDongYeuCau.CHUYEN_TRANG_THAI,
          loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
          maBanGhi: hienTai.ma,
          truong: 'trangThai',
          giaTriCu: trangThaiHienTai,
          giaTriMoi: dto.trangThai,
          lyDo: lyDoHuy,
        }),
      });
      if (tuGanNhanVienId !== null) {
        await tx.nhatKyThayDoi.create({
          data: taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongYeuCau.CAP_NHAT_NHU_CAU,
            loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
            maBanGhi: hienTai.ma,
            truong: 'nhanVienPhuTrachId',
            giaTriCu: null,
            giaTriMoi: tuGanNhanVienId,
            lyDo: null,
          }),
        });
      }
      if (laHuy && trangThaiHienTai === TrangThaiYeuCau.DANG_HOC_THU) {
        const cacLopHocThu = await tx.lopHoc.findMany({
          where: { yeuCauId: id, trangThai: 'HOC_THU' },
          select: { id: true, ma: true },
        });
        if (cacLopHocThu.length > 0) {
          const homNay = homNayTaiVietNam();
          const homNayDate = ngaySangDate(homNay);
          for (const lop of cacLopHocThu) {
            await tx.lopHoc.update({
              where: { id: lop.id },
              data: {
                trangThai: 'HUY',
                lyDoTamDungHoacHuy: lyDoHuy,
              },
            });
            await tx.buoiHoc.updateMany({
              where: {
                lopHocId: lop.id,
                trangThai: { in: ['CHUA_DIEN_RA', 'CHO_XAC_NHAN'] },
              },
              data: { trangThai: 'HUY' },
            });
            const ghiDanhDangHoc = await tx.ghiDanh.findMany({
              where: { lopHocId: lop.id, trangThai: 'DANG_HOC' },
              select: { id: true, hieuLucTuNgay: true },
            });
            for (const gd of ghiDanhDangHoc) {
              const coTheDongNgay = homNay > dateSangNgay(gd.hieuLucTuNgay);
              await tx.ghiDanh.update({
                where: { id: gd.id },
                data: {
                  trangThai: 'DA_ROI',
                  ...(coTheDongNgay ? { hieuLucDenNgay: homNayDate } : {}),
                },
              });
            }
            const phanCongDangMo = await tx.phanCong.findMany({
              where: { lopHocId: lop.id, hieuLucDenNgay: null },
              select: { id: true, hieuLucTuNgay: true },
            });
            for (const pc of phanCongDangMo) {
              const coTheDongNgay = homNay > dateSangNgay(pc.hieuLucTuNgay);
              await tx.phanCong.update({
                where: { id: pc.id },
                data: {
                  lyDoKetThuc: lyDoHuy,
                  ...(coTheDongNgay ? { hieuLucDenNgay: homNayDate } : {}),
                },
              });
            }
            await tx.nhatKyThayDoi.create({
              data: taoBanGhiNhatKy({
                taiKhoanId: user.id,
                hanhDong: 'HUY_LOP_HOC',
                loaiDoiTuong: 'LopHoc',
                maBanGhi: lop.ma,
                truong: 'trangThai',
                giaTriCu: 'HOC_THU',
                giaTriMoi: 'HUY',
                lyDo: lyDoHuy,
              }),
            });
          }
        }
      }
      return tx.yeuCau.findUniqueOrThrow({
        where: { id },
        include: YEU_CAU_CHI_TIET_INCLUDE,
      });
    });

    return toRequestDetailDto(capNhat);
  }

  // ---------- Helpers nội bộ ----------

  private async kiemTraNhuCau(
    nhuCau: {
      monHocId: number;
      capHoc: CapHoc;
      hinhThuc: HinhThucHoc;
      diaChi: string | null | undefined;
      khungGioMongMuon: readonly KhungGio[];
    },
    capHocHocViens: readonly string[],
    loiMonKhongTonTaiLa400: boolean,
  ): Promise<void> {
    kiemTraDiaChiHoc(nhuCau.hinhThuc, nhuCau.diaChi);
    kiemTraKhungGio(nhuCau.khungGioMongMuon);

    const monHoc = await this.prisma.monHoc.findUnique({
      where: { id: nhuCau.monHocId },
      select: { dangSuDung: true, nhom: true, capHocApDung: true },
    });
    if (!monHoc) {
      throw loiMonKhongTonTaiLa400
        ? new BadRequestException('Môn học không tồn tại')
        : new NotFoundException('Không tìm thấy môn học');
    }
    kiemTraMonHocVaTT29(monHoc, nhuCau.capHoc, capHocHocViens);
  }

  private async kiemTraTrungSoDienThoai(soDienThoai: string): Promise<void> {
    const [trungTk, trungPh] = await Promise.all([
      this.prisma.taiKhoan.findFirst({
        where: { tenDangNhap: soDienThoai },
        select: { id: true },
      }),
      this.prisma.phuHuynh.findFirst({
        where: { soDienThoai },
        select: { id: true },
      }),
    ]);
    if (trungTk || trungPh) {
      throw new ConflictException(
        'Số điện thoại đã có tài khoản hoặc hồ sơ phụ huynh; vui lòng đăng nhập hoặc liên hệ trung tâm',
      );
    }
  }

  private async chonNhanVienDieuPhoiMacDinh(): Promise<number> {
    const nv = await this.prisma.nhanVien.findFirst({
      where: {
        trangThai: TrangThaiTaiKhoan.HOAT_DONG,
        taiKhoan: {
          trangThai: TrangThaiTaiKhoan.HOAT_DONG,
          vaiTro: { ma: VaiTro.DIEU_PHOI },
        },
      },
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    if (!nv) {
      throw new ConflictException(
        'Hiện chưa có nhân viên điều phối hoạt động để tiếp nhận yêu cầu',
      );
    }
    return nv.id;
  }

  private async laNhanVienDieuPhoiDangHoatDong(id: number): Promise<boolean> {
    const nv = await this.prisma.nhanVien.findUnique({
      where: { id },
      select: {
        trangThai: true,
        taiKhoan: {
          select: {
            trangThai: true,
            vaiTro: { select: { ma: true } },
          },
        },
      },
    });
    return Boolean(
      nv &&
        nv.trangThai === TrangThaiTaiKhoan.HOAT_DONG &&
        nv.taiKhoan?.trangThai === TrangThaiTaiKhoan.HOAT_DONG &&
        nv.taiKhoan.vaiTro.ma === VaiTro.DIEU_PHOI,
    );
  }

  private async kiemTraNhanVienDieuPhoi(nhanVienId: number): Promise<number> {
    const nv = await this.prisma.nhanVien.findUnique({
      where: { id: nhanVienId },
      select: {
        id: true,
        trangThai: true,
        taiKhoan: {
          select: { trangThai: true, vaiTro: { select: { ma: true } } },
        },
      },
    });
    if (!nv) {
      throw new NotFoundException('Không tìm thấy nhân viên phụ trách');
    }
    if (
      nv.trangThai !== TrangThaiTaiKhoan.HOAT_DONG ||
      nv.taiKhoan?.trangThai !== TrangThaiTaiKhoan.HOAT_DONG ||
      nv.taiKhoan.vaiTro.ma !== VaiTro.DIEU_PHOI
    ) {
      throw new BadRequestException(
        'Nhân viên phụ trách phải là nhân viên điều phối đang hoạt động',
      );
    }
    return nv.id;
  }

  private async layNhanVienDieuPhoiCuaTaiKhoan(
    taiKhoanId: number,
  ): Promise<number> {
    const nv = await this.prisma.nhanVien.findFirst({
      where: {
        taiKhoanId,
        trangThai: TrangThaiTaiKhoan.HOAT_DONG,
        taiKhoan: {
          trangThai: TrangThaiTaiKhoan.HOAT_DONG,
          vaiTro: { ma: VaiTro.DIEU_PHOI },
        },
      },
      select: { id: true },
    });
    if (!nv) {
      throw new ForbiddenException(
        'Tài khoản không có hồ sơ nhân viên điều phối đang hoạt động',
      );
    }
    return nv.id;
  }
}
