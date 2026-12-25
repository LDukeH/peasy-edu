"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Eye, Menu, X } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { Badge } from "@/components/ui/badge";
import { useAuthSession } from "@/hooks/use-auth-session";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

function buildBreadcrumbs(pathname: string): BreadcrumbItem[] {
  // Coordinator portal
  const matchHocThu = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/hoc-thu/);
  if (matchHocThu) {
    const ma = decodeURIComponent(matchHocThu[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Buổi học thử" },
    ];
  }
  const matchTaoLop = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/tao-lop/);
  if (matchTaoLop) {
    const ma = decodeURIComponent(matchTaoLop[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Lớp học" },
    ];
  }
  const matchGhep = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/ghep-gia-su$/);
  if (matchGhep) {
    const ma = decodeURIComponent(matchGhep[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Ghép gia sư" },
    ];
  }
  if (pathname === "/dieu-phoi/yeu-cau/tao") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: "Tạo yêu cầu hộ phụ huynh" },
    ];
  }
  const matchCoordReq = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)$/);
  if (matchCoordReq) {
    const ma = decodeURIComponent(matchCoordReq[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/yeu-cau") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư" },
    ];
  }
  const matchHoSo = pathname.match(/^\/dieu-phoi\/ho-so\/([^/]+)$/);
  if (matchHoSo) {
    const ma = decodeURIComponent(matchHoSo[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Phụ huynh & học viên", href: "/dieu-phoi/ho-so" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/ho-so") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Phụ huynh & học viên" },
    ];
  }
  if (pathname.startsWith("/dieu-phoi/gia-su/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Gia sư", href: "/dieu-phoi/gia-su" },
      { label: "Chi tiết hồ sơ" },
    ];
  }
  if (pathname === "/dieu-phoi/gia-su") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Gia sư" },
    ];
  }
  if (pathname === "/dieu-phoi/lop/tao") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học", href: "/dieu-phoi/lop" },
      { label: "Tạo lớp" },
    ];
  }
  if (/^\/dieu-phoi\/lop\/[^/]+\/doi-gia-su$/.test(pathname)) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Đổi gia sư" },
    ];
  }
  const matchLop = pathname.match(/^\/dieu-phoi\/lop\/([^/]+)$/);
  if (matchLop) {
    const ma = decodeURIComponent(matchLop[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học", href: "/dieu-phoi/lop" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/lop" || pathname.startsWith("/dieu-phoi/lop/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học" },
    ];
  }
  if (pathname === "/dieu-phoi/lich-hoc" || pathname.startsWith("/dieu-phoi/lich-hoc/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lịch học" },
    ];
  }
  if (pathname === "/dieu-phoi/diem-danh" || pathname.startsWith("/dieu-phoi/diem-danh/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Điểm danh" },
    ];
  }
  if (pathname.startsWith("/dieu-phoi")) {
    return [{ label: "Điều phối" }, { label: "Tổng quan" }];
  }

  // Family portal
  if (pathname === "/gia-dinh/tim-gia-su" || pathname.startsWith("/gia-dinh/tim-gia-su/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Tìm gia sư trực tiếp" },
    ];
  }
  if (pathname === "/gia-dinh/ket-noi" || pathname.startsWith("/gia-dinh/ket-noi/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Kết nối trực tiếp" },
    ];
  }
  if (/^\/gia-dinh\/hoc-phi\/[^/]+$/.test(pathname)) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Học phí", href: "/gia-dinh/hoc-phi" },
      { label: "Chi tiết phiếu học phí" },
    ];
  }
  if (pathname === "/gia-dinh/hoc-phi") {
    return [{ label: "Gia đình", href: "/gia-dinh/yeu-cau" }, { label: "Học phí" }];
  }
  if (pathname === "/gia-dinh/bao-nghi" || pathname.startsWith("/gia-dinh/bao-nghi/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Lịch và báo nghỉ" },
    ];
  }
  if (pathname === "/gia-dinh/chon-gia-su" || pathname.startsWith("/gia-dinh/chon-gia-su/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Chọn gia sư" },
    ];
  }
  if (pathname === "/gia-dinh/yeu-cau/tao") {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: "Tạo yêu cầu" },
    ];
  }
  const matchFamReq = pathname.match(/^\/gia-dinh\/yeu-cau\/([^/]+)$/);
  if (matchFamReq) {
    const ma = decodeURIComponent(matchFamReq[1]!);
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: ma },
    ];
  }
  if (pathname === "/gia-dinh/danh-gia" || pathname.startsWith("/gia-dinh/danh-gia/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Đánh giá gia sư" },
    ];
  }
  if (pathname.startsWith("/gia-dinh")) {
    return [{ label: "Gia đình" }, { label: "Yêu cầu tìm gia sư" }];
  }

  // Admin portal
  if (/^\/admin\/tai-chinh\/phieu-hoc-phi\/[^/]+$/.test(pathname)) {
    return [
      { label: "Tài chính", href: "/admin/tai-chinh/tong-quan" },
      { label: "Phiếu học phí", href: "/admin/tai-chinh/phieu-hoc-phi" },
      { label: "Chi tiết phiếu" },
    ];
  }
  if (pathname.startsWith("/admin/tai-chinh/phieu-hoc-phi")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Phiếu học phí" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/tong-quan")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Tổng quan" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/bao-cao")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Báo cáo" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/cong-no")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Công nợ phụ huynh" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/tinh-hoc-phi")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Học phí" }];
  }
  if (/^\/admin\/tai-chinh\/thu-lao\/[^/]+$/.test(pathname)) {
    return [
      { label: "Tài chính", href: "/admin/tai-chinh/tong-quan" },
      { label: "Thù lao gia sư", href: "/admin/tai-chinh/thu-lao" },
      { label: "Chi tiết bảng" },
    ];
  }
  if (pathname.startsWith("/admin/tai-chinh/thu-lao")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Thù lao gia sư" }];
  }
  if (pathname.startsWith("/admin/accounts")) {
    return [{ label: "Quản trị hệ thống" }, { label: "Tài khoản" }];
  }
  if (pathname.startsWith("/admin/categories")) {
    return [
      { label: "Quản trị hệ thống", href: "/admin/accounts" },
      { label: "Danh mục dùng chung" },
    ];
  }
  if (pathname.startsWith("/admin/settings")) {
    return [
      { label: "Quản trị hệ thống", href: "/admin/accounts" },
      { label: "Cài đặt & phân quyền" },
    ];
  }

  // Tutor portal
  if (pathname.startsWith("/gia-su/nhan-thu-lao")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Nhận thù lao" }];
  }
  if (/^\/gia-su\/thu-lao\/[^/]+$/.test(pathname)) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Thù lao", href: "/gia-su/thu-lao" },
      { label: "Bảng kê thù lao" },
    ];
  }
  if (pathname.startsWith("/gia-su/thu-lao")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Thù lao" }];
  }
  if (pathname.startsWith("/gia-su/loi-moi/chi-tiet")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Lời mời nhận lớp", href: "/gia-su/loi-moi" },
      { label: "Chi tiết lời mời" },
    ];
  }
  if (pathname.startsWith("/gia-su/loi-moi")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Lời mời nhận lớp" },
    ];
  }
  if (pathname.startsWith("/gia-su/buoi-hoc")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Buổi học" },
    ];
  }
  if (pathname.startsWith("/gia-su/bao-nghi")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Báo nghỉ & học bù" },
    ];
  }
  if (pathname.startsWith("/gia-su/ho-so")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Hồ sơ của tôi" },
    ];
  }
  if (pathname.startsWith("/gia-su/danh-gia")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Đánh giá của tôi" }];
  }
  if (pathname.startsWith("/gia-su")) {
    return [{ label: "Cổng gia sư" }, { label: "Tổng quan" }];
  }

  return [{ label: "PeasyEdu" }];
}

