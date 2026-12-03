import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  KetQuaPhanHoiGiaSu,
  KetQuaPhanHoiPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ProposalsService } from './proposals.service.js';

// ---------- DB giả trong bộ nhớ (đủ cho các truy vấn của service) ----------

type Dong = Record<string, unknown>;
type DieuKien = Record<string, unknown>;

const soSanh = (a: unknown) => (a instanceof Date ? a.getTime() : a);

function khopGiaTri(giaTri: unknown, dk: unknown): boolean {
  if (dk === undefined) return true;
  if (dk === null || typeof dk !== 'object' || dk instanceof Date) {
    return soSanh(giaTri) === soSanh(dk);
  }
  return Object.entries(dk as DieuKien).every(([toanTu, mucTieu]) => {
    const a = soSanh(giaTri) as number;
    const b = soSanh(mucTieu) as number;
    switch (toanTu) {
      case 'in':
        return (mucTieu as unknown[]).includes(giaTri);
      case 'not':
        return a !== b;
      case 'lt':
        return a < b;
      case 'gt':
        return a > b;
      case 'gte':
        return a >= b;
      case 'equals':
        return JSON.stringify(giaTri) === JSON.stringify(mucTieu);
      default:
        return khopGiaTri((giaTri as Dong | null)?.[toanTu], mucTieu);
    }
  });
}

const khop = (dong: Dong, where: DieuKien = {}): boolean =>
  Object.entries(where).every(([truong, dk]) =>
    truong === 'OR'
      ? (dk as DieuKien[]).some((nhanh) => khop(dong, nhanh))
      : khopGiaTri(dong[truong], dk),
  );

type OrderBy = Record<string, 'asc' | 'desc'>[];
interface ThamSoTruyVan {
  where?: DieuKien;
  orderBy?: OrderBy;
  skip?: number;
  take?: number;
  data?: unknown;
}

function taoBang(dong: Dong[], noi: (dong: Dong) => Dong = (d) => d) {
  const tim = ({ where, orderBy = [], skip = 0, take }: ThamSoTruyVan = {}) => {
    // Bản sao như dữ liệu đọc từ DB thật, không phải tham chiếu tới dòng.
    const kq = dong.map((d) => ({ ...noi(d) })).filter((d) => khop(d, where));
    kq.sort((a, b) => {
      for (const [truong, chieu] of orderBy.flatMap((o) => Object.entries(o))) {
        const lech =
          (soSanh(a[truong]) as number) - (soSanh(b[truong]) as number);
        if (lech !== 0) return chieu === 'asc' ? lech : -lech;
      }
      return 0;
    });
    return kq.slice(skip, take === undefined ? undefined : skip + take);
  };
  return {
    findMany: async (ts: ThamSoTruyVan) => tim(ts),
    findFirst: async (ts: ThamSoTruyVan) => tim(ts)[0] ?? null,
    findUnique: async (ts: ThamSoTruyVan) => tim(ts)[0] ?? null,
    findUniqueOrThrow: async (ts: ThamSoTruyVan) => {
      const [d] = tim(ts);
      if (!d) throw new Error('không có bản ghi');
      return d;
    },
    count: async (ts: ThamSoTruyVan) => tim(ts).length,
    updateMany: async ({ where, data }: ThamSoTruyVan) => {
      const trung = dong.filter((d) => khop(noi(d), where));
      trung.forEach((d) => Object.assign(d, data));
      return { count: trung.length };
    },
    createMany: async ({ data }: ThamSoTruyVan) => {
      for (const d of data as Dong[]) {
        dong.push({
          id: 100 + dong.length,
          ...MAC_DINH_DE_XUAT,
          ...d,
          diemPhuHop: new Prisma.Decimal(d.diemPhuHop as number),
        });
      }
    },
  };
}

const MAC_DINH_DE_XUAT = {
  phanHoiPhuHuynh: 'CHUA_PHAN_HOI',
  phanHoiGiaSu: 'CHUA_PHAN_HOI',
  lyDoPhuHuynh: null,
  lyDoGiaSu: null,
};

// ---------- Dữ liệu mẫu ----------

const BAY_GIO = new Date('2026-12-02T03:00:00.000Z');
const GIO_MS = 3_600_000;
const sauGio = (soGio: number) => new Date(BAY_GIO.getTime() + soGio * GIO_MS);

const dieuPhoi = { id: 2, vaiTro: VaiTro.DIEU_PHOI };
const phuHuynh = { id: 8, vaiTro: VaiTro.PHU_HUYNH };
/** Tài khoản của gia sư id n là 1000 + n. */
const taiKhoanGiaSu = (id: number) => ({
  id: 1000 + id,
  vaiTro: VaiTro.GIA_SU,
});

