import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DashboardQueryDto } from '../../reports/dto/dashboard.dto.js';
import { CalculateMonthDto } from './calculate-month.dto.js';
import {
  AdjustInvoiceDto,
  CancelInvoiceDto,
  IssueInvoiceDto,
} from './invoice-action.dto.js';
import { ListInvoicesQueryDto } from './invoice.dto.js';
import {
  CancelPaymentDto,
  CreatePaymentDto,
  ListPaymentsQueryDto,
} from './payment.dto.js';
import {
  AdjustPayrollDto,
  ListPayrollsQueryDto,
  PayPayrollDto,
} from './payroll.dto.js';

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

describe('CalculateMonthDto', () => {
  it('nhận kyThang YYYY-MM', async () => {
    expect(await loi(CalculateMonthDto, { kyThang: '2026-11' })).toEqual([]);
  });

  it.each(['2026-13', '2026-00', '2026-1', '11-2026', '2026-11-01', ''])(
    'chặn kyThang sai định dạng %s',
    async (kyThang) => {
      expect(await loi(CalculateMonthDto, { kyThang })).toEqual(['kyThang']);
    },
  );

  it('chặn thiếu kyThang và trường lạ', async () => {
    expect(await loi(CalculateMonthDto, {})).toEqual(['kyThang']);
    expect(
      await loi(CalculateMonthDto, { kyThang: '2026-11', lap: true }),
    ).toEqual(['lap']);
  });
});

describe('AdjustInvoiceDto / AdjustPayrollDto', () => {
  it('dieuChinh khác 0 phải kèm lyDoDieuChinh có nội dung', async () => {
    expect(
      await loi(AdjustInvoiceDto, {
        dieuChinh: -100000,
        lyDoDieuChinh: 'Giảm trừ trả thừa kỳ trước',
      }),
    ).toEqual([]);
    expect(await loi(AdjustInvoiceDto, { dieuChinh: 50000 })).toEqual([
      'lyDoDieuChinh',
    ]);
    expect(
      await loi(AdjustInvoiceDto, { dieuChinh: 50000, lyDoDieuChinh: '   ' }),
    ).toEqual(['lyDoDieuChinh']);
    expect(
      await loi(AdjustInvoiceDto, {
        dieuChinh: 50000,
        lyDoDieuChinh: 'a'.repeat(501),
      }),
    ).toEqual(['lyDoDieuChinh']);
  });

  it('dieuChinh = 0 là bỏ điều chỉnh, không gửi lyDoDieuChinh', async () => {
    expect(await loi(AdjustInvoiceDto, { dieuChinh: 0 })).toEqual([]);
    expect(
      await loi(AdjustInvoiceDto, { dieuChinh: 0, lyDoDieuChinh: 'x' }),
    ).toEqual(['lyDoDieuChinh']);
  });

  it('chặn dieuChinh không nguyên hoặc vượt 1 tỷ', async () => {
    expect(
      await loi(AdjustInvoiceDto, { dieuChinh: 1.5, lyDoDieuChinh: 'x' }),
    ).toEqual(['dieuChinh']);
    expect(
      await loi(AdjustInvoiceDto, {
        dieuChinh: -1_000_000_001,
        lyDoDieuChinh: 'x',
      }),
    ).toEqual(['dieuChinh']);
  });

  it('bảng thù lao: khauTru tùy chọn, không âm', async () => {
    expect(await loi(AdjustPayrollDto, { dieuChinh: 0 })).toEqual([]);
    expect(
      await loi(AdjustPayrollDto, { dieuChinh: 0, khauTru: 150000 }),
    ).toEqual([]);
    expect(await loi(AdjustPayrollDto, { dieuChinh: 0, khauTru: -1 })).toEqual(
      ['khauTru'],
    );
    expect(
      await loi(AdjustPayrollDto, { dieuChinh: 20000, khauTru: 0 }),
    ).toEqual(['lyDoDieuChinh']);
  });
});

describe('IssueInvoiceDto / CancelInvoiceDto', () => {
  it('body phát hành có thể rỗng; hanThanhToan phải là ngày thật', async () => {
    expect(await loi(IssueInvoiceDto, {})).toEqual([]);
    expect(await loi(IssueInvoiceDto, { hanThanhToan: '2026-12-10' })).toEqual(
      [],
    );
    expect(await loi(IssueInvoiceDto, { hanThanhToan: '2026-02-30' })).toEqual(
      ['hanThanhToan'],
    );
    expect(
      await loi(IssueInvoiceDto, { hanThanhToan: '2026-12-10T00:00:00Z' }),
    ).toEqual(['hanThanhToan']);
  });

  it('hủy phiếu bắt buộc lyDoHuy', async () => {
    expect(await loi(CancelInvoiceDto, { lyDoHuy: 'Miễn học phí' })).toEqual(
      [],
    );
    expect(await loi(CancelInvoiceDto, {})).toEqual(['lyDoHuy']);
    expect(await loi(CancelInvoiceDto, { lyDoHuy: '' })).toEqual(['lyDoHuy']);
  });
});

