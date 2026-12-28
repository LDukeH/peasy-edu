import { ConflictException, NotFoundException } from '@nestjs/common';
import { MatchingService } from './matching.service.js';

const gioTime = (g: string) => new Date(`1970-01-01T${g}:00.000Z`);
const ranh = (thu: number, bd: string, kt: string) => ({
  thu,
  gioBatDau: gioTime(bd),
  gioKetThuc: gioTime(kt),
});

const yeuCau = {
  id: 12,
  ma: 'YC00012',
  trangThai: 'DANG_TIM_GS',
  monHocId: 1,
  capHoc: 'THCS',
  hinhThuc: 'TAI_NHA',
  diaChi: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
  soBuoiMoiTuan: 1,
  thoiLuongPhut: 90,
  khungGioMongMuon: [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' }],
  nganSachMoiBuoi: 250000,
  ngayMuonBatDau: null,
};

const giaSu = (id: number, doi: object = {}) => ({
  id,
  ma: `GS${String(id).padStart(5, '0')}`,
  hoTen: `Gia sư ${id}`,
  gioiTinh: 'NU',
  anhChanDung: `ung-tuyen/${id}/chan-dung.jpg`,
  trinhDo: 'Sinh viên',
  truongDaoTao: 'ĐH Sư phạm TP.HCM',
  chuyenNganh: 'Sư phạm Toán',
  hinhThucDay: 'CA_HAI',
  khuVucNhanDay: ['Bình Thạnh'],
  thuLaoMongMuon: 200000,
  kinhNghiem: null,
  soLopToiDa: null,
  trangThai: 'DANG_HOAT_DONG',
  taiKhoan: { trangThai: 'HOAT_DONG' },
  monDay: [{ capLop: ['THCS'] }],
  lichRanh: [ranh(2, '18:00', '21:00')],
  deXuat: [],
  ...doi,
});

describe('MatchingService', () => {
  const prisma = {
    yeuCau: { findUnique: vi.fn() },
    thamSoNghiepVu: { findMany: vi.fn() },
    giaSu: { findMany: vi.fn(), count: vi.fn() },
    phanCong: { findMany: vi.fn() },
    buoiHoc: { findMany: vi.fn() },
    deXuatGiaSu: { findMany: vi.fn() },
    danhGiaGiaSu: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
    },
  };
  const service = new MatchingService(prisma as never);

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.yeuCau.findUnique.mockResolvedValue(yeuCau);
    prisma.thamSoNghiepVu.findMany.mockResolvedValue([
      { ma: 'gia_su_so_lop_hoat_dong_toi_da', giaTri: 5 },
      { ma: 'lich_dem_di_chuyen_phut', giaTri: 30 },
      { ma: 'de_xuat_so_ho_so_toi_da', giaTri: 3 },
      { ma: 'gia_su_han_phan_hoi_loi_moi_gio', giaTri: 24 },
      { ma: 'phi_dich_vu_vi_du', giaTri: { phanTram: 20 } },
    ]);
    prisma.giaSu.findMany.mockResolvedValue([]);
    prisma.giaSu.count.mockResolvedValue(15);
    prisma.phanCong.findMany.mockResolvedValue([]);
    prisma.buoiHoc.findMany.mockResolvedValue([]);
    prisma.deXuatGiaSu.findMany.mockResolvedValue([]);
  });

  describe('matchTutors', () => {
    it('không có yêu cầu → 404', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(null);
      await expect(service.matchTutors(12, {})).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('yêu cầu đã DANG_HOC_THU → 409', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...yeuCau,
        trangThai: 'DANG_HOC_THU',
      });
      await expect(service.matchTutors(12, {})).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('trả đúng trường của contract, không có SĐT, email, CCCD, địa chỉ', async () => {
      prisma.giaSu.findMany.mockResolvedValue([giaSu(16)]);

      const kq = await service.matchTutors(12, {});

      expect(kq).toEqual({
        items: [
          {
            id: 16,
            ma: 'GS00016',
            hoTen: 'Gia sư 16',
            gioiTinh: 'NU',
            anhChanDung: 'ung-tuyen/16/chan-dung.jpg',
            trinhDo: 'Sinh viên',
            truongDaoTao: 'ĐH Sư phạm TP.HCM',
            chuyenNganh: 'Sư phạm Toán',
            hinhThucDay: 'CA_HAI',
            khuVucNhanDay: ['Bình Thạnh'],
            thuLaoMongMuon: 200000,
            vuotNganSach: false,
            kinhNghiem: null,
            soLopDangDay: 0,
            soLopToiDa: 5,
            khungGioKhop: yeuCau.khungGioMongMuon,
            diemPhuHop: 75,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
        soGiaSuDaXet: 15,
        phiDichVuPhanTram: 20,
        tranThuLaoMoiBuoi: 200000,
      });
      const { select } = prisma.giaSu.findMany.mock.calls[0][0];
      for (const truong of [
        'soDienThoai',
        'email',
        'cccdMaHoa',
        'diaChi',
        'taiKhoanNganHangMaHoa',
      ]) {
        expect(select).not.toHaveProperty(truong);
      }
    });

    it('loại gia sư không đủ tiêu chí (khu vực, lịch) sau bước lọc DB', async () => {
      prisma.giaSu.findMany.mockResolvedValue([
        giaSu(1, { khuVucNhanDay: ['Gò Vấp'] }),
        giaSu(2, { lichRanh: [ranh(3, '18:00', '21:00')] }),
        giaSu(3),
      ]);

      const kq = await service.matchTutors(12, {});

      expect(kq.items.map((gs) => gs.id)).toEqual([3]);
      expect(kq.total).toBe(1);
    });

    it('vượt ngân sách chỉ gắn cờ, không loại', async () => {
      prisma.giaSu.findMany.mockResolvedValue([
        giaSu(1, { thuLaoMongMuon: 260000 }),
      ]);
      const kq = await service.matchTutors(12, {});
      expect(kq.items[0].vuotNganSach).toBe(true);
    });

    it('sắp theo điểm giảm dần, rồi số lớp tăng dần, rồi id', async () => {
      prisma.giaSu.findMany.mockResolvedValue([
        giaSu(5),
        giaSu(4),
        giaSu(3, { thuLaoMongMuon: 220000 }),
        // 6: có 1 lớp cùng môn/cấp → kinh nghiệm cao hơn.
        giaSu(6),
      ]);
      prisma.phanCong.findMany.mockImplementation(
        async ({ where }: { where: { loai?: string } }) =>
          where.loai === 'CHINH' ? [{ giaSuId: 6, lopHocId: 1 }] : [],
      );

      const kq = await service.matchTutors(12, {});

      expect(kq.items.map((gs) => gs.id)).toEqual([6, 4, 5, 3]);
    });

    it('phân trang sau khi sắp; total là tổng đủ tiêu chí', async () => {
      prisma.giaSu.findMany.mockResolvedValue([1, 2, 3].map((id) => giaSu(id)));

      const kq = await service.matchTutors(12, { page: 2, pageSize: 2 });

      expect(kq.items.map((gs) => gs.id)).toEqual([3]);
      expect(kq).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    });

    it('lọc sơ bộ ở DB: hoạt động, môn + cấp, hình thức, chưa có đề xuất, q, gioiTinh', async () => {
      await service.matchTutors(12, { q: ' hân ', gioiTinh: 'NU' as never });

      expect(prisma.giaSu.findMany.mock.calls[0][0].where).toEqual({
        trangThai: 'DANG_HOAT_DONG',
        taiKhoan: { trangThai: 'HOAT_DONG' },
        monDay: { some: { monHocId: 1, capLop: { has: 'THCS' } } },
        hinhThucDay: { in: ['TAI_NHA', 'CA_HAI'] },
        deXuat: { none: { yeuCauId: 12 } },
        gioiTinh: 'NU',
        OR: [
          { ma: { contains: 'hân', mode: 'insensitive' } },
          { hoTen: { contains: 'hân', mode: 'insensitive' } },
        ],
      });
      // soGiaSuDaXet không phụ thuộc bộ lọc nhưng chỉ đếm gia sư có tài khoản HOAT_DONG.
      expect(prisma.giaSu.count.mock.calls[0][0]).toEqual({
        where: {
          trangThai: 'DANG_HOAT_DONG',
          taiKhoan: { trangThai: 'HOAT_DONG' },
        },
      });
    });
  });

  describe('AC-12: matchTutors không đọc bảng đánh giá', () => {
    it('gia sư có hai đánh giá 1 điểm vẫn xuất hiện trong kết quả, bảng đánh giá không được đọc', async () => {
      // Gia sư có hồ sơ tốt về mặt matching nhưng có 2 đánh giá 1 điểm ngoài hệ thống matching
      prisma.giaSu.findMany.mockResolvedValue([giaSu(7)]);

      const kq = await service.matchTutors(12, {});

      // Gia sư vẫn có trong kết quả
      expect(kq.items.map((gs) => gs.id)).toContain(7);

      // Bảng đánh giá không được truy vấn
      expect(prisma.danhGiaGiaSu.findMany).not.toHaveBeenCalled();
      expect(prisma.danhGiaGiaSu.findFirst).not.toHaveBeenCalled();
      expect(prisma.danhGiaGiaSu.count).not.toHaveBeenCalled();
    });
  });

  describe('xetGiaSu (kiểm lại lúc gửi đợt)', () => {
    it('giữ thứ tự giaSuIds, kèm điểm và lý do loại', async () => {
      prisma.giaSu.findMany.mockResolvedValue([
        giaSu(3),
        giaSu(16, { deXuat: [{ id: 99 }], taiKhoan: null }),
      ]);

      const kq = await service.xetGiaSu(
        yeuCau as never,
        [16, 3],
        await service.docThamSo(),
      );

      expect(kq.map((gs) => [gs.giaSu.ma, gs.lyDoLoai])).toEqual([
        [
          'GS00016',
          ['tài khoản không hoạt động', 'đã có đề xuất ở yêu cầu này'],
        ],
        ['GS00003', []],
      ]);
      expect(kq[1].diemPhuHop).toBe(75);
    });

    it('gia sư không tồn tại → 404 nêu id', async () => {
      prisma.giaSu.findMany.mockResolvedValue([giaSu(3)]);

      await expect(
        service.xetGiaSu(yeuCau as never, [3, 404], await service.docThamSo()),
      ).rejects.toThrow(
        new NotFoundException('Không tìm thấy gia sư có id: 404'),
      );
    });
  });
});
