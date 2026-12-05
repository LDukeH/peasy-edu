import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProposalBatchDto } from './create-proposal-batch.dto.js';
import { MatchTutorsQueryDto } from './match-tutors-query.dto.js';
import {
  ParentRespondProposalDto,
  TutorRespondProposalDto,
} from './respond-proposal.dto.js';
import { ListInvitationsQueryDto } from './tutor-invitation.dto.js';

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

describe('CreateProposalBatchDto', () => {
  it('nhận mảng giaSuIds nguyên dương không trùng (giới hạn số lượng do service kiểm theo tham số)', async () => {
    expect(
      await loi(CreateProposalBatchDto, { yeuCauId: 12, giaSuIds: [16] }),
    ).toEqual([]);
    expect(
      await loi(CreateProposalBatchDto, {
        yeuCauId: 12,
        giaSuIds: [16, 3, 7, 9],
      }),
    ).toEqual([]);
  });

  it('chặn đợt rỗng hoặc trùng gia sư', async () => {
    for (const giaSuIds of [[], [5, 5]]) {
      expect(
        await loi(CreateProposalBatchDto, { yeuCauId: 12, giaSuIds }),
      ).toEqual(['giaSuIds']);
    }
  });

  it('chặn id không phải số nguyên dương', async () => {
    expect(
      await loi(CreateProposalBatchDto, { yeuCauId: 0, giaSuIds: [1.5] }),
    ).toEqual(['yeuCauId', 'giaSuIds']);
    expect(
      await loi(CreateProposalBatchDto, { yeuCauId: 12, giaSuIds: ['16'] }),
    ).toEqual(['giaSuIds']);
  });

  it('chặn trường lạ', async () => {
    expect(
      await loi(CreateProposalBatchDto, {
        yeuCauId: 12,
        giaSuIds: [16],
        loiNhan: 'Chào chị',
      }),
    ).toEqual(['loiNhan']);
  });
});

describe('ParentRespondProposalDto', () => {
  it('CHON không cần lý do', async () => {
    expect(await loi(ParentRespondProposalDto, { phanHoi: 'CHON' })).toEqual(
      [],
    );
  });

  it('CHON kèm lý do bị chặn', async () => {
    expect(
      await loi(ParentRespondProposalDto, { phanHoi: 'CHON', lyDo: 'Ok' }),
    ).toEqual(['lyDo']);
  });

  it('TU_CHOI bắt buộc lý do có nội dung, tối đa 500 ký tự', async () => {
    expect(
      await loi(ParentRespondProposalDto, {
        phanHoi: 'TU_CHOI',
        lyDo: 'Muốn gia sư nữ',
      }),
    ).toEqual([]);
    for (const lyDo of [undefined, '', '   ', 'a'.repeat(501)]) {
      expect(
        await loi(ParentRespondProposalDto, { phanHoi: 'TU_CHOI', lyDo }),
      ).toEqual(['lyDo']);
    }
  });

  it('chặn giá trị phản hồi ngoài CHON/TU_CHOI', async () => {
    for (const phanHoi of ['CHUA_PHAN_HOI', 'NHAN', undefined]) {
      expect(await loi(ParentRespondProposalDto, { phanHoi })).toEqual([
        'phanHoi',
      ]);
    }
  });
});

describe('TutorRespondProposalDto', () => {
  it('NHAN không cần lý do, TU_CHOI bắt buộc', async () => {
    expect(await loi(TutorRespondProposalDto, { phanHoi: 'NHAN' })).toEqual([]);
    expect(
      await loi(TutorRespondProposalDto, {
        phanHoi: 'TU_CHOI',
        lyDo: 'Trùng lịch thi',
      }),
    ).toEqual([]);
    expect(await loi(TutorRespondProposalDto, { phanHoi: 'TU_CHOI' })).toEqual([
      'lyDo',
    ]);
  });

  it('gia sư không tự ghi QUA_HAN hoặc CHON', async () => {
    for (const phanHoi of ['QUA_HAN', 'CHON', 'CHUA_PHAN_HOI']) {
      expect(await loi(TutorRespondProposalDto, { phanHoi })).toEqual([
        'phanHoi',
      ]);
    }
  });
});

describe('Query DTO', () => {
  it('MatchTutorsQueryDto nhận q, gioiTinh và phân trang', async () => {
    expect(
      await loi(MatchTutorsQueryDto, {
        q: 'hân',
        gioiTinh: 'NU',
        page: '2',
        pageSize: '10',
      }),
    ).toEqual([]);
    expect(await loi(MatchTutorsQueryDto, { gioiTinh: 'KHAC' })).toEqual([
      'gioiTinh',
    ]);
  });

  it('MatchTutorsQueryDto không cho tắt tiêu chí cứng qua query', async () => {
    expect(await loi(MatchTutorsQueryDto, { boQuaLichRanh: 'true' })).toEqual([
      'boQuaLichRanh',
    ]);
  });

  it('ListInvitationsQueryDto lọc theo phản hồi của gia sư', async () => {
    expect(
      await loi(ListInvitationsQueryDto, { phanHoiGiaSu: 'CHUA_PHAN_HOI' }),
    ).toEqual([]);
    expect(
      await loi(ListInvitationsQueryDto, { phanHoiGiaSu: 'CHON' }),
    ).toEqual(['phanHoiGiaSu']);
  });
});
