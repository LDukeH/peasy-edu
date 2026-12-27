"use client";

import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";
import { XuLyKhieuNaiView } from "@/components/khieu-nai/xu-ly-khieu-nai-view";

export default function AdminKhieuNaiPage() {
  return (
    <RoleGuard allowedRoles={[VaiTro.QUAN_LY, VaiTro.DIEU_PHOI]}>
      <XuLyKhieuNaiView />
    </RoleGuard>
  );
}