describe('CreatePaymentDto / CancelPaymentDto', () => {
  const TIEN_MAT = {
    phieuHocPhiId: 41,
    soTien: 500000,
    ngayThanhToan: '2026-12-05',
    phuongThuc: 'TIEN_MAT',
  };

  it('tiền mặt không cần maGiaoDich; chuyển khoản bắt buộc', async () => {
    expect(await loi(CreatePaymentDto, TIEN_MAT)).toEqual([]);
    expect(
      await loi(CreatePaymentDto, {
        ...TIEN_MAT,
        phuongThuc: 'CHUYEN_KHOAN',
        maGiaoDich: 'FT26339123456',
      }),
    ).toEqual([]);
    expect(
      await loi(CreatePaymentDto, { ...TIEN_MAT, phuongThuc: 'CHUYEN_KHOAN' }),
    ).toEqual(['maGiaoDich']);
    expect(
      await loi(CreatePaymentDto, {
        ...TIEN_MAT,
        phuongThuc: 'CHUYEN_KHOAN',
        maGiaoDich: '  ',
      }),
    ).toEqual(['maGiaoDich']);
  });

  it('chặn soTien ≤ 0, số lẻ, vượt 1 tỷ và phương thức lạ', async () => {
    expect(await loi(CreatePaymentDto, { ...TIEN_MAT, soTien: 0 })).toEqual([
      'soTien',
    ]);
    expect(await loi(CreatePaymentDto, { ...TIEN_MAT, soTien: 10.5 })).toEqual(
      ['soTien'],
    );
    expect(
      await loi(CreatePaymentDto, { ...TIEN_MAT, soTien: 1_000_000_001 }),
    ).toEqual(['soTien']);
    expect(
      await loi(CreatePaymentDto, { ...TIEN_MAT, phuongThuc: 'MOMO' }),
    ).toEqual(['phuongThuc']);
  });

  it('ngayThanhToan phải dạng YYYY-MM-DD có thật', async () => {
    expect(
      await loi(CreatePaymentDto, { ...TIEN_MAT, ngayThanhToan: '2026-11-31' }),
    ).toEqual(['ngayThanhToan']);
  });

  it('hủy phiếu thu bắt buộc lyDoHuy', async () => {
    expect(await loi(CancelPaymentDto, { lyDoHuy: 'Ghi nhầm' })).toEqual([]);
    expect(await loi(CancelPaymentDto, {})).toEqual(['lyDoHuy']);
  });
});

describe('PayPayrollDto', () => {
  it('bắt buộc ngayChi và maGiaoDich', async () => {
    expect(
      await loi(PayPayrollDto, {
        ngayChi: '2026-12-15',
        maGiaoDich: 'FT26349876543',
      }),
    ).toEqual([]);
    expect(await loi(PayPayrollDto, { ngayChi: '2026-12-15' })).toEqual([
      'maGiaoDich',
    ]);
    expect(await loi(PayPayrollDto, { maGiaoDich: 'FT1' })).toEqual([
      'ngayChi',
    ]);
  });
});

describe('Query danh sách', () => {
  it('chuyển số trong query string và kiểm tra kyThang', async () => {
    expect(
      await loi(ListInvoicesQueryDto, {
        page: '2',
        pageSize: '50',
        kyThang: '2026-11',
        trangThai: 'QUA_HAN',
        nguoiThanhToanId: '7',
      }),
    ).toEqual([]);
    expect(await loi(ListInvoicesQueryDto, { kyThang: '2026-1' })).toEqual([
      'kyThang',
    ]);
    expect(await loi(ListPayrollsQueryDto, { trangThai: 'DA_DUYET' })).toEqual(
      ['trangThai'],
    );
    expect(
      await loi(ListPaymentsQueryDto, {
        tuNgay: '2026-12-01',
        denNgay: '2026-12-31',
        phuongThuc: 'TIEN_MAT',
      }),
    ).toEqual([]);
  });

  it('dashboard: soThang mặc định 6, giới hạn 1–12', async () => {
    expect(plainToInstance(DashboardQueryDto, {}).soThang).toBe(6);
    expect(await loi(DashboardQueryDto, { soThang: '12' })).toEqual([]);
    expect(await loi(DashboardQueryDto, { soThang: '13' })).toEqual([
      'soThang',
    ]);
    expect(await loi(DashboardQueryDto, { kyThang: '2026/11' })).toEqual([
      'kyThang',
    ]);
  });
});
