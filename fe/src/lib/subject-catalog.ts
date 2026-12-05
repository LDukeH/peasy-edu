"use client";

import { useMemo } from "react";
import {
  CapHoc,
  NhomMon,
  TrangThaiMonHoc,
} from "@/api/generated/model";
import { useSubjectsFindAll } from "@/api/generated/peasyApi";

export interface CatalogSubject {
  id: number;
  ma: string;
  tenMon: string;
  nhomMon: NhomMon;
  capHocApDung: CapHoc[];
}

/** Danh mục môn học dự phòng khi offline/MSW chưa có dữ liệu — tuân thủ chặt Thông tư 29/2024/TT-BGDĐT */
export const FALLBACK_SUBJECTS: CatalogSubject[] = [
  {
    id: 1,
    ma: "TOAN",
    tenMon: "Toán",
    nhomMon: NhomMon.VAN_HOA,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT, CapHoc.DAI_HOC],
  },
  {
    id: 2,
    ma: "NGU_VAN",
    tenMon: "Ngữ văn",
    nhomMon: NhomMon.VAN_HOA,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT],
  },
  {
    id: 3,
    ma: "VAT_LY",
    tenMon: "Vật lý",
    nhomMon: NhomMon.VAN_HOA,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT, CapHoc.DAI_HOC],
  },
  {
    id: 4,
    ma: "HOA_HOC",
    tenMon: "Hóa học",
    nhomMon: NhomMon.VAN_HOA,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT, CapHoc.DAI_HOC],
  },
  {
    id: 5,
    ma: "SINH_HOC",
    tenMon: "Sinh học",
    nhomMon: NhomMon.VAN_HOA,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT],
  },
  {
    id: 6,
    ma: "TIENG_ANH",
    tenMon: "Tiếng Anh giao tiếp & Học thuật",
    nhomMon: NhomMon.NGOAI_NGU,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT, CapHoc.DAI_HOC, CapHoc.NGUOI_DI_LAM],
  },
  {
    id: 7,
    ma: "IELTS",
    tenMon: "Luyện thi IELTS",
    nhomMon: NhomMon.LUYEN_THI,
    capHocApDung: [CapHoc.THCS, CapHoc.THPT, CapHoc.DAI_HOC, CapHoc.NGUOI_DI_LAM],
  },
  {
    id: 8,
    ma: "CO_VUA",
    tenMon: "Cờ vua & Tư duy",
    nhomMon: NhomMon.NANG_KHIEU_KY_NANG,
    capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS],
  },
  {
    id: 9,
    ma: "MY_THUAT",
    tenMon: "Vẽ mỹ thuật sáng tạo",
    nhomMon: NhomMon.NANG_KHIEU_KY_NANG,
    capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS],
  },
  {
    id: 10,
    ma: "KY_NANG_TU_HOC",
    tenMon: "Kỹ năng tự học & Đọc hiểu",
    nhomMon: NhomMon.NANG_KHIEU_KY_NANG,
    capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS],
  },
];

export const KHOI_LOP_THEO_CAP: Record<CapHoc, string[]> = {
  [CapHoc.TIEU_HOC]: ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5"],
  [CapHoc.THCS]: ["Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9"],
  [CapHoc.THPT]: ["Lớp 10", "Lớp 11", "Lớp 12"],
  [CapHoc.DAI_HOC]: ["Năm 1", "Năm 2", "Năm 3", "Năm 4"],
  [CapHoc.NGUOI_DI_LAM]: ["Người đi làm"],
};

export function filterSubjectsByCapHoc(
  subjects: CatalogSubject[],
  capHoc: CapHoc,
): CatalogSubject[] {
  return subjects.filter((s) => {
    if (!s.capHocApDung.includes(capHoc)) return false;
    if (capHoc === CapHoc.TIEU_HOC && s.nhomMon !== NhomMon.NANG_KHIEU_KY_NANG) {
      return false;
    }
    return true;
  });
}

export function useActiveSubjectCatalog(): {
  subjects: CatalogSubject[];
  isLoading: boolean;
} {
  const { data, isLoading } = useSubjectsFindAll({
    trangThai: TrangThaiMonHoc.DANG_SU_DUNG,
  });

  const subjects = useMemo(() => {
    if (Array.isArray(data) && data.length > 0) {
      return data.map((s) => ({
        id: s.id,
        ma: s.ma,
        tenMon: s.tenMon,
        nhomMon: s.nhomMon,
        capHocApDung: s.capHoc,
      }));
    }
    return FALLBACK_SUBJECTS;
  }, [data]);

  return { subjects, isLoading };
}
