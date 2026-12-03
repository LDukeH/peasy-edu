import { ConflictException } from '@nestjs/common';
import {
  KetQuaPhanHoiPhuHuynh,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import { TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';
import {
  type HoSoDeXuat,
  congGio,
  daHetHoSo,
  kiemTraGiaSuTraLoi,
  kiemTraPhuHuynhTraLoi,
  kiemTraXemGoiY,
  laLoiMoiQuaHan,
  maDeXuat,
} from './quy-tac-de-xuat.js';

const PH = PhanHoiDeXuatPhuHuynh;
const GS = PhanHoiDeXuatGiaSu;
const bayGio = new Date('2026-12-02T03:00:00.000Z');

const hoSo = (doi: Partial<HoSoDeXuat> = {}): HoSoDeXuat => ({
  id: 41,
  dot: 1,
  phanHoiPhuHuynh: PH.CHUA_PHAN_HOI,
  phanHoiGiaSu: GS.CHUA_PHAN_HOI,
  hanPhanHoi: new Date('2026-12-03T03:00:00.000Z'),
  ...doi,
});

describe('maDeXuat', () => {
  it('<mã YC>-D<đợt>-<thứ tự>', () => {
    expect(maDeXuat('YC00012', 2, 3)).toBe('YC00012-D2-3');
  });
});

describe('congGio', () => {
  it('cộng số giờ theo mốc thời gian', () => {
    expect(congGio(bayGio, 24)).toEqual(new Date('2026-12-03T03:00:00.000Z'));
  });
});

describe('kiemTraXemGoiY', () => {
  it.each([
    TrangThaiYeuCau.MOI,
    TrangThaiYeuCau.DA_TU_VAN,
    TrangThaiYeuCau.DANG_TIM_GS,
    TrangThaiYeuCau.DA_DE_XUAT,
  ])('%s xem được', (trangThai) => {
    expect(() => kiemTraXemGoiY(trangThai)).not.toThrow();
  });

  it.each([
    TrangThaiYeuCau.DANG_HOC_THU,
    TrangThaiYeuCau.THANH_CONG,
    TrangThaiYeuCau.HUY,
  ])('%s → 409', (trangThai) => {
    expect(() => kiemTraXemGoiY(trangThai)).toThrow(ConflictException);
  });
});

describe('laLoiMoiQuaHan', () => {
  const moi = { phanHoiPhuHuynh: PH.CHON };

  it('PH đã chọn, gia sư chưa trả lời, đã qua hạn', () => {
    expect(
      laLoiMoiQuaHan(
        hoSo({ ...moi, hanPhanHoi: new Date(bayGio.getTime() - 1) }),
        bayGio,
      ),
    ).toBe(true);
  });

  it('đúng thời điểm hạn chưa tính là quá hạn', () => {
    expect(laLoiMoiQuaHan(hoSo({ ...moi, hanPhanHoi: bayGio }), bayGio)).toBe(
      false,
    );
  });

  it('PH chưa chọn thì hạn đặt tạm không có hiệu lực', () => {
    expect(laLoiMoiQuaHan(hoSo({ hanPhanHoi: new Date(0) }), bayGio)).toBe(
      false,
    );
  });

  it.each([GS.NHAN, GS.TU_CHOI, GS.QUA_HAN])(
    'gia sư đã %s thì không ghi đè',
    (phanHoiGiaSu) => {
      expect(
        laLoiMoiQuaHan(
          hoSo({ ...moi, phanHoiGiaSu, hanPhanHoi: new Date(0) }),
          bayGio,
        ),
      ).toBe(false);
    },
  );
});

describe('daHetHoSo', () => {
  const tuChoi = hoSo({ phanHoiPhuHuynh: PH.TU_CHOI });
  const gsTuChoi = hoSo({
    phanHoiPhuHuynh: PH.CHON,
    phanHoiGiaSu: GS.TU_CHOI,
  });
  const quaHan = hoSo({ phanHoiPhuHuynh: PH.CHON, phanHoiGiaSu: GS.QUA_HAN });

  it('mọi hồ sơ bị PH từ chối, GS từ chối hoặc quá hạn', () => {
    expect(daHetHoSo([tuChoi, gsTuChoi, quaHan], bayGio)).toBe(true);
  });

  it('lời mời vừa quá hạn mà chưa kịp ghi QUA_HAN vẫn coi là đã đóng', () => {
    const vuaQuaHan = hoSo({
      phanHoiPhuHuynh: PH.CHON,
      hanPhanHoi: new Date(bayGio.getTime() - 1),
    });
    expect(daHetHoSo([tuChoi, vuaQuaHan], bayGio)).toBe(true);
  });

  it('còn hồ sơ PH chưa trả lời', () => {
    expect(daHetHoSo([tuChoi, hoSo()], bayGio)).toBe(false);
  });

  it('còn lời mời đang chờ hoặc đã được nhận', () => {
    expect(
      daHetHoSo([tuChoi, hoSo({ phanHoiPhuHuynh: PH.CHON })], bayGio),
    ).toBe(false);
    expect(
      daHetHoSo(
        [
          tuChoi,
          hoSo({ phanHoiPhuHuynh: PH.CHON, phanHoiGiaSu: GS.NHAN }),
        ],
        bayGio,
      ),
    ).toBe(false);
  });

  it('đợt rỗng không tính là hết hồ sơ', () => {
    expect(daHetHoSo([], bayGio)).toBe(false);
  });
});

describe('kiemTraPhuHuynhTraLoi', () => {
  const kiemTra = (
    dangXet: HoSoDeXuat,
    dotMoiNhat: HoSoDeXuat[],
    phanHoi = KetQuaPhanHoiPhuHuynh.CHON,
  ) => kiemTraPhuHuynhTraLoi(dangXet, dotMoiNhat, phanHoi, bayGio);

  it('chọn hồ sơ chưa trả lời trong đợt mới nhất', () => {
    const a = hoSo();
    expect(() => kiemTra(a, [a, hoSo({ id: 42 })])).not.toThrow();
  });

  it('hồ sơ thuộc đợt cũ → 409', () => {
    expect(() => kiemTra(hoSo({ dot: 1 }), [hoSo({ id: 50, dot: 2 })])).toThrow(
      /đợt cũ/,
    );
  });

  it.each([PH.CHON, PH.TU_CHOI])('PH đã %s hồ sơ này → 409', (phanHoi) => {
    const a = hoSo({ phanHoiPhuHuynh: phanHoi });
    expect(() => kiemTra(a, [a])).toThrow(/đã trả lời/);
  });

  it.each([GS.CHUA_PHAN_HOI, GS.NHAN])(
    'đang có hồ sơ khác CHON và gia sư %s thì không chọn thêm',
    (phanHoiGiaSu) => {
      const a = hoSo();
      const b = hoSo({ id: 42, phanHoiPhuHuynh: PH.CHON, phanHoiGiaSu });
      expect(() => kiemTra(a, [a, b])).toThrow(/hồ sơ khác/);
    },
  );

  it.each([GS.TU_CHOI, GS.QUA_HAN])(
    'hồ sơ đã chọn bị gia sư %s thì được chọn hồ sơ còn lại',
    (phanHoiGiaSu) => {
      const a = hoSo();
      const b = hoSo({ id: 42, phanHoiPhuHuynh: PH.CHON, phanHoiGiaSu });
      expect(() => kiemTra(a, [a, b])).not.toThrow();
    },
  );

  it('hồ sơ CHON vừa quá hạn (chưa ghi QUA_HAN) không còn giữ lựa chọn', () => {
    const a = hoSo();
    const b = hoSo({
      id: 42,
      phanHoiPhuHuynh: PH.CHON,
      phanHoiGiaSu: GS.CHUA_PHAN_HOI,
      hanPhanHoi: new Date(bayGio.getTime() - 1),
    });
    expect(() => kiemTra(a, [a, b])).not.toThrow();
  });

  it('từ chối được dù đang chờ gia sư khác trả lời', () => {
    const a = hoSo();
    const b = hoSo({ id: 42, phanHoiPhuHuynh: PH.CHON });
    expect(() =>
      kiemTra(a, [a, b], KetQuaPhanHoiPhuHuynh.TU_CHOI),
    ).not.toThrow();
  });
});

describe('kiemTraGiaSuTraLoi', () => {
  const loiMoi = (doi: Partial<HoSoDeXuat> = {}) =>
    hoSo({ phanHoiPhuHuynh: PH.CHON, ...doi });

  it('lời mời đang chờ, còn hạn', () => {
    expect(() => kiemTraGiaSuTraLoi(loiMoi(), bayGio)).not.toThrow();
  });

  it.each([GS.NHAN, GS.TU_CHOI])('đã %s → 409', (phanHoiGiaSu) => {
    expect(() => kiemTraGiaSuTraLoi(loiMoi({ phanHoiGiaSu }), bayGio)).toThrow(
      /đã trả lời/,
    );
  });

  it('đã ghi QUA_HAN, hoặc vừa qua hạn mà chưa ghi → 409 quá hạn', () => {
    expect(() =>
      kiemTraGiaSuTraLoi(loiMoi({ phanHoiGiaSu: GS.QUA_HAN }), bayGio),
    ).toThrow(/quá hạn/);
    expect(() =>
      kiemTraGiaSuTraLoi(loiMoi({ hanPhanHoi: new Date(0) }), bayGio),
    ).toThrow(/quá hạn/);
  });
});
