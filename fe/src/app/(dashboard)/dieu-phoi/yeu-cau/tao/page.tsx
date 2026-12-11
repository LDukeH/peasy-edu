"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { HinhThucHoc } from "@/api/generated/model";
import {
  getParentsFindAllQueryKey,
  getRequestsFindAllQueryKey,
  getStudentsFindAllQueryKey,
  parentsFindOne,
  useParentsCreate,
  useRequestsCreate,
  useStudentsCreate,
} from "@/api/generated/peasyApi";
import { YeuCauFormView } from "@/components/yeu-cau/yeu-cau-form";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import {
  findSubjectIdByName,
  inferCapHoc,
  parseKhungGioToDto,
  toApiPhone,
  useHoSoApiList,
  useSubjectsCatalog,
} from "@/lib/yeu-cau/api";
import {
  DIEU_PHOI_HIEN_TAI,
  taoYeuCau,
  tenNganTuHoTen,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

export default function DieuPhoiTaoYeuCauPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const { hoSo } = useHoSoApiList();
  const { subjects } = useSubjectsCatalog();
  const createParent = useParentsCreate();
  const createStudent = useStudentsCreate();
  const createRequest = useRequestsCreate();

  return (
    <YeuCauFormView
      mode="dieu-phoi"
      onSubmit={async (v) => {
        if (!isMockingEnabled) {
          const monHocId = v.form.monHocId ?? findSubjectIdByName(subjects, v.form.mon);
          if (!monHocId) return "Không tìm thấy môn học trong danh mục hệ thống.";
          try {
            let parentId: number;
            let nguoiThanhToanId: number | null = null;
            let studentId: number | undefined;

            if (v.phuHuynhMoi) {
              const p = await createParent.mutateAsync({
                data: {
                  hoTen: v.phuHuynhMoi.hoTen.trim(),
                  soDienThoai: toApiPhone(v.phuHuynhMoi.soDienThoai),
                  dongYXuLyDuLieu: true,
                  email: v.phuHuynhMoi.email.trim() || null,
                  diaChi: v.form.khuVuc.trim() || null,
                  kenhTiepNhan: v.kenh ?? "Hotline",
                },
              });
              parentId = p.id;
              nguoiThanhToanId = p.nguoiThanhToanId;
            } else {
              const found = hoSo.find((h) => h.ma === v.phuHuynhMa);
              if (!found?.parentId) return "Không tìm thấy phụ huynh đã chọn trong hệ thống.";
              parentId = found.parentId;
              const detail = await parentsFindOne(parentId);
              nguoiThanhToanId = detail.nguoiThanhToanId;
              const normalizeName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
              const targetName = normalizeName(v.hocVien);
              const matchedStudent = found.students?.find((st) => normalizeName(st.hoTen) === targetName);
              studentId = matchedStudent?.id;
            }

            if (!nguoiThanhToanId) {
              return "Hồ sơ phụ huynh chưa có mã người thanh toán hợp lệ.";
            }

            const capHoc = v.form.capHoc ?? inferCapHoc(v.form.lop);

            if (!studentId) {
              const st = await createStudent.mutateAsync({
                data: {
                  hoTen: v.hocVien.trim(),
                  ngaySinh: "2012-09-01",
                  capHoc,
                  khoiLop: v.form.lop,
                  quanHeVoiNguoiDaiDien: "Con",
                  phuHuynhId: parentId,
                  truong: v.form.truong.trim() || null,
                  hocLuc: v.form.mucHienTai.trim() || null,
                },
              });
              studentId = st.id;
            }

            const hinhThuc = v.form.hinhThuc === "ONLINE" ? HinhThucHoc.ONLINE : HinhThucHoc.TAI_NHA;
            const diaChi =
              v.form.diaChi.trim() && v.form.khuVuc.trim()
                ? `${v.form.diaChi.trim()}, ${v.form.khuVuc.trim()}`
                : v.form.diaChi.trim() || v.form.khuVuc.trim() || null;
            const khungGioMongMuon =
              v.form.khungGioSlots.length > 0
                ? v.form.khungGioSlots
                : parseKhungGioToDto(v.form.khungGio);

            const created = await createRequest.mutateAsync({
              data: {
                nguoiThanhToanId,
                hocVienIds: [studentId],
                kenhTiepNhan: v.kenh || "Hotline",
                nhuCau: {
                  monHocId,
                  capHoc,
                  khoiLop: v.form.lop,
                  mucTieu: v.form.mucTieu.trim(),
                  hinhThuc,
                  soBuoiMoiTuan: v.form.soBuoiMoiTuan,
                  thoiLuongPhut: v.form.thoiLuongPhut,
                  khungGioMongMuon,
                  hocLucHienTai: v.form.mucHienTai.trim() || null,
                  ...(v.form.tieuChiGiaSu.trim() ? { tieuChiGiaSu: v.form.tieuChiGiaSu.trim() } : {}),
                  nganSachMoiBuoi: v.form.nganSachMoiBuoi,
                  ngayMuonBatDau: v.form.batDau || null,
                  diaChi: hinhThuc === HinhThucHoc.TAI_NHA ? (diaChi ?? "TP.HCM") : null,
                },
              },
            });

            await Promise.all([
              queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
              queryClient.invalidateQueries({ queryKey: getParentsFindAllQueryKey() }),
              queryClient.invalidateQueries({ queryKey: getStudentsFindAllQueryKey() }),
            ]);
            router.push(`/dieu-phoi/yeu-cau/${created.ma}`);
            return;
          } catch (error) {
            return extractApiError(error, "Không thể tạo yêu cầu tìm gia sư.").message;
          }
        }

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
