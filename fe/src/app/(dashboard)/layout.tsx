import React from "react";
import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";
import { PortalShell } from "@/components/layout/app-sidebar";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={[VaiTro.DIEU_PHOI, VaiTro.QUAN_LY]}>
      <PortalShell portal="coordinator">{children}</PortalShell>
    </RoleGuard>
  );
}
