"use client";

import { useRouter } from "next/navigation";
import { YeuCauFormView } from "@/components/yeu-cau/yeu-cau-form";
import { useAuthSession } from "@/hooks/use-auth-session";
import { TAI_KHOAN_GIA_DINH, taoYeuCau } from "@/lib/yeu-cau/store";

export default function GiaDinhTaoYeuCauPage() {
  const router = useRouter();
  const { user } = useAuthSession();

  return (
    <YeuCauFormView
      mode="family"
      onSubmit={(v) => {
        // ISS-023: Không truyền kenhTiepNhan khi PHU_HUYNH gửi lên POST /api/requests
        const res = taoYeuCau({
          nguon: "GIA_DINH",
          phuHuynhMa: v.phuHuynhMa ?? TAI_KHOAN_GIA_DINH.ma,
          hocVien: v.hocVien,
          form: v.form,
          nguoiTao: user?.hoTen ?? TAI_KHOAN_GIA_DINH.ten,
        });
        if (!res.ok) return "Không gửi được yêu cầu. Vui lòng kiểm tra lại thông tin.";
        router.push(`/gia-dinh/yeu-cau/${res.record.ma}?submitted=1`);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}
