import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  ClosurePreviewQueryDto,
  CloseClassDto,
  PauseClassDto,
  PausePreviewQueryDto,
  ResumeClassDto,
} from './class-lifecycle.dto.js';

/** Giống ValidationPipe toàn cục trong main.ts. */
async function loi<T extends object>(
  cls: new () => T,
  body: unknown,
): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((e) => e.property).sort();
}

const PAUSE_HOP_LE = {
  nhomLyDo: 'NO_QUA_HAN',
  tuNgay: '2026-12-22',
  ngayHocLai: '2027-01-05',
  lyDo: 'Phiếu tháng 11 quá hạn 30 ngày, đã báo trước 3 ngày',
};

describe('PauseClassDto / PausePreviewQueryDto', () => {
  it('nhận body hợp lệ, cắt khoảng trắng ở lyDo', async () => {
    expect(await loi(PauseClassDto, PAUSE_HOP_LE)).toEqual([]);
    const dto = plainToInstance(PauseClassDto, {
      ...PAUSE_HOP_LE,
      lyDo: '  Đi xa  ',
    });
    expect(dto.lyDo).toBe('Đi xa');
  });

  it('chặn nhóm lý do lạ, ngày sai định dạng/ngày không có thật, lyDo rỗng hoặc quá 500 ký tự, trường thừa', async () => {
    expect(
      await loi(PauseClassDto, {
        nhomLyDo: 'OM',
        tuNgay: '22/12/2026',
        ngayHocLai: '2027-02-30',
        lyDo: '   ',
        thua: 1,
      }),
    ).toEqual(['lyDo', 'ngayHocLai', 'nhomLyDo', 'thua', 'tuNgay']);
    expect(
      await loi(PauseClassDto, { ...PAUSE_HOP_LE, lyDo: 'a'.repeat(501) }),
    ).toEqual(['lyDo']);
    expect(
      await loi(PauseClassDto, { ...PAUSE_HOP_LE, lyDo: undefined }),
    ).toEqual(['lyDo']);
  });

  it('query xem trước bắt buộc đủ hai ngày', async () => {
    expect(
      await loi(PausePreviewQueryDto, {
        tuNgay: '2026-12-22',
        ngayHocLai: '2027-01-05',
      }),
    ).toEqual([]);
    expect(await loi(PausePreviewQueryDto, { tuNgay: '2026-12-22' })).toEqual([
      'ngayHocLai',
    ]);
  });
});

describe('ResumeClassDto', () => {
  it('cho phép body rỗng; ghiChu nếu gửi phải có nội dung', async () => {
    expect(await loi(ResumeClassDto, {})).toEqual([]);
    expect(
      await loi(ResumeClassDto, {
        ngayHocLai: '2027-01-05',
        ghiChu: 'Đã trả nợ',
      }),
    ).toEqual([]);
    expect(
      await loi(ResumeClassDto, { ngayHocLai: '2027-1-5', ghiChu: '' }),
    ).toEqual(['ghiChu', 'ngayHocLai']);
  });
});

describe('CloseClassDto / ClosurePreviewQueryDto', () => {
  const HUY = {
    loai: 'HUY',
    nhomLyDo: 'PHU_HUYNH_DUNG',
    lyDo: 'Phụ huynh dừng lớp',
  };

  it('nhận HUY và KET_THUC với nhóm lý do đúng loại; ngayHocCuoi tùy chọn', async () => {
    expect(await loi(CloseClassDto, HUY)).toEqual([]);
    expect(
      await loi(CloseClassDto, {
        loai: 'KET_THUC',
        nhomLyDo: 'DAT_MUC_TIEU',
        ngayHocCuoi: '2026-12-19',
        lyDo: 'Đạt mục tiêu thi học kỳ',
      }),
    ).toEqual([]);
    for (const nhom of ['GIA_SU_THOI', 'VI_PHAM', 'QUA_HAN_TAM_DUNG']) {
      expect(await loi(CloseClassDto, { ...HUY, nhomLyDo: nhom })).toEqual([]);
    }
  });

  it('chặn nhóm lý do không khớp loai và loai lạ', async () => {
    expect(await loi(CloseClassDto, { ...HUY, loai: 'KET_THUC' })).toEqual([
      'nhomLyDo',
    ]);
    expect(
      await loi(CloseClassDto, { ...HUY, nhomLyDo: 'HET_KE_HOACH' }),
    ).toEqual(['nhomLyDo']);
    expect(await loi(CloseClassDto, { ...HUY, loai: 'TAM_DUNG' })).toEqual([
      'loai',
      'nhomLyDo',
    ]);
  });

  it('query xem trước quyết toán chỉ nhận ngày YYYY-MM-DD', async () => {
    expect(await loi(ClosurePreviewQueryDto, {})).toEqual([]);
    expect(
      await loi(ClosurePreviewQueryDto, {
        ngayHocCuoi: '2026-12-19T00:00:00Z',
      }),
    ).toEqual(['ngayHocCuoi']);
  });
});
