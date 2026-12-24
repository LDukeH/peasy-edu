import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateTutorReviewDto,
  UpdateTutorReviewDto,
} from './save-tutor-review.dto.js';
import { RespondTutorReviewDto } from './respond-tutor-review.dto.js';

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

const DTO_HOP_LE = {
  lopHocId: 7,
  giaSuId: 3,
  kyThang: '2026-11',
  diemChuyenMon: 4,
  diemPhuongPhap: 4,
  diemDungGio: 5,
  diemThaiDo: 4,
};

describe('CreateTutorReviewDto', () => {
  it('AC-02: hợp lệ khi đủ dữ liệu', async () => {
    expect(await loi(CreateTutorReviewDto, DTO_HOP_LE)).toEqual([]);
  });

  it('AC-02: hợp lệ khi nhanXet vắng', async () => {
    const { nhanXet: _, ...body } = { ...DTO_HOP_LE, nhanXet: undefined };
    expect(await loi(CreateTutorReviewDto, body)).toEqual([]);
  });

  it('AC-02: lỗi khi thiếu một điểm', async () => {
    const { diemThaiDo: _, ...body } = DTO_HOP_LE;
    expect(await loi(CreateTutorReviewDto, body)).toContain('diemThaiDo');
  });

  it.each([
    ['diemChuyenMon', 0],
    ['diemPhuongPhap', 6],
    ['diemDungGio', 3.5],
  ] as const)('AC-02: lỗi khi %s = %s', async (field, val) => {
    const body = { ...DTO_HOP_LE, [field]: val };
    expect(await loi(CreateTutorReviewDto, body)).toContain(field);
  });

  it.each(['2026-13', '2026-00', '202-11', '2026-1', '11-2026', '2026-11-01'])(
    'AC-02: lỗi kyThang sai định dạng %s',
    async (kyThang) => {
      expect(
        await loi(CreateTutorReviewDto, { ...DTO_HOP_LE, kyThang }),
      ).toContain('kyThang');
    },
  );
});

describe('RespondTutorReviewDto – phanHoi', () => {
  it('AC-07: hợp lệ khi có nội dung', async () => {
    expect(await loi(RespondTutorReviewDto, { phanHoi: 'Cảm ơn.' })).toEqual([]);
  });

  it('AC-07: phanHoi rỗng → lỗi', async () => {
    expect(await loi(RespondTutorReviewDto, { phanHoi: '' })).toContain('phanHoi');
  });

  it('AC-07: phanHoi toàn khoảng trắng → lỗi (sau khi cắt vẫn rỗng)', async () => {
    expect(await loi(RespondTutorReviewDto, { phanHoi: '   ' })).toContain('phanHoi');
  });

  it('AC-07: phanHoi vắng → lỗi', async () => {
    expect(await loi(RespondTutorReviewDto, {})).toContain('phanHoi');
  });

  it('AC-07: phanHoi 1001 ký tự → lỗi', async () => {
    expect(await loi(RespondTutorReviewDto, { phanHoi: 'a'.repeat(1001) })).toContain('phanHoi');
  });
});

describe('UpdateTutorReviewDto – nhanXet', () => {
  it('AC-02: nhanXet toàn khoảng trắng vẫn hợp lệ (service sẽ lưu null)', async () => {
    const dto = plainToInstance(UpdateTutorReviewDto, {
      diemChuyenMon: 4,
      diemPhuongPhap: 4,
      diemDungGio: 5,
      diemThaiDo: 4,
      nhanXet: '   ',
    });
    // Sau Transform: trim → '' → hợp lệ theo validator (MaxLength)
    expect(await validate(dto, { whitelist: true })).toHaveLength(0);
    expect(dto.nhanXet).toBe('');
  });
});
