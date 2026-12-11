"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/lop/ui";
import { useLopApiList } from "@/lib/lop/api";
import { useLopState } from "@/lib/lop/store";
import { useRequestsApiList } from "@/lib/yeu-cau/api";
import { TRANG_THAI_YEU_CAU_LABEL } from "@/lib/yeu-cau/data";
import { isMockingEnabled } from "@/mocks/init";

/** Điều phối · Chọn yêu cầu để tạo lớp (nút "+ Tạo lớp"): lớp luôn được tạo từ yêu cầu đã học thử. */
export function ChonYeuCauTaoLop() {
  const { yeuCau } = useRequestsApiList({ isStaff: true });
  const { lop: apiLop } = useLopApiList();
  const { hocThu, lop: mockLop } = useLopState();
  const lop = isMockingEnabled ? mockLop : apiLop;

  const dong = yeuCau
    .filter(
      (y) =>
        y.trangThai === "DANG_HOC_THU" ||
        (isMockingEnabled && hocThu.some((h) => h.yeuCauMa === y.ma)) ||
        (!isMockingEnabled && lop.some((l) => l.nguonYeuCau === y.ma)),
    )
    .map((y) => {
      const h = isMockingEnabled ? hocThu.find((x) => x.yeuCauMa === y.ma) : undefined;
      const l = lop.find((x) => x.nguonYeuCau === y.ma);
      const href =
        l && l.trangThai === "DANG_HOC"
          ? `/dieu-phoi/lop/${l.ma}`
          : l || h?.ketQua?.ketQua === "DAT"
            ? `/dieu-phoi/yeu-cau/${y.ma}/tao-lop`
            : `/dieu-phoi/yeu-cau/${y.ma}/hoc-thu`;
      const nhan =
        l && l.trangThai === "DANG_HOC"
          ? `Xem lớp ${l.ma}`
          : l && l.trangThai === "HOC_THU"
            ? "Ghi nhận kết quả học thử"
            : h?.ketQua?.ketQua === "DAT"
              ? "Tạo lớp"
              : h
                ? "Ghi nhận kết quả học thử"
                : "Lên lịch học thử";
      return { y, href, nhan };
    });

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5">
      <h1 className="text-[28px] font-semibold leading-[40px] text-[#172b4d]">Tạo lớp từ yêu cầu</h1>
      <p className="text-sm text-[#52677d]">Lớp chính thức chỉ mở sau khi học thử đạt. Chọn một yêu cầu để tiếp tục.</p>
      <Card>
        {dong.length === 0 ? (
          <p className="text-sm text-[#52677d]">Chưa có yêu cầu nào ở bước học thử.</p>
        ) : (
          <ul className="divide-y divide-[#eaf0f5]">
            {dong.map(({ y, href, nhan }) => (
              <li key={y.ma} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="text-sm">
                  <p className="font-semibold text-[#172b4d]">{y.ma} · {y.hocVien}</p>
                  <p className="text-xs text-[#52677d]">{y.mon} lớp {y.lop} · {y.phuHuynh} · {TRANG_THAI_YEU_CAU_LABEL[y.trangThai]}</p>
                </div>
                <Link href={href} className={buttonClasses("outline", false, "sm")}>{nhan}</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
