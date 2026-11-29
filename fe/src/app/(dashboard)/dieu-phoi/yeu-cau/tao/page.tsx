"use client";

import { useRouter } from "next/navigation";
import { YeuCauFormView } from "@/components/yeu-cau/yeu-cau-form";
import { DIEU_PHOI_HIEN_TAI, taoYeuCau, useNextYeuCauMa } from "@/lib/yeu-cau/store";

export default function DieuPhoiTaoYeuCauPage() {
  const router = useRouter();
  const nextCode = useNextYeuCauMa();
  return (
    <YeuCauFormView
      mode="dieu-phoi"
      nextCode={nextCode}
      onSubmit={(v) => {
        // → BE: POST /requests (kèm POST /parents nếu là phụ huynh mới)
        const res = taoYeuCau({
          nguon: "DIEU_PHOI",
          phuHuynhMa: v.phuHuynhMa ?? undefined,
          phuHuynhMoi: v.phuHuynhMoi,
          hocVien: v.hocVien,
          kenh: v.kenh,
          form: v.form,
          nguoiTao: DIEU_PHOI_HIEN_TAI.ten,
        });
        if (!res.ok) return res.error === "TRUNG_SDT" ? `Số điện thoại đã có hồ sơ ${res.existing.ma}.` : "Không tìm thấy phụ huynh đã chọn.";
        router.push(`/dieu-phoi/yeu-cau/${res.record.ma}`);
      }}
    />
  );
}
