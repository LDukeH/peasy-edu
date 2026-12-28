import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ACCESS_COOKIE } from '../../modules/auth/auth.constants.js';
import { TokenService } from '../../modules/auth/token.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TrangThaiTaiKhoan, type VaiTro } from '../enums/tai-khoan.enum.js';
import type { AuthenticatedRequest, AuthUser } from './auth-user.js';
import { IS_PUBLIC_KEY } from './auth.decorators.js';

const AUTH_CACHE_TTL_MS = 30_000;
const AUTH_CACHE_MAX_SIZE = 1_000;

interface CachedAuthUser {
  user: AuthUser;
  expiresAt: number;
}

/**
 * Xác thực bằng cookie access_token. Mọi lỗi đều trả 401 để FE tự gọi
 * /auth/refresh. Đọc lại tài khoản từ DB để khóa tài khoản hoặc đổi vai trò
 * có hiệu lực nhanh; cache ngắn 5s + gộp truy vấn trùng (in-flight dedup) để
 * tránh lặp query DB khi 1 màn hình gọi nhiều API song song.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly cache = new Map<number, CachedAuthUser>();
  private readonly inFlight = new Map<number, Promise<AuthUser | null>>();

  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = (request.cookies as Record<string, unknown> | undefined)?.[
      ACCESS_COOKIE
    ];
    const taiKhoanId =
      typeof token === 'string' ? await this.tokens.verifyAccess(token) : null;
    if (taiKhoanId === null) {
      throw new UnauthorizedException('Chưa đăng nhập hoặc phiên đã hết hạn');
    }

    const user = await this.resolveActiveUser(taiKhoanId);
    if (!user) {
      throw new UnauthorizedException('Chưa đăng nhập hoặc phiên đã hết hạn');
    }

    request.user = user;
    return true;
  }

  private async resolveActiveUser(taiKhoanId: number): Promise<AuthUser | null> {
    const useCache = !process.env.VITEST;
    const now = Date.now();

    if (useCache) {
      const cached = this.cache.get(taiKhoanId);
      if (cached && cached.expiresAt > now) {
        return cached.user;
      }
      const pending = this.inFlight.get(taiKhoanId);
      if (pending) return pending;
    }

    const lookup = this.prisma.taiKhoan
      .findUnique({
        where: { id: taiKhoanId },
        select: { id: true, trangThai: true, vaiTro: { select: { ma: true } } },
      })
      .then((taiKhoan): AuthUser | null => {
        if (taiKhoan?.trangThai !== TrangThaiTaiKhoan.HOAT_DONG) {
          this.cache.delete(taiKhoanId);
          return null;
        }
        const user: AuthUser = {
          id: taiKhoan.id,
          vaiTro: taiKhoan.vaiTro.ma as VaiTro,
        };
        if (useCache) {
          if (this.cache.size >= AUTH_CACHE_MAX_SIZE) {
            this.cache.clear();
          }
          this.cache.set(taiKhoanId, {
            user,
            expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
          });
        }
        return user;
      })
      .finally(() => {
        this.inFlight.delete(taiKhoanId);
      });

    if (useCache) {
      this.inFlight.set(taiKhoanId, lookup);
    }
    return lookup;
  }
}
