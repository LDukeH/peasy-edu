import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../common/auth/auth.decorators.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TutorReviewsController } from './tutor-reviews.controller.js';

/** Lấy method theo tên để không tham chiếu method rời khỏi đối tượng. */
const layHandler = (prototype: object, ten: string) =>
  (prototype as Record<string, () => unknown>)[ten];

describe('Phân quyền route đánh giá gia sư', () => {
  const reflector = new Reflector();
  const { PHU_HUYNH } = VaiTro;
  const c = TutorReviewsController.prototype;

  it.each<[object, string, VaiTro[]]>([
    [c, 'findPending', [PHU_HUYNH]],
    [c, 'create', [PHU_HUYNH]],
    [c, 'findMine', [PHU_HUYNH]],
    [c, 'update', [PHU_HUYNH]],
  ])('%o %s', (prototype, ten, vaiTro) => {
    const handler = layHandler(prototype, ten);
    expect(reflector.get(ROLES_KEY, handler)).toEqual(vaiTro);
  });
});

describe('Controller chuyển đúng tham số cho service', () => {
  const user = { id: 10, vaiTro: VaiTro.PHU_HUYNH };
  const service = {
    findPending: vi.fn(),
    create: vi.fn(),
    findMine: vi.fn(),
    update: vi.fn(),
  };
  const c = new TutorReviewsController(service as never);

  it.each<[string, () => unknown, ReturnType<typeof vi.fn>, unknown[]]>([
    [
      'findPending',
      () => c.findPending(user),
      service.findPending,
      [user],
    ],
    [
      'create',
      () => c.create({ lopHocId: 7, giaSuId: 3, kyThang: '2026-11', diemChuyenMon: 4, diemPhuongPhap: 4, diemDungGio: 5, diemThaiDo: 4 } as never, user),
      service.create,
      [user, { lopHocId: 7, giaSuId: 3, kyThang: '2026-11', diemChuyenMon: 4, diemPhuongPhap: 4, diemDungGio: 5, diemThaiDo: 4 }],
    ],
    [
      'findMine',
      () => c.findMine({ page: 1, pageSize: 20 }, user),
      service.findMine,
      [user, { page: 1, pageSize: 20 }],
    ],
    [
      'update',
      () => c.update(8, { diemChuyenMon: 5, diemPhuongPhap: 4, diemDungGio: 5, diemThaiDo: 4 } as never, user),
      service.update,
      [user, 8, { diemChuyenMon: 5, diemPhuongPhap: 4, diemDungGio: 5, diemThaiDo: 4 }],
    ],
  ])('%s', async (_ten, goi, ham, thamSo) => {
    ham.mockResolvedValueOnce('ket-qua');
    expect(await goi()).toBe('ket-qua');
    expect(ham).toHaveBeenCalledWith(...thamSo);
  });
});
