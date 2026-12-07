"use client";

import type { ReactNode } from "react";
import { PortalShell } from "@/components/layout/app-sidebar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PortalShell portal="admin">{children}</PortalShell>;
}
