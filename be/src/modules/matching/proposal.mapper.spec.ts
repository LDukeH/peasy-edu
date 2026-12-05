import { Prisma } from '@prisma/client';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  type DeXuatKemGiaSu,
  type LoiMoi,
  toRequestProposalsDto,
  toTutorInvitationDto,
} from './proposal.mapper.js';

const deXuat = (doi: Partial<DeXuatKemGiaSu> = {}): DeXuatKemGiaSu => ({
  id: 41,
  ma: 'YC00012-D1-1',
  yeuCauId: 12,
  giaSuId: 16,
  dot: 1,
  thuTu: 1,
  diemPhuHop: new Prisma.Decimal('86.5'),
  thoiDiemGui: new Date('2026-12-01T02:30:00.000Z'),
  hanPhanHoi: new Date('2026-12-02T02:30:00.000Z'),
  phanHoiPhuHuynh: 'CHUA_PHAN_HOI',
  phanHoiGiaSu: 'CHUA_PHAN_HOI',
  lyDoPhuHuynh: null,
  lyDoGiaSu: null,
  giaSu: {
    id: 16,
    ma: 'GS00016',
    hoTen: 'Vũ Ngọc Hân',
    gioiTinh: 'NU',
    anhChanDung: 'ung-tuyen/a/chan-dung.jpg',
    trinhDo: 'Sinh viên',
    truongDaoTao: 'ĐH Sư phạm TP.HCM',
    chuyenNganh: 'Sư phạm Toán',
    kinhNghiem: null,
    gioiThieu: null,
    soDienThoai: '0903826154',
    email: 'han.vu@example.com',
  },
  ...doi,
});

