import type { CookieOptions, Response } from 'express';
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
} from './auth.constants.js';
import type { TokenPair } from './token.service.js';

/** Refresh token chỉ được gửi tới /api/auth/*, giảm bề mặt lộ token. */
const REFRESH_COOKIE_PATH = '/api/auth';
/** Cookie chỉ báo không nhạy cảm (non-httpOnly) giúp FE biết có phiên đăng nhập hay chưa, tránh gọi /auth/me gây 401 trên trang public. */
const SESSION_HINT_COOKIE = 'peasy_has_session';

const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
});

export function setAuthCookies(
  res: Response,
  tokens: TokenPair,
  persistent = true,
): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseOptions(),
    path: '/',
    ...(persistent ? { maxAge: ACCESS_TTL_SECONDS * 1000 } : {}),
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
    ...(persistent ? { maxAge: REFRESH_TTL_SECONDS * 1000 } : {}),
  });
  res.cookie(SESSION_HINT_COOKIE, '1', {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(persistent ? { maxAge: REFRESH_TTL_SECONDS * 1000 } : {}),
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, { ...baseOptions(), path: '/' });
  res.clearCookie(REFRESH_COOKIE, {
    ...baseOptions(),
    path: REFRESH_COOKIE_PATH,
  });
  res.clearCookie(SESSION_HINT_COOKIE, {
    httpOnly: false,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}
