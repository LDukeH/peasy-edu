"use client";

import { useRouter } from "next/navigation";
import { YeuCauFormView } from "@/components/yeu-cau/yeu-cau-form";
import { TAI_KHOAN_GIA_DINH, taoYeuCau, useNextYeuCauMa } from "@/lib/yeu-cau/store";

export default function GiaDinhTaoYeuCauPage() {
  const router = useRouter();
  const nextCode = useNextYeuCauMa();
  return (
    <YeuCauFormView
      mode="family"
      nextCode={nextCode}
      onSubmit={(v) => {
        // → BE: POST /requests/submit
        const res = taoYeuCau({ nguon: "GIA_DINH", phuHuynhMa: TAI_KHOAN_GIA_DINH.ma, hocVien: v.hocVien, form: v.form, nguoiTao: TAI_KHOAN_GIA_DINH.ten });
        if (!res.ok) return "Không gửi được yêu cầu. Vui lòng thử lại.";
        router.push(`/gia-dinh/yeu-cau/${res.record.ma}`);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}
