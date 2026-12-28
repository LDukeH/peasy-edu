"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { VaiTro } from "@/api/generated/model";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { useAuthSession } from "@/hooks/use-auth-session";
import { homeForRole } from "@/lib/auth-labels";

export interface RoleGuardProps {
  allowedRoles: VaiTro[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { ready, verified, user } = useAuthSession();

  const isAllowed = Boolean(user && allowedRoles.includes(user.vaiTro));

  useEffect(() => {
    if (!verified) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowedRoles.includes(user.vaiTro)) {
      router.replace(homeForRole(user.vaiTro));
    }
  }, [verified, user, allowedRoles, router]);

  // Optimistic render khi đã có cachedUser + session cookie khớp vai trò;
  // /api/auth/me vẫn chạy ngầm và useEffect sẽ redirect ngay nếu phiên hết hạn hoặc lệch vai trò.
  if (!ready || !user || !isAllowed) {
    return (
      <div
        role="status"
        aria-label="Đang tải giao diện"
        className="min-h-screen w-full bg-[#f5f8fa] p-6"
      >
        <LoadingSkeleton variant="detail" className="mx-auto max-w-6xl" />
      </div>
    );
  }

  return <>{children}</>;
}
