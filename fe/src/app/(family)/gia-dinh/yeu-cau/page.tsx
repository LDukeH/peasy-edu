"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TRANG_THAI_DOT, TRANG_THAI_YEU_CAU_LABEL, formatBudgetRange, gopKhungGio } from "@/lib/yeu-cau/data";
import { TAI_KHOAN_GIA_DINH, useStoreReady, useYeuCauList } from "@/lib/yeu-cau/store";

export default function GiaDinhDanhSachYeuCauPage() {
  const ready = useStoreReady();
  // → BE: GET /requests?parent=me (useRequestsFindAll)
  const list = useYeuCauList().filter((r) => r.phuHuynhMa === TAI_KHOAN_GIA_DINH.ma);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">Yêu cầu tìm gia sư</h1>
        <Link href="/gia-dinh/yeu-cau/tao" className={buttonClasses("default")}>+ Tạo yêu cầu mới</Link>
      </div>

      {ready && list.length === 0 && (
        <div className="rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center text-sm text-[#52677d]">
          Gia đình chưa gửi yêu cầu nào. Bấm “Tạo yêu cầu mới” để bắt đầu.
        </div>
      )}

      <ul className="flex flex-col gap-4">
        {list.map((r) => (
          <li key={r.ma} className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-base font-semibold text-[#172b4d]">
                {r.ma} · {r.hocVien} · {r.mon} {r.lop}
              </p>
              <p className="text-sm text-[#52677d]">
                {r.form?.khungGio.length ? gopKhungGio(r.form.khungGio) : "Chưa có lịch"} · {formatBudgetRange(r.nganSachMin, r.nganSachMax)} / buổi
              </p>
              <p className="text-xs text-[#52677d]">Gửi lúc {r.guiLucText ?? r.ngayTiepNhan}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-2 text-sm text-[#33465c]">
                <span className={cn("size-2 rounded-full", TRANG_THAI_DOT[r.trangThai])} />
                {TRANG_THAI_YEU_CAU_LABEL[r.trangThai]}
              </span>
              <Link href={`/gia-dinh/yeu-cau/${r.ma}`} className={buttonClasses("outline")}>Xem yêu cầu →</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
