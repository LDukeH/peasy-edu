"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogoPeasyEdu } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { useAuthSession, useSignOut } from "@/hooks/use-auth-session";
import { formatPhone, homeForRole, VAI_TRO_LABEL } from "@/lib/auth-labels";

export default function WelcomePage() {
  const router = useRouter();
  const { ready, user } = useAuthSession();
  const { signOut, isPending } = useSignOut();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else router.replace(homeForRole(user.vaiTro));
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div
        role="status"
        className="flex flex-1 items-center justify-center p-8 text-sm text-[#52677d]"
      >
        Đang kiểm tra phiên đăng nhập…
      </div>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="flex w-full max-w-[520px] flex-col gap-5 rounded-[12px] border border-[#dce4eb] bg-white p-8">
        <LogoPeasyEdu size="md" boxed />
        <h1 className="text-2xl font-semibold leading-8 text-[#172b4d]">
          Xin chào, {user.hoTen}
        </h1>
        <p className="text-sm leading-[22px] text-[#52677d]">
          Đăng nhập thành công với vai trò <b>{VAI_TRO_LABEL[user.vaiTro]}</b> (
          {user.soDienThoai ? formatPhone(user.soDienThoai) : user.tenDangNhap}
          ). Đang chuyển tới không gian làm việc của bạn…
        </p>
        <div>
          <Button variant="secondary" disabled={isPending} onClick={signOut}>
            {isPending ? "Đang đăng xuất…" : "Đăng xuất"}
          </Button>
        </div>
      </div>
    </main>
  );
}
