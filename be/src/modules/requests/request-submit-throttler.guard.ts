import { Injectable } from '@nestjs/common';
import {
  ThrottlerGuard,
  type ThrottlerRequest,
} from '@nestjs/throttler';
import type { Request } from 'express';
import { LoaiDangKyYeuCau } from '../../common/enums/yeu-cau.enum.js';

/** 5 lần / 10 phút cho mỗi SĐT hợp lệ + 20 lần / 10 phút cho mỗi IP (chống xoay SĐT DoS bcrypt). */
export const SUBMIT_REQUEST_SO_LAN_TOI_DA = 5;
export const SUBMIT_REQUEST_IP_SO_LAN_TOI_DA = 20;
export const SUBMIT_REQUEST_KHOANG_THOI_GIAN_MS = 10 * 60_000;

const SDT_HOP_LE = /^0\d{9}$/;

function trichSoDienThoaiTheoNhanh(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const dangKy = (body as { dangKy?: unknown }).dangKy;
  if (!dangKy || typeof dangKy !== 'object') return null;
  const dk = dangKy as {
    loaiDangKy?: unknown;
    phuHuynh?: { soDienThoai?: unknown };
    banThan?: { soDienThoai?: unknown };
  };
  let sdt: unknown;
  if (dk.loaiDangKy === LoaiDangKyYeuCau.PHU_HUYNH) {
    sdt = dk.phuHuynh?.soDienThoai;
  } else if (dk.loaiDangKy === LoaiDangKyYeuCau.BAN_THAN) {
    sdt = dk.banThan?.soDienThoai;
  }
  return typeof sdt === 'string' && SDT_HOP_LE.test(sdt.trim())
    ? sdt.trim()
    : null;
}

/**
 * Dùng `req.ip` do Express tính theo `trust proxy` (TRUST_PROXY_HOPS ở main.ts),
 * KHÔNG tự lấy phần tử đầu của X-Forwarded-For: phần tử đầu do client tự chèn
 * được nên đổi mỗi request sẽ bypass lớp giới hạn theo IP.
 */
function trichIp(req: Request): string {
  return req.ip || 'unknown';
}

/**
 * Rate limit 2 lớp song song cho POST /requests/submit:
 * 1) Mọi request đều chịu trần 20 lần / 10 phút theo IP.
 * 2) Request có SĐT hợp lệ đúng theo loaiDangKy chịu thêm giới hạn 5 lần / 10 phút theo SĐT.
 */
@Injectable()
export class RequestSubmitThrottlerGuard extends ThrottlerGuard {
  protected override async handleRequest(
    requestProps: ThrottlerRequest,
  ): Promise<boolean> {
    const { context, limit, ttl, throttler, blockDuration, generateKey } =
      requestProps;
    const req = context.switchToHttp().getRequest<Request>();
    const throttlerName = throttler.name ?? 'default';

    // Lớp 1: giới hạn theo IP cho mọi request
    const khoaIp = generateKey(
      context,
      `request-submit:ip:${trichIp(req)}`,
      throttlerName,
    );
    const kqIp = await this.storageService.increment(
      khoaIp,
      ttl,
      SUBMIT_REQUEST_IP_SO_LAN_TOI_DA,
      blockDuration,
      throttlerName,
    );
    if (kqIp.isBlocked) {
      await this.throwThrottlingException(context, {
        limit: SUBMIT_REQUEST_IP_SO_LAN_TOI_DA,
        ttl,
        key: khoaIp,
        tracker: khoaIp,
        totalHits: kqIp.totalHits,
        timeToExpire: kqIp.timeToExpire,
        isBlocked: kqIp.isBlocked,
        timeToBlockExpire: kqIp.timeToBlockExpire,
      });
    }

    // Lớp 2: giới hạn theo SĐT hợp lệ đúng nhánh loaiDangKy
    const sdt = trichSoDienThoaiTheoNhanh(req.body);
    if (sdt) {
      const khoaSdt = generateKey(
        context,
        `request-submit:phone:${sdt}`,
        throttlerName,
      );
      const kqSdt = await this.storageService.increment(
        khoaSdt,
        ttl,
        limit,
        blockDuration,
        throttlerName,
      );
      if (kqSdt.isBlocked) {
        await this.throwThrottlingException(context, {
          limit,
          ttl,
          key: khoaSdt,
          tracker: khoaSdt,
          totalHits: kqSdt.totalHits,
          timeToExpire: kqSdt.timeToExpire,
          isBlocked: kqSdt.isBlocked,
          timeToBlockExpire: kqSdt.timeToBlockExpire,
        });
      }
    }

    return true;
  }
}
