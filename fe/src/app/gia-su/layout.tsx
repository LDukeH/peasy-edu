import React from "react";
import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";
import { PortalShell } from "@/components/layout/app-sidebar";

export const instant = false;

export default function TutorPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={[VaiTro.GIA_SU]}>
      <PortalShell portal="tutor">{children}</PortalShell>
    </RoleGuard>
  );
}
