import { dangHieuLuc } from '../../common/ngay-gio.js';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { hocVienCuaMinh } from '../../common/auth/ownership.service.js';
import {
  KetQuaHocThu,
  LoaiTaoLop,
  MaLoiTrungLich,
  TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  type HinhThucHoc,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import {
  cacMaTiepTheo,
  maTiepTheo,
  thuLaiKhiTrungMa,
} from '../../common/ma-nghiep-vu.js';
import {
  dateSangNgay,
  homNayTaiVietNam,
  kyThangTaiVietNam,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { laLoiTrungLichDb23P01 } from '../../common/prisma-errors.js';
import { nhanTrangThai } from '../../common/utils/trang-thai-label.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  HanhDongYeuCau,
  LOAI_DOI_TUONG_YEU_CAU,
} from '../requests/quy-tac-yeu-cau.js';
import { ClassSchedulesService } from './class-schedules.service.js';
import {
  CLASS_DETAIL_SELECT,
  CLASS_SUMMARY_SELECT,
  anhXaChiTietLop,
  anhXaTomTatBuoiHoc,
  anhXaTomTatLop,
  taoLoiTrungLich,
} from './class.mapper.js';
import type {
  ClassDetailDto,
  ClassListResponseDto,
  ListClassesQueryDto,
} from './dto/class.dto.js';
import type {
  CreateClassDto,
  CreateClassResponseDto,
} from './dto/create-class.dto.js';
import type { TravelBufferWarningDto } from './dto/schedule-conflict.dto.js';
import type {
  SubmitTrialFeedbackDto,
  TrialParentFeedbackDto,
} from './dto/trial-feedback.dto.js';
import type {
  RecordTrialResultDto,
  TrialResultResponseDto,
} from './dto/trial-result.dto.js';
import {
  TRANG_THAI_LOP_DANG_MO,
  kiemTraThongSoTaoLop,
} from './quy-tac-lop-hoc.js';
import {
  HANH_DONG_PHAN_HOI_HOC_THU,
  HanhDongVongDoiLop,
  LOAI_DOI_TUONG_LOP_HOC,
  TRUONG_NHAT_KY_PHAN_HOI_HOC_THU,
  TRUONG_NHAT_KY_TAM_DUNG,
  docPhanHoiHocThuPhuHuynh,
  docThongTinTamDung,
} from './quy-tac-vong-doi-lop.js';

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly classSchedulesService: ClassSchedulesService,
  ) {}

  async create(
    dto: CreateClassDto,
    user: AuthUser,
  ): Promise<CreateClassResponseDto> {
    const loaiTao = dto.loaiTao ?? LoaiTaoLop.HOC_THU;

    try {
      return await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          // Canonical Lock Ordering: YeuCau → GiaSu → HocVien[] (ORDER BY id ASC)
          await tx.$queryRaw`SELECT id FROM "YeuCau" WHERE id = ${dto.yeuCauId} FOR UPDATE`;

          const yeuCau = await tx.yeuCau.findUnique({
            where: { id: dto.yeuCauId },
            select: {
              id: true,
              ma: true,
              nguoiThanhToanId: true,
              monHocId: true,
              nhanVienPhuTrachId: true,
              capHoc: true,
              khoiLop: true,
              hinhThuc: true,
              diaChi: true,
              soBuoiMoiTuan: true,
              thoiLuongPhut: true,
              mucTieu: true,
              trangThai: true,
              hocVien: {
                orderBy: [{ hocVienId: 'asc' }],
                select: {
                  hocVienId: true,
                  hocVien: { select: { id: true, hoTen: true } },
                },
              },
            },
          });
          if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu gốc');
          }
          if (yeuCau.trangThai !== TrangThaiYeuCau.DANG_HOC_THU) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Yêu cầu phải ở trạng thái "${nhanTrangThai(TrangThaiYeuCau.DANG_HOC_THU)}" trước khi tạo lớp (hiện tại: "${nhanTrangThai(yeuCau.trangThai)}")`,
            );
          }

          const lopDangMo = await tx.lopHoc.findFirst({
            where: {
              yeuCauId: yeuCau.id,
              trangThai: { in: [...TRANG_THAI_LOP_DANG_MO] },
            },
            select: { id: true, ma: true },
          });
          if (lopDangMo) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Yêu cầu ${yeuCau.ma} đã có lớp đang mở (${lopDangMo.ma})`,
            );
          }

          await tx.$queryRaw`SELECT id FROM "GiaSu" WHERE id = ${dto.giaSuId} FOR UPDATE`;
          const giaSu = await tx.giaSu.findUnique({
            where: { id: dto.giaSuId },
            select: { id: true, hoTen: true },
          });
          if (!giaSu) {
            throw new NotFoundException('Không tìm thấy gia sư');
          }

          const deXuatDaNhan = await tx.deXuatGiaSu.findFirst({
            where: {
              yeuCauId: yeuCau.id,
              giaSuId: giaSu.id,
              phanHoiPhuHuynh: 'CHON',
              phanHoiGiaSu: 'NHAN',
            },
            select: { id: true },
          });
          if (!deXuatDaNhan) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Gia sư không khớp với đề xuất đã được phụ huynh chọn và gia sư nhận lời mời',
            );
          }

          const hocVienList = yeuCau.hocVien.map((hv) => hv.hocVien);
          if (hocVienList.length > 0) {
            const hvIds = hocVienList.map((hv) => hv.id);
            await tx.$queryRaw`SELECT id FROM "HocVien" WHERE id IN (${Prisma.join(hvIds)}) ORDER BY id ASC FOR UPDATE`;
          }

          let nhanVienPhuTrachId = yeuCau.nhanVienPhuTrachId;
          if (nhanVienPhuTrachId === null) {
            const nv = await tx.nhanVien.findUnique({
              where: { taiKhoanId: user.id },
              select: { id: true },
            });
            if (!nv) {
              throw new BadRequestException(
                'Tài khoản điều phối hiện tại chưa gắn hồ sơ nhân viên nên không thể phụ trách lớp',
              );
            }
            nhanVienPhuTrachId = nv.id;
            await tx.yeuCau.update({
              where: { id: yeuCau.id },
              data: { nhanVienPhuTrachId },
            });
          }

          const thongSo = kiemTraThongSoTaoLop({
            loaiTao,
            hocPhiMoiBuoi: dto.hocPhiMoiBuoi,
            thuLaoMoiBuoi: dto.thuLaoMoiBuoi,
            soHocVien: hocVienList.length,
            hinhThuc: dto.hinhThuc,
            diaDiem: dto.diaDiem,
            urlHocOnline: dto.urlHocOnline,
            soBuoiMoiTuan: dto.soBuoiMoiTuan,
            thoiLuongPhut: dto.thoiLuongPhut,
            ngayBatDau: dto.ngayBatDau,
            ngayKetThucDuKien: dto.ngayKetThucDuKien,
            buoiHocThu: dto.buoiHocThu,
            yeuCau: {
              hinhThuc: yeuCau.hinhThuc as HinhThucHoc,
              diaChi: yeuCau.diaChi,
              soBuoiMoiTuan: yeuCau.soBuoiMoiTuan,
              thoiLuongPhut: yeuCau.thoiLuongPhut,
            },
          });

          let canhBao: TravelBufferWarningDto[] = [];
          if (loaiTao === LoaiTaoLop.HOC_THU && thongSo.buoiHocThu) {
            canhBao = await this.classSchedulesService.kiemTraTrungLichTrongTx(
              tx,
              {
                slots: [
                  {
                    thoiGianBatDau: thongSo.buoiHocThu.batDau,
                    thoiGianKetThuc: thongSo.buoiHocThu.ketThuc,
                  },
                ],
                giaSu,
                hocVien: hocVienList,
                hinhThucLop: thongSo.hinhThuc,
                diaDiemLop: thongSo.diaDiem,
              },
            );
          }

          const maLopHienCo = (
            await tx.lopHoc.findMany({ select: { ma: true } })
          ).map((l) => l.ma);
          const maLop = maTiepTheo('LP', 5, maLopHienCo);

          const ngayBatDauDate = ngaySangDate(dto.ngayBatDau);
          const trangThaiLop =
            loaiTao === LoaiTaoLop.CHINH_THUC ? 'DANG_HOC' : 'HOC_THU';

          const lopHoc = await tx.lopHoc.create({
            data: {
              ma: maLop,
              yeuCauId: yeuCau.id,
              monHocId: yeuCau.monHocId,
              nhanVienPhuTrachId,
              capHoc: yeuCau.capHoc,
              khoiLop: yeuCau.khoiLop,
              hinhThuc: thongSo.hinhThuc,
              diaDiem: thongSo.diaDiem,
              urlHocOnline: thongSo.urlHocOnline,
              soBuoiMoiTuan: thongSo.soBuoiMoiTuan,
              thoiLuongPhut: thongSo.thoiLuongPhut,
              ngayBatDau: ngayBatDauDate,
              trangThai: trangThaiLop,
              mucTieu: dto.mucTieu?.trim() ?? yeuCau.mucTieu,
              soBuoiDuKien: dto.soBuoiDuKien ?? null,
              ngayKetThucDuKien: dto.ngayKetThucDuKien
                ? ngaySangDate(dto.ngayKetThucDuKien)
                : null,
            },
            select: { id: true, ma: true },
          });

          const maGdHienCo = (
            await tx.ghiDanh.findMany({ select: { ma: true } })
          ).map((g) => g.ma);
          const cacMaGd = cacMaTiepTheo(
            'GD',
            5,
            maGdHienCo,
            hocVienList.length,
          );
          for (let i = 0; i < hocVienList.length; i += 1) {
            const gd = await tx.ghiDanh.create({
              data: {
                ma: cacMaGd[i],
                lopHocId: lopHoc.id,
                hocVienId: hocVienList[i].id,
                nguoiThanhToanId: yeuCau.nguoiThanhToanId,
                hieuLucTuNgay: ngayBatDauDate,
                trangThai: 'DANG_HOC',
              },
              select: { id: true },
            });
            await tx.giaGhiDanh.create({
              data: {
                ghiDanhId: gd.id,
                hieuLucTuNgay: ngayBatDauDate,
                hocPhiMoiBuoi: dto.hocPhiMoiBuoi,
              },
            });
          }

          const maPcHienCo = (
            await tx.phanCong.findMany({ select: { ma: true } })
          ).map((p) => p.ma);
          const maPc = maTiepTheo('PC', 5, maPcHienCo);
          const phanCong = await tx.phanCong.create({
            data: {
              ma: maPc,
              lopHocId: lopHoc.id,
              giaSuId: giaSu.id,
              loai: 'CHINH',
              hieuLucTuNgay: ngayBatDauDate,
              thuLaoMoiBuoi: dto.thuLaoMoiBuoi,
            },
            select: { id: true },
          });

          let buoiHocThuRow = null;
          if (loaiTao === LoaiTaoLop.HOC_THU && thongSo.buoiHocThu) {
            const maBhHienCo = (
              await tx.buoiHoc.findMany({ select: { ma: true } })
            ).map((b) => b.ma);
            const maBh = maTiepTheo('BH', 6, maBhHienCo);
            buoiHocThuRow = await tx.buoiHoc.create({
              data: {
                ma: maBh,
                lopHocId: lopHoc.id,
                giaSuThucDayId: giaSu.id,
                phanCongThucDayId: phanCong.id,
                thoiGianBatDau: thongSo.buoiHocThu.batDau,
                thoiGianKetThuc: thongSo.buoiHocThu.ketThuc,
                loai: 'HOC_THU',
                trangThai: 'CHUA_DIEN_RA',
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
          }

          const nhatKy = [
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: 'TAO_LOP',
              loaiDoiTuong: 'LopHoc',
              maBanGhi: lopHoc.ma,
              truong: 'trangThai',
              giaTriMoi: trangThaiLop,
            }),
          ];

          if (loaiTao === LoaiTaoLop.CHINH_THUC) {
            await tx.yeuCau.update({
              where: { id: yeuCau.id },
              data: { trangThai: TrangThaiYeuCau.THANH_CONG },
            });
            nhatKy.push(
              taoBanGhiNhatKy({
                taiKhoanId: user.id,
                hanhDong: HanhDongYeuCau.CHUYEN_TRANG_THAI,
                loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
                maBanGhi: yeuCau.ma,
                truong: 'trangThai',
                giaTriCu: yeuCau.trangThai,
                giaTriMoi: TrangThaiYeuCau.THANH_CONG,
              }),
            );
          }

          await tx.nhatKyThayDoi.createMany({ data: nhatKy });

          const detail = await tx.lopHoc.findUniqueOrThrow({
            where: { id: lopHoc.id },
            select: CLASS_DETAIL_SELECT(),
          });

          return {
            lopHoc: anhXaChiTietLop(detail, user.vaiTro),
            buoiHocThu: buoiHocThuRow
              ? anhXaTomTatBuoiHoc(buoiHocThuRow)
              : null,
            canhBao,
          };
        }),
      );
    } catch (error) {
      if (laLoiTrungLichDb23P01(error)) {
        throw taoLoiTrungLich(
          MaLoiTrungLich.LICH_TRUNG_DB,
          'Buổi học thử bị trùng lịch gia sư ở tầng cơ sở dữ liệu (EXCLUDE 23P01)',
          [],
        );
      }
      throw error;
    }
  }

  async findAll(
    query: ListClassesQueryDto,
    user: AuthUser,
  ): Promise<ClassListResponseDto> {
    const dieuKien: Prisma.LopHocWhereInput[] = [];

    // Scope theo vai trò luôn ghép bằng AND để không thể bypass bằng query param
    if (user.vaiTro === VaiTro.GIA_SU) {
      dieuKien.push({
        phanCong: {
          some: { ...dangHieuLuc(), giaSu: { taiKhoanId: user.id } },
        },
      });
    } else if (user.vaiTro === VaiTro.PHU_HUYNH) {
      dieuKien.push({
        ghiDanh: { some: { hocVien: hocVienCuaMinh(user.id) } },
      });
    }

    if (query.trangThai) dieuKien.push({ trangThai: query.trangThai });
    if (query.monHocId) dieuKien.push({ monHocId: query.monHocId });
    if (query.yeuCauId) dieuKien.push({ yeuCauId: query.yeuCauId });
    if (query.giaSuId) {
      dieuKien.push({
        phanCong: { some: { ...dangHieuLuc(), giaSuId: query.giaSuId } },
      });
    }
    if (query.hocVienId) {
      dieuKien.push({ ghiDanh: { some: { hocVienId: query.hocVienId } } });
    }
    if (query.search?.trim()) {
      const tuKhoa = query.search.trim();
      dieuKien.push({
        OR: [
          { ma: { contains: tuKhoa, mode: 'insensitive' } },
          { monHoc: { ten: { contains: tuKhoa, mode: 'insensitive' } } },
          {
            phanCong: {
              some: {
                ...dangHieuLuc(),
                giaSu: { hoTen: { contains: tuKhoa, mode: 'insensitive' } },
              },
            },
          },
          {
            ghiDanh: {
              some: {
                hocVien: { hoTen: { contains: tuKhoa, mode: 'insensitive' } },
              },
            },
          },
        ],
      });
    }

    const where: Prisma.LopHocWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const [total, rows] = await Promise.all([
      this.prisma.lopHoc.count({ where }),
      this.prisma.lopHoc.findMany({
        where,
        orderBy: [{ id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: CLASS_SUMMARY_SELECT(),
      }),
    ]);

    return {
      items: rows.map((r) => anhXaTomTatLop(r, user.vaiTro)),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: number, user: AuthUser): Promise<ClassDetailDto> {
    const row = await this.prisma.lopHoc.findUnique({
      where: { id },
      select: CLASS_DETAIL_SELECT(),
    });
    if (!row) {
      throw new NotFoundException('Không tìm thấy lớp học');
    }
    const chiTiet = anhXaChiTietLop(row, user.vaiTro);
    if (row.trangThai === TrangThaiLopHoc.TAM_DUNG) {
      const nhatKy = await this.prisma.nhatKyThayDoi.findFirst({
        where: {
          loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
          maBanGhi: row.ma,
          hanhDong: HanhDongVongDoiLop.TAM_DUNG,
          truong: TRUONG_NHAT_KY_TAM_DUNG,
        },
        orderBy: [{ thoiDiem: 'desc' }, { id: 'desc' }],
        select: { giaTriMoi: true, lyDo: true },
      });
      chiTiet.tamDung = nhatKy
        ? docThongTinTamDung(nhatKy.giaTriMoi, nhatKy.lyDo, homNayTaiVietNam())
        : null;
    }
    if (
      user.vaiTro !== VaiTro.GIA_SU &&
      (row.trangThai === TrangThaiLopHoc.HOC_THU || row.buoiHoc.length > 0)
    ) {
      const nhatKyPhanHoi = await this.prisma.nhatKyThayDoi.findFirst({
        where: {
          loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
          maBanGhi: row.ma,
          hanhDong: HANH_DONG_PHAN_HOI_HOC_THU,
          truong: TRUONG_NHAT_KY_PHAN_HOI_HOC_THU,
        },
        orderBy: [{ thoiDiem: 'desc' }, { id: 'desc' }],
        select: { giaTriMoi: true, lyDo: true, thoiDiem: true },
      });
      chiTiet.phanHoiHocThuPhuHuynh = nhatKyPhanHoi
        ? docPhanHoiHocThuPhuHuynh(
            nhatKyPhanHoi.giaTriMoi,
            nhatKyPhanHoi.lyDo,
            nhatKyPhanHoi.thoiDiem,
          )
        : null;
    }
    return chiTiet;
  }

  async submitTrialFeedback(
    id: number,
    dto: SubmitTrialFeedbackDto,
    user: AuthUser,
  ): Promise<TrialParentFeedbackDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;

      const lopHoc = await tx.lopHoc.findUnique({
        where: { id },
        select: { id: true, ma: true, trangThai: true },
      });
      if (!lopHoc) {
        throw new NotFoundException('Không tìm thấy lớp học');
      }
      if (lopHoc.trangThai !== 'HOC_THU') {
        throw new ConflictException(
          `Chỉ gửi phản hồi học thử khi lớp ở trạng thái "${nhanTrangThai('HOC_THU')}" (hiện tại: "${nhanTrangThai(lopHoc.trangThai)}")`,
        );
      }

      const buoiHocThu = await tx.buoiHoc.findFirst({
        where: { lopHocId: id, loai: 'HOC_THU' },
        orderBy: [{ id: 'desc' }],
        select: { id: true, trangThai: true, ketQuaHocThu: true },
      });
      if (!buoiHocThu) {
        throw new NotFoundException('Không tìm thấy buổi học thử của lớp');
      }
      if (buoiHocThu.ketQuaHocThu !== null) {
        throw new ConflictException(
          'Buổi học thử đã được điều phối ghi nhận kết quả trước đó',
        );
      }
      if (buoiHocThu.trangThai !== 'DA_DIEN_RA') {
        throw new ConflictException(
          `Chỉ có thể gửi phản hồi khi buổi học thử ở trạng thái "${nhanTrangThai('DA_DIEN_RA')}" (hiện tại: "${nhanTrangThai(buoiHocThu.trangThai)}")`,
        );
      }

      const laDat = dto.ketQua === KetQuaHocThu.DAT;
      const lyDo = !laDat && dto.lyDo ? dto.lyDo.trim() : null;
      const ghiChuRaw = laDat && dto.ghiChu ? dto.ghiChu.trim() : '';
      const ghiChu = ghiChuRaw.length > 0 ? ghiChuRaw : null;

      const created = await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HANH_DONG_PHAN_HOI_HOC_THU,
          loaiDoiTuong: LOAI_DOI_TUONG_LOP_HOC,
          maBanGhi: lopHoc.ma,
          truong: TRUONG_NHAT_KY_PHAN_HOI_HOC_THU,
          giaTriMoi: { ketQua: dto.ketQua, ghiChu },
          lyDo,
        }),
        select: { thoiDiem: true },
      });

      return {
        ketQua: dto.ketQua,
        lyDo,
        ghiChu,
        thoiDiem: created.thoiDiem.toISOString(),
      };
    });
  }

  async recordTrialResult(
    id: number,
    dto: RecordTrialResultDto,
    user: AuthUser,
  ): Promise<TrialResultResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const lopBanDau = await tx.lopHoc.findUnique({
        where: { id },
        select: { id: true, yeuCauId: true },
      });
      if (!lopBanDau) {
        throw new NotFoundException('Không tìm thấy lớp học');
      }

      // Canonical Lock Ordering: YeuCau → LopHoc
      await tx.$queryRaw`SELECT id FROM "YeuCau" WHERE id = ${lopBanDau.yeuCauId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${id} FOR UPDATE`;

      const lopHoc = await tx.lopHoc.findUnique({
        where: { id },
        select: {
          id: true,
          ma: true,
          trangThai: true,
          yeuCauId: true,
          yeuCau: { select: { id: true, ma: true, trangThai: true } },
        },
      });
      if (!lopHoc) {
        throw new NotFoundException('Không tìm thấy lớp học');
      }
      if (lopHoc.trangThai !== 'HOC_THU') {
        throw new ConflictException(
          `Chỉ ghi nhận kết quả học thử khi lớp ở trạng thái "${nhanTrangThai('HOC_THU')}" (hiện tại: "${nhanTrangThai(lopHoc.trangThai)}")`,
        );
      }

      const buoiHocThu = await tx.buoiHoc.findFirst({
        where: { lopHocId: id, loai: 'HOC_THU' },
        orderBy: [{ id: 'desc' }],
        select: {
          id: true,
          trangThai: true,
          ketQuaHocThu: true,
          thoiGianBatDau: true,
          thuLaoSnapshot: true,
          kyThuLao: true,
        },
      });
      if (!buoiHocThu) {
        throw new NotFoundException('Không tìm thấy buổi học thử của lớp');
      }
      if (buoiHocThu.ketQuaHocThu !== null) {
        throw new ConflictException(
          'Buổi học thử đã được ghi nhận kết quả trước đó',
        );
      }
      if (buoiHocThu.trangThai !== 'DA_DIEN_RA') {
        throw new ConflictException(
          `Chỉ có thể ghi nhận kết quả khi buổi học thử ở trạng thái "${nhanTrangThai('DA_DIEN_RA')}" (hiện tại: "${nhanTrangThai(buoiHocThu.trangThai)}")`,
        );
      }

      const phanCong = await tx.phanCong.findFirst({
        where: { lopHocId: id, loai: 'CHINH', hieuLucDenNgay: null },
        orderBy: [{ hieuLucTuNgay: 'desc' }, { id: 'desc' }],
        select: { id: true, thuLaoMoiBuoi: true, hieuLucTuNgay: true },
      });

      const laDat = dto.ketQua === KetQuaHocThu.DAT;
      const tyLeHocPhiApDung = laDat ? 100 : 0;
      const tyLeThuLaoApDung = laDat ? 100 : 50;
      // Lưu đơn giá gốc (không nhân hệ số 50%), đồng nhất với billing-calculation.service.ts
      // nơi thanhTien dùng Math.floor((donGia * heSo) / 100).
      const thuLaoDonGia = phanCong !== null ? phanCong.thuLaoMoiBuoi : null;

      await tx.buoiHoc.update({
        where: { id: buoiHocThu.id },
        data: {
          ketQuaHocThu: dto.ketQua,
          ...(buoiHocThu.thuLaoSnapshot === null && thuLaoDonGia !== null
            ? { thuLaoSnapshot: thuLaoDonGia }
            : {}),
          ...(buoiHocThu.kyThuLao === null
            ? { kyThuLao: kyThangTaiVietNam(buoiHocThu.thoiGianBatDau) }
            : {}),
        },
      });

      const trangThaiLopMoi = laDat
        ? TrangThaiLopHoc.DANG_HOC
        : TrangThaiLopHoc.HUY;
      const trangThaiYcMoi = laDat
        ? TrangThaiYeuCau.THANH_CONG
        : TrangThaiYeuCau.DANG_TIM_GS;
      const lyDo = dto.lyDo?.trim() ?? null;

      await tx.lopHoc.update({
        where: { id },
        data: {
          trangThai: trangThaiLopMoi,
          ...(laDat && dto.ngayBatDauChinhThuc
            ? { ngayBatDau: ngaySangDate(dto.ngayBatDauChinhThuc) }
            : {}),
          ...(!laDat ? { lyDoTamDungHoacHuy: lyDo } : {}),
        },
      });

      if (!laDat) {
        await tx.buoiHoc.updateMany({
          where: { lopHocId: id, trangThai: 'CHUA_DIEN_RA' },
          data: { trangThai: 'HUY' },
        });

        const homNay = homNayTaiVietNam();
        const homNayDate = ngaySangDate(homNay);

        const ghiDanhDangHoc = await tx.ghiDanh.findMany({
          where: { lopHocId: id, trangThai: 'DANG_HOC' },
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

        if (phanCong) {
          const coTheDongNgay = homNay > dateSangNgay(phanCong.hieuLucTuNgay);
          await tx.phanCong.update({
            where: { id: phanCong.id },
            data: {
              lyDoKetThuc: lyDo,
              ...(coTheDongNgay ? { hieuLucDenNgay: homNayDate } : {}),
            },
          });
        }
      }

      await tx.yeuCau.update({
        where: { id: lopHoc.yeuCauId },
        data: { trangThai: trangThaiYcMoi },
      });

      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: 'KET_QUA_HOC_THU',
            loaiDoiTuong: 'LopHoc',
            maBanGhi: lopHoc.ma,
            truong: 'trangThai',
            giaTriCu: lopHoc.trangThai,
            giaTriMoi: trangThaiLopMoi,
            lyDo,
          }),
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongYeuCau.CHUYEN_TRANG_THAI,
            loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
            maBanGhi: lopHoc.yeuCau.ma,
            truong: 'trangThai',
            giaTriCu: lopHoc.yeuCau.trangThai,
            giaTriMoi: trangThaiYcMoi,
            lyDo,
          }),
        ],
      });

      return {
        lopHocId: lopHoc.id,
        maLopHoc: lopHoc.ma,
        trangThaiLopHoc: trangThaiLopMoi,
        yeuCauId: lopHoc.yeuCau.id,
        maYeuCau: lopHoc.yeuCau.ma,
        trangThaiYeuCau: trangThaiYcMoi,
        buoiHocThuId: buoiHocThu.id,
        ketQuaHocThu: dto.ketQua,
        tyLeHocPhiApDung,
        tyLeThuLaoApDung,
      };
    });
  }
}
