"use client";

import { useRouter } from "next/navigation";
import { YeuCauFormView } from "@/components/yeu-cau/yeu-cau-form";
import { useAuthSession } from "@/hooks/use-auth-session";
import {
  DIEU_PHOI_HIEN_TAI,
  taoYeuCau,
  tenNganTuHoTen,
} from "@/lib/yeu-cau/store";

export default function DieuPhoiTaoYeuCauPage() {
  const router = useRouter();
  const { user } = useAuthSession();

  return (
    <YeuCauFormView
      mode="dieu-phoi"
      onSubmit={(v) => {
        const creatorFullName = user?.hoTen ?? DIEU_PHOI_HIEN_TAI.ten;
        const creatorShort = tenNganTuHoTen(user?.hoTen);
        const res = taoYeuCau({
          nguon: "DIEU_PHOI",
          phuHuynhMa: v.phuHuynhMa ?? undefined,
          phuHuynhMoi: v.phuHuynhMoi,
          hocVien: v.hocVien,
          kenh: v.kenh,
          phuTrachShort: creatorShort,
          form: v.form,
          nguoiTao: creatorFullName,
        });
        if (!res.ok) {
          return res.error === "TRUNG_SDT"
            ? `Số điện thoại đã thuộc hồ sơ ${res.existing.ma} (${res.existing.hoTen})`
            : "Không tìm thấy hồ sơ phụ huynh đã chọn";
        }
        router.push(`/dieu-phoi/yeu-cau/${res.record.ma}`);
      }}
    />
  );
}
