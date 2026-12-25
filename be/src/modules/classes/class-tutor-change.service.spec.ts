import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLES_KEY } from '../../common/auth/auth.decorators.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  chuoiSangTime,
  dauNgayVietNam,
  ngayGioVietNamSangDate,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ClassSchedulesService } from './class-schedules.service.js';
import { ClassTutorChangeService } from './class-tutor-change.service.js';
import { ClassTutorChangeController } from './class-tutor-change.controller.js';
import { ConfirmTutorChangeDto } from './dto/tutor-change.dto.js';

const user = { id: 8, vaiTro: VaiTro.DIEU_PHOI };
const dto = {
  phanCongCuId: 10,
  ngayCuoi: '2026-11-30',
  giaSuMoiId: 2,
  thuLaoMoiBuoi: 150000,
};
const select = {
  phanCongCuId: 10,
  ngayCuoi: dto.ngayCuoi,
  giaSuMoiId: 2,
  phuHuynhId: 3,
};
const confirm = {
  ...dto,
  lyDo: 'Thay đổi lịch cá nhân',
  luaChonId: 19,
  phienBan: 'a'.repeat(64),
};

function setup() {
  const phuHuynh = { id: 3, hoTen: 'Mai' };
  const choice = {
    ...select,
    ngayCuoi: ngaySangDate(dto.ngayCuoi),
    id: 19,
    phuHuynh,
    nguoiGhiNhanId: 8,
    thoiDiem: new Date(),
  };
  const pc = {
    id: 10,
    giaSu: { id: 1 },
    hieuLucDenNgay: null as Date | null,
    luaChonDoiGiaSu: [choice],
  };
  const lich = {
    thu: 3,
    gioBatDau: chuoiSangTime('17:00'),
    gioKetThuc: chuoiSangTime('18:30'),
  };
  const lop = {
    ma: 'LP00815',
    trangThai: 'DANG_HOC',
    monHocId: 1,
    capHoc: 'THCS',
    hinhThuc: 'ONLINE',
    phanCong: [pc],
    lichHocCoDinh: [lich],
    soBuoiMoiTuan: 1,
    thoiLuongPhut: 90,
    ghiDanh: [
      {
        hocVien: { id: 9, hoTen: 'An', phuHuynh },
        gia: [{ hocPhiMoiBuoi: 200000 }],
      },
    ],
  };
  const gs = {
    id: 2,
    hoTen: 'Bảo',
    ma: 'GS002',
    trangThai: 'DANG_HOAT_DONG',
    monDay: [{ capLop: ['THCS'] }],
    hinhThucDay: 'CA_HAI',
    lichRanh: [lich],
  };
  const slot = {
    id: 40,
    ma: 'BH040',
    loai: 'THUONG',
    thoiGianBatDau: ngayGioVietNamSangDate('2026-12-02', '17:00'),
    thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-02', '18:30'),
    giaSuThucDayId: 1,
    phanCongThucDayId: 10,
    phanCongThucDay: { loai: 'CHINH' },
    thuLaoSnapshot: null,
    _count: { diemDanh: 0, xacNhan: 0 },
  };
  const slots = [
    slot,
    { ...slot, id: 41, phanCongThucDay: { loai: 'DAY_THAY' } },
  ];
  const tx = {
    $queryRaw: vi.fn(),
    lopHoc: { findUnique: vi.fn().mockResolvedValue(lop) },
    giaSu: { findMany: vi.fn().mockResolvedValue([gs]) },
    phanCong: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 11 }),
      update: vi.fn(),
    },
    deXuatGiaSu: { findMany: vi.fn().mockResolvedValue([]) },
    buoiHoc: {
      findMany: vi.fn(({ where }) => (where.lopHocId ? slots : [])),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    luaChonDoiGiaSu: { create: vi.fn().mockResolvedValue(choice) },
    nhatKyThayDoi: { create: vi.fn() },
    thamSoNghiepVu: {
      findMany: vi.fn().mockResolvedValue(
        Object.entries({
          gia_su_so_lop_hoat_dong_toi_da: 5,
          lich_dem_di_chuyen_phut: 30,
          de_xuat_so_ho_so_toi_da: 3,
          gia_su_han_phan_hoi_loi_moi_gio: 24,
          phi_dich_vu_vi_du: { phanTram: 20 },
        }).map(([ma, giaTri]) => ({ ma, giaTri })),
      ),
    },
  };
  const prisma = {
    $transaction: (fn: (client: typeof tx) => unknown) => fn(tx),
  } as unknown as PrismaService;
  const schedules = new ClassSchedulesService(prisma);
  const service = new ClassTutorChangeService(prisma, schedules);
  return { service, tx, pc, lop, slot, slots, gs, schedules };
}
describe('Đổi gia sư chính', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it('chỉ cho phép điều phối viên trên cả bốn API', () => {
    const c = ClassTutorChangeController.prototype;
    for (const name of [
      'candidates',
      'selection',
      'preview',
      'confirm',
    ] as const) {
      expect(Reflect.getMetadata(ROLES_KEY, c[name])).toEqual([
        VaiTro.DIEU_PHOI,
      ]);
    }
  });
  it('chặn ngày sai, lý do trống, mức thù lao sai và phiên bản không hợp lệ', async () => {
    const errors = await validate(
      plainToInstance(ConfirmTutorChangeDto, {
        ...confirm,
        ngayCuoi: '2026-02-30',
        thuLaoMoiBuoi: 0,
        lyDo: ' ',
        phienBan: 'abc',
      }),
    );
    expect(errors.map((e) => e.property).sort()).toEqual([
      'lyDo',
      'ngayCuoi',
      'phienBan',
      'thuLaoMoiBuoi',
    ]);
  });
  it('không cho hồi tố, ID vượt INT4, đổi lớp tạm dừng hoặc đổi lần nữa khi đang chờ', async () => {
    const { service, tx, lop, pc } = setup();
    await expect(service.candidates(1, '2026-11-27')).rejects.toMatchObject({
      status: 400,
    });
    for (const call of [
      () => service.selection(9999999999, select, user),
      () => service.confirm(9999999999, confirm, user),
    ]) {
      await expect(call()).rejects.toMatchObject({ status: 400 });
    }
    expect(tx.$queryRaw).not.toHaveBeenCalled();
    lop.trangThai = 'TAM_DUNG';
    await expect(service.preview(1, dto)).rejects.toMatchObject({
      status: 409,
    });
    lop.trangThai = 'DANG_HOC';
    pc.hieuLucDenNgay = ngaySangDate('2026-12-01');
    await expect(service.preview(1, dto)).rejects.toMatchObject({
      status: 409,
    });
  });
  it('phân loại ứng viên cần đổi lịch và chặn xác nhận', async () => {
    const { service, gs } = setup();
    gs.lichRanh = [];
    expect(
      (await service.candidates(1, dto.ngayCuoi)).ungVien[0].khopLich,
    ).toBe(false);
    expect((await service.preview(1, dto)).coTheXacNhan).toBe(false);
  });
  it('kiểm tra phụ huynh, lưu người ghi nhận và không tự chọn thay', async () => {
    const { service, tx, pc } = setup();
    pc.luaChonDoiGiaSu = [];
    expect((await service.preview(1, dto)).coTheXacNhan).toBe(false);
    await expect(
      service.selection(1, { ...select, phuHuynhId: 12 }, user),
    ).rejects.toMatchObject({ status: 400 });
    await service.selection(1, select, user);
    expect(tx.luaChonDoiGiaSu.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...select,
          ngayCuoi: ngaySangDate(dto.ngayCuoi),
          nguoiGhiNhanId: user.id,
        },
      }),
    );
  });
  it('cho phép 0 buổi, chặn thù lao vượt học phí', async () => {
    const { service, slots } = setup();
    slots.length = 0;
    expect((await service.preview(1, dto)).coTheXacNhan).toBe(true);
    expect(
      (await service.preview(1, { ...dto, thuLaoMoiBuoi: 210000 }))
        .coTheXacNhan,
    ).toBe(false);
  });
  it('kiểm tra lại khi lịch vừa phát sinh xung đột', async () => {
    const { service, tx, slot } = setup();
    const preview = await service.preview(1, dto);
    tx.buoiHoc.findMany.mockImplementation(({ where }) =>
      where.lopHocId
        ? [slot]
        : where.giaSuThucDayId === 2
          ? [
              {
                ...slot,
                id: 80,
                lopHocId: 2,
                lopHoc: { ma: 'LP002', hinhThuc: 'ONLINE' },
              },
            ]
          : [],
    );
    const next = await service.preview(1, dto);
    expect(next.buoiHoc[0].xungDot[0].buoiHocId).toBe(80);
    await expect(
      service.confirm(1, { ...confirm, phienBan: preview.phienBan }, user),
    ).rejects.toMatchObject({ status: 409 });
    expect(tx.phanCong.update).not.toHaveBeenCalled();
  });
  it('từ chối phiên bản cũ, lựa chọn cũ và buổi có điểm danh', async () => {
    const { service, tx, slot } = setup();
    const { phienBan } = await service.preview(1, dto);
    for (const data of [
      confirm,
      { ...confirm, phienBan, luaChonId: 20 },
      { ...confirm, phienBan, thuLaoMoiBuoi: 170000 },
    ])
      await expect(service.confirm(1, data, user)).rejects.toMatchObject({
        status: 409,
      });
    slot._count.diemDanh = 1;
    expect((await service.preview(1, dto)).coTheXacNhan).toBe(false);
    expect(tx.phanCong.create).not.toHaveBeenCalled();
  });
  it('chuyển đúng mốc giờ Việt Nam, bỏ qua dạy thay và ghi nhật ký', async () => {
    const { service, tx } = setup();
    const { phienBan } = await service.preview(1, dto);
    const result = await service.confirm(1, { ...confirm, phienBan }, user);
    expect(result).toEqual({
      phanCongCuId: 10,
      phanCongMoiId: 11,
      ngayHieuLuc: '2026-12-01',
      soBuoiDaChuyen: 1,
    });
    const ngay = ngaySangDate(result.ngayHieuLuc);
    expect(tx.phanCong.update.mock.calls[0][0].data.hieuLucDenNgay).toEqual(
      ngay,
    );
    expect(tx.phanCong.create.mock.calls[0][0].data.hieuLucTuNgay).toEqual(
      ngay,
    );
    expect(tx.buoiHoc.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          lopHocId: 1,
          trangThai: 'CHUA_DIEN_RA',
          thoiGianBatDau: { gte: dauNgayVietNam(result.ngayHieuLuc) },
        },
      }),
    );
    expect(tx.buoiHoc.updateMany.mock.calls[0][0]).toMatchObject({
      where: { id: { in: [40] } },
      data: { giaSuThucDayId: 2, phanCongThucDayId: 11 },
    });
    expect(tx.nhatKyThayDoi.create).toHaveBeenCalledOnce();
  });
});
