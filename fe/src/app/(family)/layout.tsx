import React from "react";
import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";
import { PortalShell } from "@/components/layout/app-sidebar";

export const instant = false;

export default function FamilyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={[VaiTro.PHU_HUYNH]}>
      <PortalShell portal="family">{children}</PortalShell>
    </RoleGuard>
  );
}
