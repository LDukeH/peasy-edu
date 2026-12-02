import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListClassesQueryDto } from './class.dto.js';
import { CreateClassDto } from './create-class.dto.js';
import {
  GenerateSessionsDto,
  ListSchedulesQueryDto,
  ReplaceClassSchedulesDto,
} from './fixed-schedule.dto.js';
import { RecordTrialResultDto } from './trial-result.dto.js';

/** Giống ValidationPipe toàn cục trong main.ts. */
async function loi<T extends object>(
  cls: new () => T,
  body: unknown,
): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((e) => e.property);
}

const CREATE_HOC_THU_HOP_LE = {
  yeuCauId: 12,
  giaSuId: 16,
  hocPhiMoiBuoi: 250000,
  thuLaoMoiBuoi: 180000,
  ngayBatDau: '2026-12-05',
  buoiHocThu: {
    ngay: '2026-12-05',
    gioBatDau: '18:00',
  },
};

describe('CreateClassDto', () => {
  it('nhận payload mở lớp HOC_THU mặc định và tường minh kèm buoiHocThu', async () => {
    expect(await loi(CreateClassDto, CREATE_HOC_THU_HOP_LE)).toEqual([]);
    expect(
      await loi(CreateClassDto, {
        ...CREATE_HOC_THU_HOP_LE,
        loaiTao: 'HOC_THU',
        hinhThuc: 'ONLINE',
        urlHocOnline: 'https://meet.google.com/abc-defg-hij',
        soBuoiMoiTuan: 7,
        thoiLuongPhut: 90,
        mucTieu: 'a'.repeat(2000),
        buoiHocThu: {
          ngay: '2026-12-05',
          gioBatDau: '18:00',
          gioKetThuc: '19:30',
        },
      }),
    ).toEqual([]);
  });

  it('nhận payload mở lớp CHINH_THUC không có buoiHocThu', async () => {
    const { buoiHocThu: _, ...base } = CREATE_HOC_THU_HOP_LE;
    expect(
      await loi(CreateClassDto, {
        ...base,
        loaiTao: 'CHINH_THUC',
      }),
    ).toEqual([]);
  });

  it('chặn HOC_THU thiếu buoiHocThu hoặc buoiHocThu không phải object', async () => {
    const { buoiHocThu: _, ...khongCoBuoiThu } = CREATE_HOC_THU_HOP_LE;
    expect(await loi(CreateClassDto, khongCoBuoiThu)).toEqual(['buoiHocThu']);
    expect(
      await loi(CreateClassDto, { ...khongCoBuoiThu, buoiHocThu: [] }),
    ).toEqual(['buoiHocThu']);
  });

  it('chặn CHINH_THUC gửi kèm buoiHocThu', async () => {
    expect(
      await loi(CreateClassDto, {
        ...CREATE_HOC_THU_HOP_LE,
        loaiTao: 'CHINH_THUC',
      }),
    ).toEqual(['buoiHocThu']);
  });

  it('chặn ngày sai định dạng hoặc ngày lịch không tồn tại', async () => {
    for (const ngayBatDau of ['2026-02-30', '2026-12-05T10:00:00Z', '05-12-2026']) {
      expect(
        await loi(CreateClassDto, { ...CREATE_HOC_THU_HOP_LE, ngayBatDau }),
      ).toEqual(['ngayBatDau']);
    }
  });

  it('chặn đơn giá, số buổi/tuần, thời lượng, URL, mục tiêu không hợp lệ và trường lạ', async () => {
    expect(
      await loi(CreateClassDto, {
        ...CREATE_HOC_THU_HOP_LE,
        hocPhiMoiBuoi: 500,
        thuLaoMoiBuoi: 0,
        soBuoiMoiTuan: 8,
        thoiLuongPhut: 45,
        urlHocOnline: 'meet.google.com/abc',
        mucTieu: 'a'.repeat(2001),
      }),
    ).toEqual([
      'hocPhiMoiBuoi',
      'thuLaoMoiBuoi',
      'urlHocOnline',
      'soBuoiMoiTuan',
      'thoiLuongPhut',
      'mucTieu',
    ]);

    expect(
      await loi(CreateClassDto, {
        ...CREATE_HOC_THU_HOP_LE,
        hocPhiMoiBuoi: 2_147_483_648,
        thuLaoMoiBuoi: 2_147_483_648,
        urlHocOnline: 'ftp://meet.example.com/room',
      }),
    ).toEqual(['hocPhiMoiBuoi', 'thuLaoMoiBuoi', 'urlHocOnline']);

    expect(
      await loi(CreateClassDto, {
        ...CREATE_HOC_THU_HOP_LE,
        truongLa: true,
      }),
    ).toEqual(['truongLa']);
  });
});

