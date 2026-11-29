import React from "react";
import { TutorSidebar } from "@/components/layout/tutor-sidebar";
import { DashboardHeader } from "@/components/layout/dashboard-header";

export default function TutorPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full bg-[#f5f8fa]">
      <TutorSidebar />

      <div className="flex flex-1 flex-col min-w-0">
        <DashboardHeader />
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