const loiMoi = (
  doi: Partial<LoiMoi> = {},
  doiYeuCau: Partial<LoiMoi['yeuCau']> = {},
): LoiMoi => ({
  id: 41,
  ma: 'YC00012-D1-1',
  dot: 1,
  hanPhanHoi: new Date('2026-12-02T03:00:00.000Z'),
  phanHoiGiaSu: 'CHUA_PHAN_HOI',
  lyDoGiaSu: null,
  giaSu: { khuVucNhanDay: ['Phú Nhuận', 'Bình Thạnh'] },
  ...doi,
  yeuCau: {
    ma: 'YC00012',
    monHocId: 1,
    capHoc: 'THCS',
    khoiLop: '8',
    mucTieu: 'Lấy lại gốc hình học',
    hinhThuc: 'TAI_NHA',
    diaChi: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    khungGioMongMuon: [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' }],
    ngayMuonBatDau: new Date('2026-12-07T00:00:00.000Z'),
    hocLucHienTai: null,
    tieuChiGiaSu: 'Ưu tiên gia sư nữ',
    monHoc: { ten: 'Toán' },
    _count: { hocVien: 1 },
    nguoiThanhToan: {
      phuHuynh: { hoTen: 'Đặng Kim Chi', soDienThoai: '0906218834' },
      hocVien: null,
    },
    ...doiYeuCau,
  },
});

describe('toRequestProposalsDto', () => {
  const yeuCau = { id: 12, ma: 'YC00012', trangThai: 'DA_DE_XUAT' };
  const anh = new Map([['ung-tuyen/a/chan-dung.jpg', 'https://signed/anh']]);

  it('nhóm theo đợt mới nhất trước, hồ sơ trong đợt theo thuTu', () => {
    const dto = toRequestProposalsDto(
      yeuCau,
      [
        deXuat({ id: 1, dot: 1, thuTu: 1 }),
        deXuat({ id: 3, dot: 2, thuTu: 2 }),
        deXuat({ id: 2, dot: 2, thuTu: 1 }),
      ],
      anh,
    );

    expect(dto).toMatchObject({
      yeuCauId: 12,
      maYeuCau: 'YC00012',
      trangThaiYeuCau: 'DA_DE_XUAT',
    });
    expect(
      dto.dotDeXuat.map((d) => [d.dot, d.deXuat.map((dx) => dx.id)]),
    ).toEqual([
      [2, [2, 3]],
      [1, [1]],
    ]);
    expect(dto.dotDeXuat[0].thoiDiemGui).toEqual(
      new Date('2026-12-01T02:30:00.000Z'),
    );
  });

  it('chưa gửi đợt nào → dotDeXuat rỗng', () => {
    expect(toRequestProposalsDto(yeuCau, [], anh).dotDeXuat).toEqual([]);
  });

  it('diemPhuHop là number, ảnh là signed URL; tệp không có → null', () => {
    const [dot] = toRequestProposalsDto(yeuCau, [deXuat()], anh).dotDeXuat;
    expect(dot.deXuat[0].diemPhuHop).toBe(86.5);
    expect(dot.deXuat[0].giaSu.anhChanDungUrl).toBe('https://signed/anh');

    const [khongAnh] = toRequestProposalsDto(
      yeuCau,
      [deXuat()],
      new Map(),
    ).dotDeXuat;
    expect(khongAnh.deXuat[0].giaSu.anhChanDungUrl).toBeNull();
  });

  it.each(['CHUA_PHAN_HOI', 'TU_CHOI', 'QUA_HAN'] as const)(
    'gia sư %s: không lộ SĐT, email hay đường dẫn ảnh gốc ở bất kỳ trường nào',
    (phanHoiGiaSu) => {
      const dto = toRequestProposalsDto(
        yeuCau,
        [deXuat({ phanHoiPhuHuynh: 'CHON', phanHoiGiaSu })],
        anh,
      );
      expect(dto.dotDeXuat[0].deXuat[0].lienHeGiaSu).toBeNull();
      const json = JSON.stringify(dto);
      expect(json).not.toContain('0903826154');
      expect(json).not.toContain('han.vu@example.com');
      expect(json).not.toContain('ung-tuyen/a/chan-dung.jpg');
    },
  );

  it('gia sư NHAN → mở liên hệ', () => {
    const dto = toRequestProposalsDto(
      yeuCau,
      [deXuat({ phanHoiPhuHuynh: 'CHON', phanHoiGiaSu: 'NHAN' })],
      anh,
    );
    expect(dto.dotDeXuat[0].deXuat[0].lienHeGiaSu).toEqual({
      soDienThoai: '0903826154',
      email: 'han.vu@example.com',
    });
  });

  it('hanPhanHoiGiaSu chỉ có khi PH đã chọn hồ sơ', () => {
    const han = (phanHoiPhuHuynh: DeXuatKemGiaSu['phanHoiPhuHuynh']) =>
      toRequestProposalsDto(yeuCau, [deXuat({ phanHoiPhuHuynh })], anh)
        .dotDeXuat[0].deXuat[0].hanPhanHoiGiaSu;
    expect(han('CHUA_PHAN_HOI')).toBeNull();
    expect(han('TU_CHOI')).toBeNull();
    expect(han('CHON')).toEqual(new Date('2026-12-02T02:30:00.000Z'));
  });

  it('PHU_HUYNH không thấy diemPhuHop nội bộ và lyDoGiaSu; NV vẫn thấy', () => {
    const mau = [
      deXuat({
        phanHoiPhuHuynh: 'CHON',
        phanHoiGiaSu: 'TU_CHOI',
        lyDoGiaSu: 'Nhà xa quá',
      }),
    ];
    const phiaPh = toRequestProposalsDto(yeuCau, mau, anh, VaiTro.PHU_HUYNH);
    expect(phiaPh.dotDeXuat[0].deXuat[0]).toMatchObject({
      diemPhuHop: null,
      phanHoiGiaSu: 'TU_CHOI',
      lyDoGiaSu: null,
    });
    expect(JSON.stringify(phiaPh)).not.toContain('86.5');
    expect(JSON.stringify(phiaPh)).not.toContain('Nhà xa quá');

    const phiaNv = toRequestProposalsDto(yeuCau, mau, anh, VaiTro.DIEU_PHOI);
    expect(phiaNv.dotDeXuat[0].deXuat[0]).toMatchObject({
      diemPhuHop: 86.5,
      lyDoGiaSu: 'Nhà xa quá',
    });
  });
});

describe('toTutorInvitationDto', () => {
  it('trả nhu cầu học đủ trường của contract', () => {
    expect(toTutorInvitationDto(loiMoi())).toEqual({
      id: 41,
      ma: 'YC00012-D1-1',
      dot: 1,
      hanPhanHoi: new Date('2026-12-02T03:00:00.000Z'),
      phanHoiGiaSu: 'CHUA_PHAN_HOI',
      lyDoGiaSu: null,
      yeuCau: {
        ma: 'YC00012',
        monHocId: 1,
        tenMonHoc: 'Toán',
        capHoc: 'THCS',
        khoiLop: '8',
        mucTieu: 'Lấy lại gốc hình học',
        hinhThuc: 'TAI_NHA',
        khuVucHoc: 'Bình Thạnh',
        soBuoiMoiTuan: 2,
        thoiLuongPhut: 90,
        khungGioMongMuon: [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' }],
        ngayMuonBatDau: '2026-12-07',
        hocLucHienTai: null,
        tieuChiGiaSu: 'Ưu tiên gia sư nữ',
        soHocVien: 1,
      },
      lienHePhuHuynh: null,
    });
  });

  it.each(['CHUA_PHAN_HOI', 'TU_CHOI', 'QUA_HAN'] as const)(
    'gia sư %s: không lộ họ tên, SĐT, địa chỉ của PH',
    (phanHoiGiaSu) => {
      const json = JSON.stringify(
        toTutorInvitationDto(loiMoi({ phanHoiGiaSu })),
      );
      expect(json).not.toContain('Đặng Kim Chi');
      expect(json).not.toContain('0906218834');
      expect(json).not.toContain('Nguyễn Văn Đậu');
    },
  );

  it('gia sư NHAN → mở liên hệ người đại diện kèm địa chỉ học', () => {
    expect(
      toTutorInvitationDto(loiMoi({ phanHoiGiaSu: 'NHAN' })).lienHePhuHuynh,
    ).toEqual({
      hoTen: 'Đặng Kim Chi',
      soDienThoai: '0906218834',
      diaChiHoc: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
    });
  });

  it('ONLINE: khuVucHoc và diaChiHoc là null', () => {
    const dto = toTutorInvitationDto(
      loiMoi({ phanHoiGiaSu: 'NHAN' }, { hinhThuc: 'ONLINE', diaChi: null }),
    );
    expect(dto.yeuCau.khuVucHoc).toBeNull();
    expect(dto.lienHePhuHuynh?.diaChiHoc).toBeNull();
  });

  it('học viên tự đại diện: liên hệ là chính học viên; thiếu SĐT trả null, không lộ username', () => {
    const tuDaiDien = (soDienThoai: string | null) =>
      toTutorInvitationDto(
        loiMoi(
          { phanHoiGiaSu: 'NHAN' },
          {
            nguoiThanhToan: {
              phuHuynh: null,
              hocVien: {
                hoTen: 'Lê Minh',
                soDienThoai,
              },
            },
          },
        ),
      ).lienHePhuHuynh;
    expect(tuDaiDien('0912345678')).toMatchObject({
      hoTen: 'Lê Minh',
      soDienThoai: '0912345678',
    });
    expect(tuDaiDien(null)?.soDienThoai).toBeNull();
  });
});