describe('ListClassesQueryDto', () => {
  it('nhận query rỗng hoặc có filter/phân trang dạng chuỗi', async () => {
    expect(await loi(ListClassesQueryDto, {})).toEqual([]);
    expect(
      await loi(ListClassesQueryDto, {
        page: '2',
        pageSize: '10',
        trangThai: 'DANG_HOC',
        monHocId: '1',
        yeuCauId: '12',
        giaSuId: '16',
        hocVienId: '5',
        search: 'LP00012',
      }),
    ).toEqual([]);
  });

  it('chặn trangThai sai, id <= 0 hoặc trường lạ', async () => {
    expect(
      (
        await loi(ListClassesQueryDto, {
          trangThai: 'MOI',
          monHocId: '0',
          la: 'x',
        })
      ).sort(),
    ).toEqual(['la', 'monHocId', 'trangThai']);
  });
});

describe('RecordTrialResultDto', () => {
  it('DAT không cần lyDo và chấp nhận ngayBatDauChinhThuc tùy chọn', async () => {
    expect(await loi(RecordTrialResultDto, { ketQua: 'DAT' })).toEqual([]);
    expect(
      await loi(RecordTrialResultDto, {
        ketQua: 'DAT',
        ngayBatDauChinhThuc: '2026-12-09',
      }),
    ).toEqual([]);
  });

  it('chặn DAT gửi kèm lyDo', async () => {
    expect(
      await loi(RecordTrialResultDto, { ketQua: 'DAT', lyDo: 'Tốt' }),
    ).toEqual(['lyDo']);
  });

  it('KHONG_DAT bắt buộc lyDo 1–500 ký tự có nội dung và cấm ngayBatDauChinhThuc', async () => {
    expect(
      await loi(RecordTrialResultDto, {
        ketQua: 'KHONG_DAT',
        lyDo: 'Chưa phù hợp phong cách dạy',
      }),
    ).toEqual([]);

    for (const lyDo of [undefined, '', '   ', 'a'.repeat(501)]) {
      expect(
        await loi(RecordTrialResultDto, { ketQua: 'KHONG_DAT', lyDo }),
      ).toEqual(['lyDo']);
    }

    expect(
      await loi(RecordTrialResultDto, {
        ketQua: 'KHONG_DAT',
        lyDo: 'Chưa hợp',
        ngayBatDauChinhThuc: '2026-12-09',
      }),
    ).toEqual(['ngayBatDauChinhThuc']);
  });
});

describe('ListSchedulesQueryDto', () => {
  it('chuyển đổi baoGomLichSu hợp lệ và chặn giá trị sai', async () => {
    expect(await loi(ListSchedulesQueryDto, {})).toEqual([]);
    expect(await loi(ListSchedulesQueryDto, { baoGomLichSu: 'true' })).toEqual(
      [],
    );
    expect(await loi(ListSchedulesQueryDto, { baoGomLichSu: false })).toEqual(
      [],
    );
    expect(await loi(ListSchedulesQueryDto, { baoGomLichSu: 'yes' })).toEqual([
      'baoGomLichSu',
    ]);
  });
});

describe('ReplaceClassSchedulesDto', () => {
  it('nhận 1–7 khung giờ hợp lệ chuẩn ISO thu 1..7', async () => {
    expect(
      await loi(ReplaceClassSchedulesDto, {
        hieuLucTuNgay: '2026-12-07',
        lichHoc: [
          { thu: 1, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 3, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 4, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 5, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 6, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 7, gioBatDau: '09:00', gioKetThuc: '10:30' },
        ],
      }),
    ).toEqual([]);
  });

  it('chặn mảng rỗng, quá 7 khung, phần tử không phải object, thu ngoài 1..7 hoặc giờ sai', async () => {
    expect(await loi(ReplaceClassSchedulesDto, { lichHoc: [] })).toEqual([
      'lichHoc',
    ]);
    expect(
      await loi(ReplaceClassSchedulesDto, {
        lichHoc: [
          { thu: 1, gioBatDau: '08:00', gioKetThuc: '09:30' },
          { thu: 1, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 3, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 4, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 5, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 6, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 7, gioBatDau: '09:00', gioKetThuc: '10:30' },
        ],
      }),
    ).toEqual(['lichHoc']);

    expect(await loi(ReplaceClassSchedulesDto, { lichHoc: [[]] })).toEqual([
      'lichHoc',
    ]);
    expect(
      await loi(ReplaceClassSchedulesDto, {
        lichHoc: [{ thu: 0, gioBatDau: '25:00', gioKetThuc: '19:60' }],
      }),
    ).toEqual(['lichHoc']);
  });
});

describe('GenerateSessionsDto', () => {
  it('nhận body rỗng (mặc định 4 tuần) hoặc tuNgay + soTuan 1..8', async () => {
    expect(await loi(GenerateSessionsDto, {})).toEqual([]);
    expect(
      await loi(GenerateSessionsDto, { tuNgay: '2026-12-07', soTuan: 4 }),
    ).toEqual([]);
  });

  it('chặn soTuan ngoài 1..8, không nguyên hoặc tuNgay sai', async () => {
    for (const soTuan of [0, 9, 2.5]) {
      expect(await loi(GenerateSessionsDto, { soTuan })).toEqual(['soTuan']);
    }
    expect(
      await loi(GenerateSessionsDto, { tuNgay: '2026-12-07T00:00:00Z' }),
    ).toEqual(['tuNgay']);
  });
});
