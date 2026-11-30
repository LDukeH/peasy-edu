"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { VaiTro } from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { homeForRole } from "@/lib/auth-labels";

export interface RoleGuardProps {
  allowedRoles: VaiTro[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { verified, user } = useAuthSession();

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

  if (!verified || !user || !isAllowed) {
    return (
      <div
        role="status"
        className="flex min-h-screen w-full items-center justify-center bg-[#f5f8fa] p-6 text-sm text-[#52677d]"
      >
        Đang kiểm tra quyền truy cập…
      </div>
    );
  }

  return <>{children}</>;
}
