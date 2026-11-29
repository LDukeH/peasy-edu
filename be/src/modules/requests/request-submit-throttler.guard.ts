import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/** 5 lần gửi yêu cầu công khai / 10 phút cho mỗi SĐT (fallback theo IP). */
export const SUBMIT_REQUEST_SO_LAN_TOI_DA = 5;
export const SUBMIT_REQUEST_KHOANG_THOI_GIAN_MS = 10 * 60_000;

const SDT_HOP_LE = /^0\d{9}$/;

function trichSoDienThoai(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const dangKy = (body as { dangKy?: unknown }).dangKy;
  if (!dangKy || typeof dangKy !== 'object') return null;
  const dk = dangKy as {
    phuHuynh?: { soDienThoai?: unknown };
    banThan?: { soDienThoai?: unknown };
  };
  const sdt = dk.phuHuynh?.soDienThoai ?? dk.banThan?.soDienThoai;
  return typeof sdt === 'string' && SDT_HOP_LE.test(sdt.trim())
    ? sdt.trim()
    : null;
}

function trichIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const chuoiXff = Array.isArray(xff) ? xff[0] : xff;
  const ipDauTien = chuoiXff?.split(',')[0]?.trim();
  return ipDauTien || req.ip || 'unknown';
}

/**
 * Đếm theo SĐT hợp lệ + IP để vừa tránh chặn nhầm khi đi qua Next rewrites,
 * vừa không cho kẻ tấn công dùng SĐT sai định dạng để bypass hoặc khóa oan.
 */
@Injectable()
export class RequestSubmitThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    const sdt = trichSoDienThoai(req.body);
    const ip = trichIp(req);
    const tracker = sdt
      ? `request-submit:phone:${sdt}`
      : `request-submit:ip:${ip}`;
    return Promise.resolve(tracker);
  }
}
