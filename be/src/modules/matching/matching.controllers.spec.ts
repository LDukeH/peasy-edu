import { Reflector } from '@nestjs/core';
import { CUA_MINH_KEY, ROLES_KEY } from '../../common/auth/auth.decorators.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { MatchingController } from './matching.controller.js';
import { ProposalsController } from './proposals.controller.js';

/** Lấy method theo tên để không tham chiếu method rời khỏi đối tượng. */
const layHandler = (prototype: object, ten: string) =>
  (prototype as Record<string, () => unknown>)[ten];

describe('Phân quyền route ghép gia sư (Bảng 9)', () => {
  const reflector = new Reflector();
  const { QUAN_LY, DIEU_PHOI, GIA_SU, PHU_HUYNH } = VaiTro;
  const m = MatchingController.prototype;
  const p = ProposalsController.prototype;

  it.each<[object, string, VaiTro[], string | undefined]>([
    [m, 'matchTutors', [QUAN_LY, DIEU_PHOI], undefined],
    [m, 'findRequestProposals', [QUAN_LY, DIEU_PHOI, PHU_HUYNH], 'YEU_CAU'],
    [p, 'create', [DIEU_PHOI], undefined],
    [p, 'respondAsParent', [PHU_HUYNH, DIEU_PHOI], 'DE_XUAT'],
    [p, 'findMyInvitations', [GIA_SU], undefined],
    [p, 'findInvitation', [GIA_SU], 'DE_XUAT'],
    [p, 'respondAsTutor', [GIA_SU], 'DE_XUAT'],
  ])('%o %s', (prototype, ten, vaiTro, taiNguyen) => {
    const handler = layHandler(prototype, ten);
    expect(reflector.get(ROLES_KEY, handler)).toEqual(vaiTro);
    expect(
      reflector.get<{ taiNguyen: string } | undefined>(CUA_MINH_KEY, handler)
        ?.taiNguyen,
    ).toBe(taiNguyen);
  });
});

describe('Controller chuyển đúng tham số cho service', () => {
  const user = { id: 8, vaiTro: VaiTro.PHU_HUYNH };
  const matching = { matchTutors: vi.fn() };
  const proposals = {
    findByRequest: vi.fn(),
    create: vi.fn(),
    respondAsParent: vi.fn(),
    findMyInvitations: vi.fn(),
    findInvitation: vi.fn(),
    respondAsTutor: vi.fn(),
  };
  const m = new MatchingController(matching as never, proposals as never);
  const p = new ProposalsController(proposals as never);

  it.each<[string, () => unknown, ReturnType<typeof vi.fn>, unknown[]]>([
    [
      'matchTutors',
      () => m.matchTutors(12, { q: 'hân' }),
      matching.matchTutors,
      [12, { q: 'hân' }],
    ],
    [
      'findRequestProposals',
      () => m.findRequestProposals(12, user),
      proposals.findByRequest,
      [12, user],
    ],
    [
      'create',
      () => p.create({ yeuCauId: 12, giaSuIds: [1] }, user),
      proposals.create,
      [{ yeuCauId: 12, giaSuIds: [1] }, user],
    ],
    [
      'respondAsParent',
      () => p.respondAsParent(41, { phanHoi: 'CHON' } as never, user),
      proposals.respondAsParent,
      [41, { phanHoi: 'CHON' }, user],
    ],
    [
      'findMyInvitations',
      () => p.findMyInvitations({ page: 2 }, user),
      proposals.findMyInvitations,
      [{ page: 2 }, user],
    ],
    [
      'findInvitation',
      () => p.findInvitation(41, user),
      proposals.findInvitation,
      [41, user],
    ],
    [
      'respondAsTutor',
      () => p.respondAsTutor(41, { phanHoi: 'NHAN' } as never, user),
      proposals.respondAsTutor,
      [41, { phanHoi: 'NHAN' }, user],
    ],
  ])('%s', async (_ten, goi, ham, thamSo) => {
    ham.mockResolvedValueOnce('ket-qua');
    expect(await goi()).toBe('ket-qua');
    expect(ham).toHaveBeenCalledWith(...thamSo);
  });
});
