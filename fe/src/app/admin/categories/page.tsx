"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  TrangThaiMonHoc,
  VaiTro,
  type SubjectDto,
} from "@/api/generated/model";
import { useSubjectsFindAll } from "@/api/generated/peasyApi";
import { ResultDialog } from "@/components/admin/account-dialogs";
import { SubjectDialog } from "@/components/admin/category-dialog";
import { RoleGuard } from "@/components/auth/role-guard";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  ALL_CAP_HOC,
  CAP_HOC_LABEL,
  NHOM_MON_LABEL,
  TRANG_THAI_MON_HOC_LABEL,
} from "@/lib/auth-labels";

type Dialog =
  | { type: "edit"; subject?: SubjectDto }
  | { type: "result"; message: string }
  | null;

const REFERENCE_AREAS = [
  "Bình Thạnh",
  "Phú Nhuận",
  "Gò Vấp",
  "Thủ Đức",
  "Quận 3",
  "Tân Bình",
  "Học trực tuyến (Online)",
];

function CategoriesContent() {
  const {
    data: subjects = [],
    isPending,
    isError,
    error,
  } = useSubjectsFindAll();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Danh mục dùng chung"
        description="Môn học, cấp học và khu vực áp dụng thống nhất khi tiếp nhận yêu cầu và ghép gia sư"
        actions={
          <Button onClick={() => setDialog({ type: "edit" })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm môn học
          </Button>
        }
      />

      {isError && (
        <Notice tone="error">
          {extractApiError(error, "Không thể tải danh sách môn học.").message}
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Cột Môn học */}
        <section className="flex min-w-0 flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Danh sách môn học ({subjects.length})
            </h2>
          </div>

          {isPending ? (
            <LoadingSkeleton variant="table-row" count={5} />
          ) : subjects.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#52677d]">
              Chưa có môn học nào trong danh mục.
            </p>
          ) : (
            <ul className="w-full divide-y divide-[#e3e8f0]">
              {subjects.map((s) => {
                const isActive = s.trangThai === TrangThaiMonHoc.DANG_SU_DUNG;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setDialog({ type: "edit", subject: s })}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] px-2 py-3 text-left hover:bg-[#f5f8fa] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm ${
                            isActive
                              ? "text-[#172b4d]"
                              : "text-[#52677d] line-through"
                          }`}
                        >
                          <span className="mr-2 font-semibold tabular-nums text-[#116f7c]">
                            {s.ma}
                          </span>
                          <span className="font-semibold">{s.tenMon}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-[#52677d]">
                          {NHOM_MON_LABEL[s.nhomMon]} —{" "}
                          {s.capHoc.map((c) => CAP_HOC_LABEL[c]).join(", ")}
                        </p>
                      </div>
                      <Badge variant={isActive ? "success" : "warning"}>
                        {TRANG_THAI_MON_HOC_LABEL[s.trangThai]}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Cột Cấp học & Khu vực tham chiếu */}
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Cấp học chuẩn hóa
            </h2>
            <ul className="divide-y divide-[#e3e8f0] text-sm">
              {ALL_CAP_HOC.map((level) => (
                <li
                  key={level}
                  className="flex items-center justify-between py-2.5 text-[#33465c]"
                >
                  <span>{CAP_HOC_LABEL[level]}</span>
                  <Badge variant="info">Chuẩn hệ thống</Badge>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Khu vực phục vụ tham chiếu
            </h2>
            <div className="flex flex-wrap gap-2">
              {REFERENCE_AREAS.map((area) => (
                <Badge key={area} variant="neutral">
                  {area}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-[#52677d]">
              Dùng để đối chiếu khu vực nhận lớp tại nhà của gia sư với địa chỉ học viên.
            </p>
          </section>
        </div>
      </div>

      <Notice title="Quy tắc Thông tư 29/2024/TT-BGDĐT">
        Cấp Tiểu học chỉ cho phép gắn với nhóm môn Năng khiếu & Kỹ năng. Chỉnh sửa danh mục không làm thay đổi dữ liệu các lớp đã mở.
      </Notice>

      {dialog?.type === "edit" && (
        <SubjectDialog
          key={dialog.subject?.id ?? "new-subject"}
          subject={dialog.subject}
          onClose={close}
          onDone={(message) => setDialog({ type: "result", message })}
        />
      )}
      {dialog?.type === "result" && (
        <ResultDialog message={dialog.message} onClose={close} />
      )}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <RoleGuard allowedRoles={[VaiTro.QUAN_LY]}>
      <CategoriesContent />
    </RoleGuard>
  );
}
