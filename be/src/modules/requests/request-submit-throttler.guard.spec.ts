import type { ExecutionContext } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { LoaiDangKyYeuCau } from '../../common/enums/yeu-cau.enum.js';
import {
  RequestSubmitThrottlerGuard,
  SUBMIT_REQUEST_IP_SO_LAN_TOI_DA,
  SUBMIT_REQUEST_SO_LAN_TOI_DA,
} from './request-submit-throttler.guard.js';

function taoGuard() {
  const boDem = new Map<string, number>();
  const storageService = {
    increment: vi.fn(async (key: string, ttl: number, limit: number) => {
      const totalHits = (boDem.get(key) ?? 0) + 1;
      boDem.set(key, totalHits);
      return {
        totalHits,
        timeToExpire: ttl,
        isBlocked: totalHits > limit,
        timeToBlockExpire: totalHits > limit ? ttl : 0,
      };
    }),
  };
  const guard = new RequestSubmitThrottlerGuard(
    { throttlers: [] } as never,
    storageService as never,
    { getAllAndOverride: vi.fn() } as never,
  );
  return { guard, storageService };
}

function taoContext(
  body: unknown,
  ip = '10.0.0.1',
  headers: Record<string, string> = {},
): ExecutionContext {
  const req = { body, ip, headers };
  const res = { header: vi.fn() };
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
    getClass: () => Object,
    getHandler: () => () => undefined,
  } as unknown as ExecutionContext;
}

describe('RequestSubmitThrottlerGuard', () => {
  it('áp dụng đồng thời lớp SĐT (5 lần) và lớp IP (20 lần): xoay SĐT vẫn bị chặn ở lần thứ 21', async () => {
    const { guard } = taoGuard();
    const goi = (sdt: string) =>
      (guard as unknown as { handleRequest: (p: unknown) => Promise<boolean> }).handleRequest({
        context: taoContext(
          {
            dangKy: {
              loaiDangKy: LoaiDangKyYeuCau.PHU_HUYNH,
              phuHuynh: { soDienThoai: sdt },
            },
          },
          '203.0.113.10',
        ),
        limit: SUBMIT_REQUEST_SO_LAN_TOI_DA,
        ttl: 600_000,
        throttler: { name: 'default', limit: SUBMIT_REQUEST_SO_LAN_TOI_DA, ttl: 600_000 },
        blockDuration: 0,
        getTracker: () => Promise.resolve(''),
        generateKey: (_c: unknown, suffix: string, name: string) => `${name}:${suffix}`,
      });

    for (let i = 1; i <= SUBMIT_REQUEST_IP_SO_LAN_TOI_DA; i += 1) {
      const sdt = `09000000${String(i).padStart(2, '0')}`;
      await expect(goi(sdt)).resolves.toBe(true);
    }
    await expect(goi('0900000099')).rejects.toBeInstanceOf(ThrottlerException);
  });

  it('cùng một SĐT đúng nhánh bị chặn ở lần thứ 6 dù chưa chạm ngưỡng IP', async () => {
    const { guard } = taoGuard();
    const goi = (ip: string) =>
      (guard as unknown as { handleRequest: (p: unknown) => Promise<boolean> }).handleRequest({
        context: taoContext(
          {
            dangKy: {
              loaiDangKy: LoaiDangKyYeuCau.BAN_THAN,
              banThan: { soDienThoai: '0911222333' },
            },
          },
          ip,
        ),
        limit: SUBMIT_REQUEST_SO_LAN_TOI_DA,
        ttl: 600_000,
        throttler: { name: 'default', limit: SUBMIT_REQUEST_SO_LAN_TOI_DA, ttl: 600_000 },
        blockDuration: 0,
        getTracker: () => Promise.resolve(''),
        generateKey: (_c: unknown, suffix: string, name: string) => `${name}:${suffix}`,
      });

    for (let i = 1; i <= SUBMIT_REQUEST_SO_LAN_TOI_DA; i += 1) {
      await expect(goi(`10.0.0.${i}`)).resolves.toBe(true);
    }
    await expect(goi('10.0.0.99')).rejects.toBeInstanceOf(ThrottlerException);
  });

  it('payload BAN_THAN giả mạo thêm phuHuynh.soDienThoai không được tiêu quota của SĐT phụ huynh đó', async () => {
    const { guard, storageService } = taoGuard();
    await (guard as unknown as { handleRequest: (p: unknown) => Promise<boolean> }).handleRequest({
      context: taoContext({
        dangKy: {
          loaiDangKy: LoaiDangKyYeuCau.BAN_THAN,
          phuHuynh: { soDienThoai: '0999888777' },
          banThan: { soDienThoai: '0911222333' },
        },
      }),
      limit: SUBMIT_REQUEST_SO_LAN_TOI_DA,
      ttl: 600_000,
      throttler: { name: 'default', limit: SUBMIT_REQUEST_SO_LAN_TOI_DA, ttl: 600_000 },
      blockDuration: 0,
      getTracker: () => Promise.resolve(''),
      generateKey: (_c: unknown, suffix: string, name: string) => `${name}:${suffix}`,
    });

    const cacKhoa = storageService.increment.mock.calls.map((c) => c[0]);
    expect(cacKhoa).toContain('default:request-submit:phone:0911222333');
    expect(cacKhoa).not.toContain('default:request-submit:phone:0999888777');
  });

  it('client tự chèn X-Forwarded-For giả mỗi request vẫn bị đếm theo req.ip → chặn ở lần thứ 21', async () => {
    const { guard, storageService } = taoGuard();
    const goi = (i: number) =>
      (guard as unknown as { handleRequest: (p: unknown) => Promise<boolean> }).handleRequest({
        context: taoContext({}, '203.0.113.10', {
          'x-forwarded-for': `198.51.100.${i}, 203.0.113.10`,
        }),
        limit: SUBMIT_REQUEST_SO_LAN_TOI_DA,
        ttl: 600_000,
        throttler: { name: 'default', limit: SUBMIT_REQUEST_SO_LAN_TOI_DA, ttl: 600_000 },
        blockDuration: 0,
        getTracker: () => Promise.resolve(''),
        generateKey: (_c: unknown, suffix: string, name: string) => `${name}:${suffix}`,
      });

    for (let i = 1; i <= SUBMIT_REQUEST_IP_SO_LAN_TOI_DA; i += 1) {
      await expect(goi(i)).resolves.toBe(true);
    }
    await expect(goi(99)).rejects.toBeInstanceOf(ThrottlerException);
    const cacKhoa = new Set(storageService.increment.mock.calls.map((c) => c[0]));
    expect(cacKhoa).toEqual(new Set(['default:request-submit:ip:203.0.113.10']));
  });
});