export function AppHeader({
  mobileMenuOpen,
  onToggleMobileMenu,
}: {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuthSession();
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const crumbs = buildBreadcrumbs(pathname);
  const isManagerReadOnlyOnOps =
    user?.vaiTro === VaiTro.QUAN_LY && pathname.startsWith("/dieu-phoi");

  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!popoverRef.current?.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 flex print:hidden h-[64px] lg:h-[72px] shrink-0 items-center justify-between gap-3 border-b border-[#dce4eb] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#dce4eb] bg-white text-[#172b4d] hover:bg-[#f5f8fa] lg:hidden cursor-pointer"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-1.5 text-[13px] leading-[18px]">
            {crumbs.map((item, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#8594a8] select-none">
                      /
                    </span>
                  )}
                  {isLast || !item.href ? (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={
                        isLast
                          ? "truncate font-semibold text-[#172b4d]"
                          : "truncate font-medium text-[#52677d]"
                      }
                    >
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      className="truncate font-medium text-[#52677d] hover:text-[#116f7c] hover:underline underline-offset-4 transition-colors"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {isManagerReadOnlyOnOps && (
          <Badge variant="info" className="hidden sm:inline-flex">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Chế độ chỉ đọc (Quản lý)
          </Badge>
        )}

        <div ref={popoverRef} className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={notifOpen}
            aria-label="Thông báo"
            onClick={() => setNotifOpen((v) => !v)}
            className="flex h-9 items-center gap-2 rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs font-medium text-[#33465c] hover:bg-[#f5f8fa] cursor-pointer transition-colors"
          >
            <Bell className="h-4 w-4 text-[#52677d]" aria-hidden="true" />
            <span className="hidden sm:inline">Thông báo</span>
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Thông báo"
              className="absolute right-0 mt-2 w-[300px] rounded-[12px] border border-[#dce4eb] bg-white p-4 shadow-md z-50 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#172b4d]">Thông báo</p>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-[#52677d] hover:text-[#172b4d] cursor-pointer"
                >
                  Đóng
                </button>
              </div>
              <p className="py-3 text-xs leading-[18px] text-[#52677d]">
                Chưa có thông báo mới cho tài khoản của bạn.
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
