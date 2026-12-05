"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";

const NOTIFICATIONS = [
  {
    id: "1",
    title: "3 hồ sơ gia sư chờ xác minh hơn 24 giờ",
    time: "10 phút trước",
  },
  {
    id: "2",
    title: "Phụ huynh Trần Thu Hà vừa xác nhận buổi 7 (LP00816)",
    time: "35 phút trước",
  },
  {
    id: "3",
    title: "Yêu cầu mới YC01028 · Toán lớp 9 tại Bình Thạnh",
    time: "1 giờ trước",
  },
];

const ROUTE_CRUMBS: Array<{ prefix?: string; test?: RegExp; section: string; current: string }> = [
  { test: /^\/dieu-phoi\/yeu-cau\/[^/]+\/hoc-thu/, section: "Điều phối", current: "Buổi học thử" },
  { test: /^\/dieu-phoi\/yeu-cau\/[^/]+\/tao-lop/, section: "Điều phối", current: "Lớp học" },
  { prefix: "/dieu-phoi/lop", section: "Điều phối", current: "Lớp học" },
  { prefix: "/dieu-phoi/lich-hoc", section: "Điều phối", current: "Lịch học" },
  { test: /^\/dieu-phoi\/yeu-cau\/[^/]+\/ghep-gia-su/, section: "Điều phối", current: "Ghép gia sư" },
  { prefix: "/dieu-phoi/yeu-cau/tao", section: "Điều phối", current: "Tạo yêu cầu thay phụ huynh" },
  { prefix: "/dieu-phoi/yeu-cau", section: "Điều phối", current: "Yêu cầu" },
  { prefix: "/dieu-phoi/ho-so/", section: "Học viên", current: "Chi tiết học viên" },
  { prefix: "/dieu-phoi/ho-so", section: "Gia đình", current: "Hồ sơ phụ huynh và học viên" },
  { prefix: "/gia-dinh/chon-gia-su", section: "Gia đình", current: "Chọn gia sư" },
  { prefix: "/gia-dinh/yeu-cau", section: "Gia đình", current: "Yêu cầu gia sư" },
  { prefix: "/gia-su/loi-moi/chi-tiet", section: "Gia sư", current: "Chi tiết lời mời" },
  { prefix: "/gia-su/loi-moi", section: "Gia sư", current: "Lời mời nhận lớp" },
  { prefix: "/gia-su/ho-so", section: "Gia sư", current: "Hồ sơ của tôi" },
  { prefix: "/gia-su", section: "Gia sư", current: "Tổng quan" },
];

export function DashboardHeader({
  section,
  current,
}: {
  section?: string;
  current?: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const crumb = ROUTE_CRUMBS.find((c) => (c.test ? c.test.test(pathname) : pathname.startsWith(c.prefix ?? "\0")));
  section = section ?? crumb?.section ?? "Điều phối";
  current = current ?? crumb?.current ?? "Tổng quan";

  return (
    <header className="relative h-[72px] shrink-0 border-b border-[#dce4eb] bg-white px-8 flex items-center justify-between">
      <p className="text-[13px] leading-[18px] font-medium text-[#3d5266]">
        <span>{section}</span>
        <span className="mx-2">/</span>
        <span className="font-semibold text-[#172b4d]">{current}</span>
      </p>

      <div className="flex items-center gap-3">
        {pathname === "/dieu-phoi/lop" && (
          <Link href="/dieu-phoi/lop/tao" className={buttonClasses("default")}>
            + Tạo lớp
          </Link>
        )}
        {pathname === "/dieu-phoi/yeu-cau" && (
          <Link href="/dieu-phoi/yeu-cau/tao" className={buttonClasses("default")}>
            + Tạo yêu cầu
          </Link>
        )}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="cursor-pointer bg-white border border-[#d9e0e8] hover:bg-[#f5f8fa] rounded-[8px] pl-3 pr-2 py-1.5 flex items-center gap-2 transition-colors"
        >
          <span className="text-xs leading-[18px] text-[#172b4d]">
            Thông báo
          </span>
          <span className="size-5 rounded-full bg-[#116f7c] text-white text-xs font-semibold leading-[18px] flex items-center justify-center">
            {NOTIFICATIONS.length}
          </span>
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-[320px] rounded-[12px] border border-[#dce4eb] bg-white p-4 shadow-lg z-50 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#172b4d]">
                Thông báo gần đây
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-[#52677d] hover:text-[#172b4d] cursor-pointer"
              >
                Đóng
              </button>
            </div>
            <div className="divide-y divide-[#e3e8f0]">
              {NOTIFICATIONS.map((n) => (
                <div key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs font-medium text-[#172b4d] leading-[18px]">
                    {n.title}
                  </p>
                  <p className="text-[11px] text-[#52677d] mt-0.5">{n.time}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      </div>
    </header>
  );
}
