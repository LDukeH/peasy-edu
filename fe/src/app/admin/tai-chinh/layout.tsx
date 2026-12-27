import type { ReactNode } from "react";
import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";

export const instant = false;

/** Kế toán = QUAN_LY (BE gộp vai trò Kế toán + Chủ trung tâm vào QUAN_LY). */
export default function TaiChinhLayout({ children }: { children: ReactNode }) {
  return <RoleGuard allowedRoles={[VaiTro.QUAN_LY]}>{children}</RoleGuard>;
}
