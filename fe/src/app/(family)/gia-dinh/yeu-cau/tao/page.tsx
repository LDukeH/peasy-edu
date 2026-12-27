"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { HinhThucHoc } from "@/api/generated/model";
import {
  getRequestsFindAllQueryKey,
  getStudentsFindAllQueryKey,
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
  useFamilyProfile,
  useSubjectsCatalog,
} from "@/lib/yeu-cau/api";
import { TAI_KHOAN_GIA_DINH, taoYeuCau } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

export default function GiaDinhTaoYeuCauPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const { parent, students } = useFamilyProfile();
  const { subjects } = useSubjectsCatalog();
  const createStudent = useStudentsCreate();
  const createRequest = useRequestsCreate();

  return (
    <YeuCauFormView
      mode="family"
      onSubmit={async (v) => {
        if (!isMockingEnabled) {
          if (!parent?.nguoiThanhToanId) {
            return "Không xác định được hồ sơ phụ huynh hiện tại. Vui lòng đăng nhập lại.";
          }
          const monHocId = v.form.monHocId ?? findSubjectIdByName(subjects, v.form.mon);
          if (!monHocId) return "Không tìm thấy môn học trong danh mục hệ thống.";
          try {
            const capHoc = v.form.capHoc ?? inferCapHoc(v.form.lop);
            let studentId = v.hocVienId
              ? students.find((s) => s.id === v.hocVienId)?.id
              : undefined;
            if (!studentId) {
              if (!v.hocVienNgaySinh) {
                return "Vui lòng nhập ngày sinh của học viên trước khi tạo hồ sơ.";
              }
              const st = await createStudent.mutateAsync({
                data: {
                  hoTen: v.hocVien.trim(),
                  ngaySinh: v.hocVienNgaySinh,
                  capHoc,
                  khoiLop: v.form.lop,
                  quanHeVoiNguoiDaiDien: "Con",
                  phuHuynhId: parent.id,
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
                : v.form.diaChi.trim() || v.form.khuVuc.trim() || parent.diaChi || null;
            const khungGioMongMuon =
              v.form.khungGioSlots.length > 0
                ? v.form.khungGioSlots
                : parseKhungGioToDto(v.form.khungGio);
            // ISS-023: Không truyền kenhTiepNhan khi PHU_HUYNH gửi lên POST /api/requests
            const created = await createRequest.mutateAsync({
              data: {
                nguoiThanhToanId: parent.nguoiThanhToanId,
                hocVienIds: [studentId],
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
              queryClient.invalidateQueries({ queryKey: getStudentsFindAllQueryKey() }),
            ]);
            router.push(`/gia-dinh/yeu-cau/${created.ma}?submitted=1`);
            window.scrollTo({ top: 0 });
            return;
          } catch (error) {
            return extractApiError(error, "Không gửi được yêu cầu. Vui lòng thử lại.").message;
          }
        }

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