const taoYeuCau = (doi: Dong = {}): Dong => ({
  id: 12,
  ma: 'YC00012',
  trangThai: 'DANG_TIM_GS',
  nguoiThanhToanId: 1,
  monHocId: 1,
  capHoc: 'THCS',
  khoiLop: '8',
  mucTieu: 'Lấy lại gốc',
  hinhThuc: 'TAI_NHA',
  diaChi: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
  soBuoiMoiTuan: 1,
  thoiLuongPhut: 90,
  khungGioMongMuon: [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' }],
  nganSachMoiBuoi: 250000,
  ngayMuonBatDau: null,
  hocLucHienTai: null,
  tieuChiGiaSu: null,
  monHoc: { ten: 'Toán' },
  _count: { hocVien: 1 },
  nguoiThanhToan: {
    phuHuynh: { hoTen: 'Đặng Kim Chi', soDienThoai: '0906218834' },
    hocVien: null,
  },
  lopHoc: [],
  ...doi,
});

const taoGiaSu = (id: number, doi: Dong = {}): Dong => ({
  id,
  ma: `GS${String(id).padStart(5, '0')}`,
  hoTen: `Gia sư ${id}`,
  gioiTinh: 'NU',
  anhChanDung: `ung-tuyen/${id}/chan-dung.jpg`,
  trinhDo: 'Sinh viên',
  truongDaoTao: 'ĐH Sư phạm',
  chuyenNganh: 'Toán',
  kinhNghiem: null,
  gioiThieu: null,
  soDienThoai: `09030000${String(id).padStart(2, '0')}`,
  email: `gs${id}@example.com`,
  hinhThucDay: 'CA_HAI',
  khuVucNhanDay: ['Bình Thạnh'],
  trangThai: 'DANG_HOAT_DONG',
  taiKhoanId: 1000 + id,
  taiKhoan: { trangThai: 'HOAT_DONG' },
  taiKhoanNganHangMaHoa: 'da-ma-hoa',
  soLopToiDa: null,
  monDay: [{ monHocId: 1, capLop: ['THCS'] }],
  lichRanh: [
    {
      thu: 2,
      gioBatDau: new Date('1970-01-01T18:00:00.000Z'),
      gioKetThuc: new Date('1970-01-01T21:00:00.000Z'),
    },
  ],
  ...doi,
});

const taoDeXuat = (id: number, giaSuId: number, doi: Dong = {}): Dong => ({
  id,
  ma: `YC00012-D1-${giaSuId}`,
  yeuCauId: 12,
  giaSuId,
  dot: 1,
  thuTu: giaSuId,
  diemPhuHop: new Prisma.Decimal(80),
  thoiDiemGui: sauGio(-48),
  hanPhanHoi: sauGio(-24),
  ...MAC_DINH_DE_XUAT,
  ...doi,
});

const CHO_GIA_SU = { phanHoiPhuHuynh: 'CHON', hanPhanHoi: sauGio(10) };

describe('ProposalsService', () => {
  const bang = {
    yeuCau: [] as Dong[],
    giaSu: [] as Dong[],
    deXuat: [] as Dong[],
    nhatKy: [] as Dong[],
    phanCong: [] as Dong[],
  };
  const db = {
    yeuCau: taoBang(bang.yeuCau),
    giaSu: taoBang(bang.giaSu),
    deXuatGiaSu: taoBang(bang.deXuat, (d) => ({
      ...d,
      giaSu: bang.giaSu.find((gs) => gs.id === d.giaSuId),
      yeuCau: bang.yeuCau.find((yc) => yc.id === d.yeuCauId),
    })),
    phanCong: taoBang(bang.phanCong),
    buoiHoc: taoBang([]),
    nhatKyThayDoi: {
      createMany: async ({ data }: { data: Dong[] }) => {
        bang.nhatKy.push(...data);
      },
    },
  };
  const prisma = {
    ...db,
    /** Lỗi giữa chừng thì trả mọi bảng về như trước giao dịch. */
    $transaction: async (chay: (tx: typeof db) => Promise<unknown>) => {
      const truoc = Object.entries(bang).map(
        ([ten, dong]) =>
          [ten as keyof typeof bang, dong.map((d) => ({ ...d }))] as const,
      );
      try {
        return await chay(db);
      } catch (error) {
        for (const [ten, dong] of truoc) {
          bang[ten].splice(0, bang[ten].length, ...dong);
        }
        throw error;
      }
    },
  };
  const matching = { docThamSo: vi.fn(), xetGiaSu: vi.fn() };
  const storage = { createSignedUrl: vi.fn() };
  const service = new ProposalsService(
    prisma as never,
    matching as never,
    storage as never,
  );

  const yeuCau = () => bang.yeuCau[0];
  const deXuat = (id: number) => bang.deXuat.find((dx) => dx.id === id)!;
  const hanhDong = () => bang.nhatKy.map((nk) => nk.hanhDong);
  const dat = (trangThai: string, cacDeXuat: Dong[]) => {
    yeuCau().trangThai = trangThai;
    bang.deXuat.push(...cacDeXuat);
  };
  const ph = (
    id: number,
    phanHoi: KetQuaPhanHoiPhuHuynh,
    lyDo?: string,
    user = phuHuynh,
  ) => service.respondAsParent(id, { phanHoi, lyDo }, user);
  const gs = (id: number, phanHoi: KetQuaPhanHoiGiaSu, giaSuId: number) =>
    service.respondAsTutor(
      id,
      {
        phanHoi,
        ...(phanHoi === KetQuaPhanHoiGiaSu.TU_CHOI && { lyDo: ' Bận thi ' }),
      },
      taiKhoanGiaSu(giaSuId),
    );
  const CHON = KetQuaPhanHoiPhuHuynh.CHON;
  const PH_TU_CHOI = KetQuaPhanHoiPhuHuynh.TU_CHOI;
  const NHAN = KetQuaPhanHoiGiaSu.NHAN;
  const GS_TU_CHOI = KetQuaPhanHoiGiaSu.TU_CHOI;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: BAY_GIO });
    vi.resetAllMocks();
    for (const dong of Object.values(bang)) dong.length = 0;
    bang.yeuCau.push(taoYeuCau());
    bang.giaSu.push(...[1, 2, 3, 16].map((id) => taoGiaSu(id)));
    matching.docThamSo.mockResolvedValue({
      soLopToiDa: 5,
      demPhut: 30,
      soHoSoToiDa: 3,
      hanPhanHoiGio: 24,
      phiDichVuPhanTram: 20,
    });
    matching.xetGiaSu.mockImplementation(async (_yc: unknown, ids: number[]) =>
      ids.map((id, i) => ({
        giaSu: { id, ma: `GS${String(id).padStart(5, '0')}` },
        lyDoLoai: [],
        diemPhuHop: 90 - i,
      })),
    );
    storage.createSignedUrl.mockImplementation(
      async ({ path }: { path: string }) => ({ url: `https://signed/${path}` }),
    );
  });
  afterEach(() => vi.useRealTimers());

  // ---------- GET /requests/:id/proposals ----------

  describe('findByRequest', () => {
    it('không có yêu cầu → 404', async () => {
      await expect(service.findByRequest(99, dieuPhoi)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('chưa gửi đợt nào', async () => {
      await expect(service.findByRequest(12, phuHuynh)).resolves.toEqual({
        yeuCauId: 12,
        maYeuCau: 'YC00012',
        trangThaiYeuCau: 'DANG_TIM_GS',
        dotDeXuat: [],
      });
    });

    it('ảnh là signed URL; tệp không có trên Storage → null, không lỗi', async () => {
      dat('DA_DE_XUAT', [taoDeXuat(1, 1), taoDeXuat(2, 2)]);
      storage.createSignedUrl.mockImplementation(
        async ({ path }: { path: string }) => {
          if (path.includes('/1/')) throw new NotFoundException();
          return { url: `https://signed/${path}` };
        },
      );

      const kq = await service.findByRequest(12, phuHuynh);

      expect(
        kq.dotDeXuat[0].deXuat.map((dx) => dx.giaSu.anhChanDungUrl),
      ).toEqual([null, 'https://signed/ung-tuyen/2/chan-dung.jpg']);
    });

    it('Storage hỏng thì vẫn trả đề xuất, ảnh null', async () => {
      dat('DA_DE_XUAT', [taoDeXuat(1, 1)]);
      storage.createSignedUrl.mockRejectedValue(new Error('mất kết nối'));

      const kq = await service.findByRequest(12, phuHuynh);

      expect(kq.dotDeXuat[0].deXuat[0].giaSu.anhChanDungUrl).toBeNull();
    });

    it('đọc sau hạn: ghi QUA_HAN, còn hồ sơ khác thì YC giữ DA_DE_XUAT', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(-1) }),
        taoDeXuat(2, 2),
      ]);

      const kq = await service.findByRequest(12, phuHuynh);

      expect(deXuat(1).phanHoiGiaSu).toBe('QUA_HAN');
      expect(kq.trangThaiYeuCau).toBe('DA_DE_XUAT');
      expect(bang.nhatKy).toEqual([
        expect.objectContaining({
          taiKhoanId: null,
          hanhDong: 'GIA_SU_QUA_HAN',
          loaiDoiTuong: 'DeXuatGiaSu',
          maBanGhi: 'YC00012-D1-1',
          giaTriCu: 'CHUA_PHAN_HOI',
          giaTriMoi: 'QUA_HAN',
        }),
      ]);
    });

    it('lời mời cuối cùng quá hạn → YC về DANG_TIM_GS, ghi nhật ký; đọc lại không ghi thêm', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(-1) }),
        taoDeXuat(2, 2, { phanHoiPhuHuynh: 'TU_CHOI' }),
      ]);

      const kq = await service.findByRequest(12, phuHuynh);
      await service.findByRequest(12, phuHuynh);

      expect(kq.trangThaiYeuCau).toBe('DANG_TIM_GS');
      expect(hanhDong()).toEqual(['GIA_SU_QUA_HAN', 'CHUYEN_TRANG_THAI']);
    });

    it('hồ sơ PH chưa chọn không bao giờ bị QUA_HAN dù hạn tạm đã qua', async () => {
      dat('DA_DE_XUAT', [taoDeXuat(1, 1, { hanPhanHoi: sauGio(-100) })]);
      await service.findByRequest(12, phuHuynh);
      expect(deXuat(1).phanHoiGiaSu).toBe('CHUA_PHAN_HOI');
      expect(bang.nhatKy).toEqual([]);
    });

    it('PHU_HUYNH bị ẩn diemPhuHop và lyDoGiaSu; DIEU_PHOI vẫn thấy đủ', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, {
          ...CHO_GIA_SU,
          phanHoiGiaSu: 'TU_CHOI',
          lyDoGiaSu: 'Xa nhà',
        }),
      ]);

      const phiaPh = await service.findByRequest(12, phuHuynh);
      expect(phiaPh.dotDeXuat[0].deXuat[0]).toMatchObject({
        diemPhuHop: null,
        lyDoGiaSu: null,
      });

      const phiaNv = await service.findByRequest(12, dieuPhoi);
      expect(phiaNv.dotDeXuat[0].deXuat[0]).toMatchObject({
        diemPhuHop: 80,
        lyDoGiaSu: 'Xa nhà',
      });
    });
  });

  // ---------- POST /proposals ----------

  describe('create', () => {
    const gui = (giaSuIds: number[] = [16, 3]) =>
      service.create({ yeuCauId: 12, giaSuIds }, dieuPhoi);

    it('tạo đợt 1 theo thứ tự, YC sang DA_DE_XUAT, ghi nhật ký', async () => {
      const kq = await gui();

      expect(
        bang.deXuat.map((dx) => [
          dx.ma,
          dx.giaSuId,
          dx.dot,
          dx.thuTu,
          Number(dx.diemPhuHop),
        ]),
      ).toEqual([
        ['YC00012-D1-1', 16, 1, 1, 90],
        ['YC00012-D1-2', 3, 1, 2, 89],
      ]);
      expect(bang.deXuat[0]).toMatchObject({
        thoiDiemGui: BAY_GIO,
        hanPhanHoi: sauGio(24),
      });
      expect(kq.trangThaiYeuCau).toBe('DA_DE_XUAT');
      expect(kq.dotDeXuat[0].deXuat[0].hanPhanHoiGiaSu).toBeNull();
      expect(hanhDong()).toEqual([
        'GUI_DE_XUAT',
        'GUI_DE_XUAT',
        'CHUYEN_TRANG_THAI',
      ]);
      expect(bang.nhatKy.every((nk) => nk.taiKhoanId === dieuPhoi.id)).toBe(
        true,
      );
    });

    it('đợt mới = đợt lớn nhất + 1, đợt cũ giữ nguyên', async () => {
      dat('DANG_TIM_GS', [
        taoDeXuat(1, 1, { phanHoiPhuHuynh: 'TU_CHOI' }),
        taoDeXuat(2, 2, { dot: 2, phanHoiPhuHuynh: 'TU_CHOI' }),
      ]);

      const kq = await gui([16]);

      expect(kq.dotDeXuat.map((d) => d.dot)).toEqual([3, 2, 1]);
      expect(deXuat(1).phanHoiPhuHuynh).toBe('TU_CHOI');
    });

    it('không có yêu cầu → 404', async () => {
      bang.yeuCau.length = 0;
      await expect(gui()).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each(['MOI', 'DA_TU_VAN', 'DA_DE_XUAT', 'DANG_HOC_THU', 'HUY'])(
      'YC ở %s → 409, không tạo gì',
      async (trangThai) => {
        yeuCau().trangThai = trangThai;
        await expect(gui()).rejects.toBeInstanceOf(ConflictException);
        expect(bang.deXuat).toEqual([]);
      },
    );

    it('vượt tham số de_xuat_so_ho_so_toi_da → 400; tăng tham số trên 3 thì gửi được', async () => {
      matching.docThamSo.mockResolvedValueOnce({ soHoSoToiDa: 1 });
      await expect(gui([16, 3])).rejects.toBeInstanceOf(BadRequestException);

      matching.docThamSo.mockResolvedValueOnce({
        soLopToiDa: 5,
        demPhut: 30,
        soHoSoToiDa: 4,
        hanPhanHoiGio: 24,
        phiDichVuPhanTram: 20,
      });
      const kq = await gui([1, 2, 3, 16]);
      expect(kq.dotDeXuat[0].deXuat).toHaveLength(4);
    });

    it('gia sư không còn đủ tiêu chí → 409 nêu mã và lý do', async () => {
      matching.xetGiaSu.mockResolvedValue([
        {
          giaSu: { id: 16, ma: 'GS00016' },
          lyDoLoai: ['đã đủ số lớp tối đa', 'tài khoản không hoạt động'],
          diemPhuHop: 0,
        },
        { giaSu: { id: 3, ma: 'GS00003' }, lyDoLoai: [], diemPhuHop: 80 },
      ]);

      await expect(gui()).rejects.toThrow(
        'Gia sư không còn đủ tiêu chí: GS00016 (đã đủ số lớp tối đa; tài khoản không hoạt động)',
      );
      expect(yeuCau().trangThai).toBe('DANG_TIM_GS');
    });

    it('YC còn DA_DE_XUAT nhưng lời mời cuối đã quá hạn → ghi quá hạn rồi cho gửi đợt 2', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(-1) }),
      ]);

      const kq = await gui([16]);

      expect(kq.dotDeXuat.map((d) => d.dot)).toEqual([2, 1]);
      expect(deXuat(1).phanHoiGiaSu).toBe('QUA_HAN');
    });

    it('YC vừa bị người khác gửi đợt/đổi nhu cầu giữa lúc kiểm và lúc ghi → 409', async () => {
      matching.xetGiaSu.mockImplementation(async () => {
        yeuCau().soBuoiMoiTuan = 3;
        return [
          { giaSu: { id: 16, ma: 'GS00016' }, lyDoLoai: [], diemPhuHop: 80 },
        ];
      });

      await expect(gui([16])).rejects.toThrow(/vừa thay đổi/);
      expect(bang.deXuat).toEqual([]);
    });
  });

  // ---------- POST /proposals/:id/parent-response ----------

  describe('respondAsParent', () => {
    beforeEach(() => dat('DA_DE_XUAT', [taoDeXuat(1, 1), taoDeXuat(2, 2)]));

    it('CHON: lời mời gia sư có hạn 24 giờ tính từ lúc chọn', async () => {
      const kq = await ph(1, CHON);

      expect(deXuat(1)).toMatchObject({
        phanHoiPhuHuynh: 'CHON',
        phanHoiGiaSu: 'CHUA_PHAN_HOI',
        hanPhanHoi: sauGio(24),
      });
      expect(kq.dotDeXuat[0].deXuat[0].hanPhanHoiGiaSu).toEqual(sauGio(24));
      expect(kq.trangThaiYeuCau).toBe('DA_DE_XUAT');
      expect(bang.nhatKy).toEqual([
        expect.objectContaining({
          taiKhoanId: phuHuynh.id,
          hanhDong: 'PHU_HUYNH_CHON',
          maBanGhi: 'YC00012-D1-1',
        }),
      ]);
    });

    it('DIEU_PHOI ghi nhận hộ: nhật ký ghi người thao tác', async () => {
      await ph(1, CHON, undefined, dieuPhoi);
      expect(bang.nhatKy[0].taiKhoanId).toBe(dieuPhoi.id);
    });

    it('đang chờ gia sư thì không chọn thêm hồ sơ khác', async () => {
      await ph(1, CHON);
      await expect(ph(2, CHON)).rejects.toThrow(/hồ sơ khác/);
      expect(deXuat(2).phanHoiPhuHuynh).toBe('CHUA_PHAN_HOI');
    });

    it('gia sư quá hạn thì chọn được hồ sơ còn lại', async () => {
      await ph(1, CHON);
      vi.setSystemTime(sauGio(25));

      await ph(2, CHON);

      expect(deXuat(1).phanHoiGiaSu).toBe('QUA_HAN');
      expect(deXuat(2)).toMatchObject({
        phanHoiPhuHuynh: 'CHON',
        hanPhanHoi: sauGio(49),
      });
    });

    it('lời mời hết hạn đúng giữa ghiQuaHan và lúc khóa YC vẫn đóng kịp và cho CHON tiếp', async () => {
      await ph(1, CHON);
      // Lúc ghiQuaHan chạy vẫn còn 1 giây trước hạn; tới lúc đọc tham số mới vừa qua hạn.
      vi.setSystemTime(new Date(sauGio(24).getTime() - 1000));
      matching.docThamSo.mockImplementationOnce(async () => {
        vi.setSystemTime(new Date(sauGio(24).getTime() + 1000));
        return {
          soLopToiDa: 5,
          demPhut: 30,
          soHoSoToiDa: 3,
          hanPhanHoiGio: 24,
          phiDichVuPhanTram: 20,
        };
      });

      await ph(2, CHON);

      expect(deXuat(1).phanHoiGiaSu).toBe('QUA_HAN');
      expect(deXuat(2).phanHoiPhuHuynh).toBe('CHON');
      expect(hanhDong()).toEqual([
        'PHU_HUYNH_CHON',
        'GIA_SU_QUA_HAN',
        'PHU_HUYNH_CHON',
      ]);
    });

    it('TU_CHOI một hồ sơ: lưu lý do đã cắt khoảng trắng, YC chưa đổi', async () => {
      await ph(1, PH_TU_CHOI, '  Muốn gia sư nữ ');
      expect(deXuat(1)).toMatchObject({
        phanHoiPhuHuynh: 'TU_CHOI',
        lyDoPhuHuynh: 'Muốn gia sư nữ',
      });
      expect(bang.nhatKy[0]).toMatchObject({
        hanhDong: 'PHU_HUYNH_TU_CHOI',
        lyDo: 'Muốn gia sư nữ',
      });
      expect(yeuCau().trangThai).toBe('DA_DE_XUAT');
    });

    it('TU_CHOI hết đợt → YC về DANG_TIM_GS', async () => {
      await ph(1, PH_TU_CHOI, 'Không hợp');
      const kq = await ph(2, PH_TU_CHOI, 'Không hợp');

      expect(kq.trangThaiYeuCau).toBe('DANG_TIM_GS');
      expect(bang.nhatKy.at(-1)).toMatchObject({
        hanhDong: 'CHUYEN_TRANG_THAI',
        loaiDoiTuong: 'YeuCau',
        maBanGhi: 'YC00012',
        giaTriCu: 'DA_DE_XUAT',
        giaTriMoi: 'DANG_TIM_GS',
        taiKhoanId: phuHuynh.id,
      });
    });

    it('TU_CHOI hồ sơ cuối khi đang chờ gia sư khác: YC giữ DA_DE_XUAT', async () => {
      await ph(1, CHON);
      await ph(2, PH_TU_CHOI, 'Không hợp');
      expect(yeuCau().trangThai).toBe('DA_DE_XUAT');
    });

    it('trả lời lại hồ sơ đã trả lời → 409', async () => {
      await ph(1, PH_TU_CHOI, 'Không hợp');
      await expect(ph(1, CHON)).rejects.toThrow(/đã trả lời/);
    });

    it('hồ sơ đợt cũ → 409', async () => {
      bang.deXuat.push(taoDeXuat(3, 3, { dot: 2 }));
      await expect(ph(1, CHON)).rejects.toThrow(/đợt cũ/);
    });

    it.each(['DANG_TIM_GS', 'DANG_HOC_THU', 'HUY'])(
      'YC ở %s → 409',
      async (trangThai) => {
        yeuCau().trangThai = trangThai;
        await expect(ph(1, CHON)).rejects.toBeInstanceOf(ConflictException);
      },
    );

    it('đề xuất không tồn tại → 404', async () => {
      await expect(ph(999, CHON, undefined, dieuPhoi)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  // ---------- GET /proposals/invitations ----------

  describe('lời mời của gia sư', () => {
    it('chỉ hồ sơ PH đã CHON của chính mình', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, CHO_GIA_SU),
        taoDeXuat(2, 2, CHO_GIA_SU),
        taoDeXuat(3, 1, { dot: 2 }),
      ]);

      const kq = await service.findMyInvitations({}, taiKhoanGiaSu(1));

      expect(kq.items.map((lm) => lm.id)).toEqual([1]);
      expect(kq).toMatchObject({ total: 1, page: 1, pageSize: 20 });
      expect(kq.items[0].lienHePhuHuynh).toBeNull();
    });

    it('đang chờ trước (hạn gần nhất trước), rồi tới mới nhất; phân trang xuyên nhóm', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, {
          ...CHO_GIA_SU,
          phanHoiGiaSu: 'TU_CHOI',
          hanPhanHoi: sauGio(-90),
        }),
        taoDeXuat(2, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(20) }),
        taoDeXuat(3, 1, {
          ...CHO_GIA_SU,
          phanHoiGiaSu: 'TU_CHOI',
          hanPhanHoi: sauGio(-10),
        }),
        taoDeXuat(4, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(5) }),
      ]);
      const trang = async (page: number, pageSize: number) =>
        (
          await service.findMyInvitations({ page, pageSize }, taiKhoanGiaSu(1))
        ).items.map((lm) => lm.id);

      expect(await trang(1, 20)).toEqual([4, 2, 3, 1]);
      expect(await trang(1, 3)).toEqual([4, 2, 3]);
      expect(await trang(2, 3)).toEqual([1]);
      expect(await trang(3, 3)).toEqual([]);
    });

    it('lọc theo phanHoiGiaSu; lời mời quá hạn được ghi trước khi lọc', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, CHO_GIA_SU),
        taoDeXuat(2, 1, { ...CHO_GIA_SU, dot: 2, hanPhanHoi: sauGio(-1) }),
      ]);
      const loc = async (phanHoiGiaSu: string) =>
        (
          await service.findMyInvitations(
            { phanHoiGiaSu: phanHoiGiaSu as never },
            taiKhoanGiaSu(1),
          )
        ).items.map((lm) => lm.id);

      expect(await loc('CHUA_PHAN_HOI')).toEqual([1]);
      expect(await loc('QUA_HAN')).toEqual([2]);
    });

    it('chi tiết: lời mời của mình; của người khác hoặc PH chưa chọn → 403', async () => {
      dat('DA_DE_XUAT', [taoDeXuat(1, 1, CHO_GIA_SU), taoDeXuat(2, 2)]);

      await expect(
        service.findInvitation(1, taiKhoanGiaSu(1)),
      ).resolves.toMatchObject({ id: 1, phanHoiGiaSu: 'CHUA_PHAN_HOI' });
      for (const [id, giaSuId] of [
        [1, 2],
        [2, 2],
        [999, 1],
      ]) {
        await expect(
          service.findInvitation(id, taiKhoanGiaSu(giaSuId)),
        ).rejects.toBeInstanceOf(ForbiddenException);
      }
    });

    it('chi tiết sau hạn trả QUA_HAN', async () => {
      dat('DA_DE_XUAT', [
        taoDeXuat(1, 1, { ...CHO_GIA_SU, hanPhanHoi: sauGio(-1) }),
      ]);
      await expect(
        service.findInvitation(1, taiKhoanGiaSu(1)),
      ).resolves.toMatchObject({ phanHoiGiaSu: 'QUA_HAN' });
    });
  });

  // ---------- POST /proposals/:id/tutor-response ----------

  describe('respondAsTutor', () => {
    beforeEach(() =>
      dat('DA_DE_XUAT', [taoDeXuat(1, 1, CHO_GIA_SU), taoDeXuat(2, 2)]),
    );

    it('NHAN: YC sang DANG_HOC_THU, mở liên hệ hai chiều, ghi nhật ký', async () => {
      const kq = await gs(1, NHAN, 1);

      expect(kq.phanHoiGiaSu).toBe('NHAN');
      expect(kq.lienHePhuHuynh).toEqual({
        hoTen: 'Đặng Kim Chi',
        soDienThoai: '0906218834',
        diaChiHoc: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
      });
      expect(yeuCau().trangThai).toBe('DANG_HOC_THU');
      expect(hanhDong()).toEqual(['GIA_SU_NHAN', 'CHUYEN_TRANG_THAI']);

      const phiaPh = await service.findByRequest(12, phuHuynh);
      expect(phiaPh.dotDeXuat[0].deXuat.map((dx) => dx.lienHeGiaSu)).toEqual([
        { soDienThoai: '0903000001', email: 'gs1@example.com' },
        null,
      ]);
    });

    it('TU_CHOI: còn hồ sơ khác thì YC giữ DA_DE_XUAT, PH chọn tiếp được', async () => {
      const kq = await gs(1, GS_TU_CHOI, 1);

      expect(kq).toMatchObject({
        phanHoiGiaSu: 'TU_CHOI',
        lyDoGiaSu: 'Bận thi',
        lienHePhuHuynh: null,
      });
      expect(yeuCau().trangThai).toBe('DA_DE_XUAT');
      await ph(2, CHON);
      expect(deXuat(2).phanHoiPhuHuynh).toBe('CHON');
    });

    it('TU_CHOI hồ sơ cuối cùng → YC về DANG_TIM_GS', async () => {
      deXuat(2).phanHoiPhuHuynh = 'TU_CHOI';
      await gs(1, GS_TU_CHOI, 1);
      expect(yeuCau().trangThai).toBe('DANG_TIM_GS');
      expect(hanhDong()).toEqual(['GIA_SU_TU_CHOI', 'CHUYEN_TRANG_THAI']);
    });

    it('trả lời lần hai → 409', async () => {
      await gs(1, GS_TU_CHOI, 1);
      await expect(gs(1, NHAN, 1)).rejects.toThrow(/đã trả lời/);
    });

    it('quá hạn → 409 và QUA_HAN vẫn được ghi', async () => {
      vi.setSystemTime(sauGio(11));
      await expect(gs(1, NHAN, 1)).rejects.toThrow(/quá hạn/);
      expect(deXuat(1).phanHoiGiaSu).toBe('QUA_HAN');
      expect(hanhDong()).toEqual(['GIA_SU_QUA_HAN']);
    });

    it('lời mời của người khác, hoặc PH chưa chọn → 403', async () => {
      await expect(gs(1, NHAN, 2)).rejects.toBeInstanceOf(ForbiddenException);
      await expect(gs(2, NHAN, 2)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it.each(['DANG_TIM_GS', 'DANG_HOC_THU', 'HUY'])(
      'YC không còn DA_DE_XUAT (%s) → 409 cho cả NHAN và TU_CHOI',
      async (trangThai) => {
        yeuCau().trangThai = trangThai;
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/DA_DE_XUAT/);
        await expect(gs(1, GS_TU_CHOI, 1)).rejects.toThrow(/DA_DE_XUAT/);
        expect(deXuat(1).phanHoiGiaSu).toBe('CHUA_PHAN_HOI');
      },
    );

    describe('NHAN bị chặn thì không đổi gì, gia sư vẫn từ chối được', () => {
      afterEach(async () => {
        expect(deXuat(1).phanHoiGiaSu).toBe('CHUA_PHAN_HOI');
        expect(yeuCau().trangThai).toBe('DA_DE_XUAT');
        expect(bang.nhatKy).toEqual([]);
        await gs(1, GS_TU_CHOI, 1);
      });

      it('gia sư không còn DANG_HOAT_DONG', async () => {
        bang.giaSu[0].trangThai = 'TAM_NGUNG';
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/không còn hoạt động/);
      });

      it('chưa khai báo tài khoản nhận thù lao', async () => {
        bang.giaSu[0].taiKhoanNganHangMaHoa = null;
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/tài khoản nhận thù lao/);
      });

      it('đã đủ số lớp tối đa', async () => {
        bang.giaSu[0].soLopToiDa = 1;
        bang.phanCong.push({
          giaSuId: 1,
          loai: 'CHINH',
          lopHocId: 7,
          hieuLucDenNgay: null,
          lopHoc: {
            trangThai: 'TAM_DUNG',
            hinhThuc: 'ONLINE',
            diaDiem: null,
            lichHocCoDinh: [],
          },
        });
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/số lớp tối đa/);
      });

      it('lịch rảnh đã đổi, không còn khung của yêu cầu', async () => {
        bang.giaSu[0].lichRanh = [];
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/khung giờ/);
      });

      it('gia sư đã sửa hồ sơ (bỏ môn, đổi hình thức, đổi khu vực, khóa tài khoản)', async () => {
        bang.giaSu[0].monDay = [];
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/không dạy môn này/);

        bang.giaSu[0].monDay = [{ monHocId: 1, capLop: ['THCS'] }];
        bang.giaSu[0].hinhThucDay = 'ONLINE';
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/hình thức học/);

        bang.giaSu[0].hinhThucDay = 'CA_HAI';
        bang.giaSu[0].khuVucNhanDay = ['Gò Vấp'];
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/ngoài khu vực/);

        bang.giaSu[0].khuVucNhanDay = ['Bình Thạnh'];
        bang.giaSu[0].taiKhoan = { trangThai: 'KHOA' };
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/tài khoản không hoạt động/);
      });

      it('đã nhận yêu cầu khác trùng giờ mà NV chưa tạo lớp', async () => {
        bang.yeuCau.push(
          taoYeuCau({ id: 13, ma: 'YC00013', trangThai: 'DANG_HOC_THU' }),
        );
        bang.deXuat.push(
          taoDeXuat(9, 1, {
            ...CHO_GIA_SU,
            yeuCauId: 13,
            phanHoiGiaSu: 'NHAN',
          }),
        );
        await expect(gs(1, NHAN, 1)).rejects.toThrow(/khung giờ/);
      });
    });
  });
});
