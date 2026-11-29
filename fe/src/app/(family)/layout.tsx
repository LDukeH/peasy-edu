import React from "react";
import { FamilySidebar } from "@/components/layout/family-sidebar";
import { DashboardHeader } from "@/components/layout/dashboard-header";

export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-[#f5f8fa]">
      <FamilySidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader />
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
