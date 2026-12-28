"use client";

import React, { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Lock, Users } from "lucide-react";
import {
  CapHoc,
  type ParentDetailDto,
  type StudentDetailDto,
} from "@/api/generated/model";
import {
  getStudentsFindAllQueryKey,
  getStudentsFindOneQueryKey,
  useParentsFindMe,
  useStudentsFindAll,
  useStudentsFindOne,
  useStudentsUpdate,
} from "@/api/generated/peasyApi";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { ALL_CAP_HOC, CAP_HOC_LABEL, isValidEmail } from "@/lib/auth-labels";
import { KHOI_LOP_THEO_CAP } from "@/lib/subject-catalog";
import { formatNgay } from "@/lib/tai-chinh/data";
import { cn } from "@/lib/utils";
import { PHONE_ERROR, isValidPhone, normalizePhone } from "@/lib/yeu-cau/data";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HV";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function formatGioiTinh(value: StudentDetailDto["gioiTinh"]): string {
  if (value === "NAM") return "Nam";
  if (value === "NU") return "Nữ";
  return "Chưa cập nhật";
}

interface StudentFormState {
  hoTen: string;
  capHoc: CapHoc;
  khoiLop: string;
  truong: string;
  hocLuc: string;
  soDienThoai: string;
  email: string;
  diaChi: string;
}

function toStudentForm(s: StudentDetailDto): StudentFormState {
  return {
    hoTen: s.hoTen,
    capHoc: s.capHoc,
    khoiLop: s.khoiLop,
    truong: s.truong ?? "",
    hocLuc: s.hocLuc ?? "",
    soDienThoai: s.soDienThoai ?? "",
    email: s.email ?? "",
    diaChi: s.diaChi ?? "",
  };
}

export interface HoSoHocVienViewProps {
  /** true khi /gia-dinh/ho-so nhận 404 từ GET /api/parents/me (học viên 18+ tự đại diện) */
  isSelfRepresented?: boolean;
}

export function HoSoHocVienView({
  isSelfRepresented: forcedSelf,
}: HoSoHocVienViewProps) {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { user } = useAuthSession();

  const studentsQuery = useStudentsFindAll(
    { page: 1, pageSize: 50 },
    { query: { retry: false } },
  );
  const parentMeQuery = useParentsFindMe({
    query: { enabled: !forcedSelf, retry: false },
  });

  const students = useMemo(
    () => studentsQuery.data?.items ?? [],
    [studentsQuery.data],
  );

  const paramId = Number(searchParams.get("studentId"));
  const [selectedIdState, setSelectedIdState] = useState<number | null>(null);

  const activeStudentId = useMemo(() => {
    if (students.length === 0) return null;
    if (selectedIdState && students.some((s) => s.id === selectedIdState)) {
      return selectedIdState;
    }
    if (
      Number.isInteger(paramId) &&
      paramId > 0 &&
      students.some((s) => s.id === paramId)
    ) {
      return paramId;
    }
    return students[0]!.id;
  }, [students, selectedIdState, paramId]);

  const detailQuery = useStudentsFindOne(activeStudentId ?? 0, {
    query: { enabled: activeStudentId !== null, retry: false },
  });

  const parent: ParentDetailDto | undefined = parentMeQuery.data;
  const parentNotFound =
    forcedSelf ||
    (parentMeQuery.isError &&
      extractApiError(parentMeQuery.error).statusCode === 404);

  if (studentsQuery.isPending) return <LoadingSkeleton variant="detail" />;
  if (studentsQuery.isError) {
    return (
      <div className="mx-auto max-w-[1180px]">
        <ErrorState
          variant="retry"
          title="Không thể tải hồ sơ học viên"
          message={
            extractApiError(studentsQuery.error, "Vui lòng thử lại sau.")
              .message
          }
          onRetry={() => studentsQuery.refetch()}
        />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
        {!parentNotFound && (
          <Link
            href="/gia-dinh/ho-so"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#52677d] hover:text-[#116f7c]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Về hồ sơ phụ huynh
          </Link>
        )}
        <PageHeader title="Hồ sơ học viên" />
        <EmptyState
          title="Chưa có hồ sơ học viên"
          description="Thêm học viên trong mục Hồ sơ phụ huynh để theo dõi thông tin học tập."
          action={
            !parentNotFound
              ? { label: "Về hồ sơ phụ huynh", href: "/gia-dinh/ho-so" }
              : undefined
          }
        />
      </div>
    );
  }

  const student = detailQuery.data;
  const isSelfStudent =
    parentNotFound || (student ? student.phuHuynhId === null : false);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {!isSelfStudent && (
        <Link
          href="/gia-dinh/ho-so"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#52677d] hover:text-[#116f7c]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về hồ sơ phụ huynh
        </Link>
      )}

      <PageHeader
        title={isSelfStudent ? "Hồ sơ cá nhân" : "Hồ sơ học viên"}
        badge={
          <StatusBadge
            tone="trial"
            label={isSelfStudent ? "Học viên tự đại diện" : "Học viên"}
          />
        }
      />

      {students.length > 1 && (
        <div
          role="tablist"
          aria-label="Chọn học viên"
          className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white p-3"
        >
          {students.map((s) => {
            const active = s.id === activeStudentId;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedIdState(s.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#eef8f9] text-[#116f7c] ring-1 ring-inset ring-[#116f7c]/30"
                    : "text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d]",
                )}
              >
                <span>{s.hoTen}</span>
                <span className="font-mono text-xs opacity-80">{s.ma}</span>
              </button>
            );
          })}
        </div>
      )}

      {detailQuery.isPending ? (
        <LoadingSkeleton variant="detail" />
      ) : detailQuery.isError || !student ? (
        <ErrorState
          variant="retry"
          title="Không thể tải chi tiết học viên"
          message={
            extractApiError(detailQuery.error, "Vui lòng thử lại sau.").message
          }
          onRetry={() => detailQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
          <StudentProfileFormCard
            key={`${student.id}-${student.hoTen}-${student.capHoc}-${student.khoiLop}-${student.truong ?? ""}-${student.hocLuc ?? ""}-${student.soDienThoai ?? ""}-${student.email ?? ""}-${student.diaChi ?? ""}`}
            student={student}
            onSaved={async () => {
              await Promise.all([
                queryClient.invalidateQueries({
                  queryKey: getStudentsFindAllQueryKey(),
                }),
                queryClient.invalidateQueries({
                  queryKey: getStudentsFindOneQueryKey(student.id),
                }),
              ]);
            }}
          />

          <aside className="flex min-w-0 flex-col gap-6">
            {/* Card Liên kết gia đình (chỉ đọc) */}
            <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
              <header className="flex items-center gap-2 border-b border-[#e3e8f0] px-5 py-4">
                <Users className="h-4.5 w-4.5 text-[#116f7c]" aria-hidden="true" />
                <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                  Liên kết gia đình
                </h2>
              </header>
              <div className="flex flex-col gap-3.5 p-5 text-sm">
                {isSelfStudent || !parent ? (
                  <>
                    <div>
                      <StatusBadge tone="info" label="Tự đại diện (18+)" />
                    </div>
                    <p className="text-xs leading-[18px] text-[#52677d]">
                      Học viên tự đại diện quản lý trực tiếp yêu cầu tìm gia sư,
                      lịch học và học phí của bản thân.
                    </p>
                  </>
                ) : (
                  <>
                    <dl className="flex flex-col gap-3">
                      <div className="flex flex-col gap-0.5">
                        <dt className="text-xs font-medium text-[#52677d]">
                          Phụ huynh đại diện
                        </dt>
                        <dd className="font-semibold text-[#172b4d]">
                          {parent.hoTen}
                          <span className="ml-2 font-mono text-xs font-normal text-[#52677d]">
                            {parent.ma}
                          </span>
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <dt className="text-xs font-medium text-[#52677d]">
                          Mối quan hệ
                        </dt>
                        <dd className="text-[#172b4d]">
                          {student.quanHeVoiNguoiDaiDien}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <dt className="text-xs font-medium text-[#52677d]">
                          Số điện thoại phụ huynh
                        </dt>
                        <dd className="font-mono text-[#172b4d]">
                          {parent.soDienThoai}
                        </dd>
                      </div>
                      {parent.email && (
                        <div className="flex flex-col gap-0.5">
                          <dt className="text-xs font-medium text-[#52677d]">
                            Email phụ huynh
                          </dt>
                          <dd className="break-all text-[#172b4d]">
                            {parent.email}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <p className="rounded-[8px] border border-[#e3e8f0] bg-[#f8fafc] px-3 py-2 text-xs leading-[18px] text-[#52677d]">
                      Thông tin liên kết gia đình chỉ đọc tại đây. Cập nhật thông
                      tin phụ huynh tại trang Hồ sơ phụ huynh.
                    </p>
                    <Link
                      href="/gia-dinh/ho-so"
                      className={cn(buttonClasses("secondary", false, "sm"), "w-full")}
                    >
                      Mở hồ sơ phụ huynh
                    </Link>
                  </>
                )}
              </div>
            </section>

            {/* Card Bảo mật tài khoản */}
            <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
              <header className="border-b border-[#e3e8f0] px-5 py-4">
                <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                  Bảo mật tài khoản
                </h2>
              </header>
              <div className="flex flex-col gap-4 p-5">
                <dl className="flex flex-col gap-3 text-sm">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-xs font-medium text-[#52677d]">
                      Tài khoản đăng nhập
                    </dt>
                    <dd className="font-mono font-semibold text-[#172b4d]">
                      {user?.soDienThoai ?? student.soDienThoai ?? "—"}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2 border-t border-[#e3e8f0] pt-4">
                  <Button variant="secondary" disabled className="w-full">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Đổi mật khẩu
                  </Button>
                  <p className="text-xs leading-[18px] text-[#52677d]">
                    Chức năng đổi mật khẩu trực tuyến chưa hỗ trợ. Liên hệ điều
                    phối viên nếu cần cấp lại mật khẩu.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

/* ------------------------ Form hồ sơ học viên ------------------------ */

function StudentProfileFormCard({
  student,
  onSaved,
}: {
  student: StudentDetailDto;
  onSaved: () => Promise<void>;
}) {
  const updateMutation = useStudentsUpdate();
  const [form, setForm] = useState<StudentFormState>(() =>
    toStudentForm(student),
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof StudentFormState, string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const initial = useMemo(() => toStudentForm(student), [student]);
  const khoiOptions = KHOI_LOP_THEO_CAP[form.capHoc];

  const isDirty =
    form.hoTen !== initial.hoTen ||
    form.capHoc !== initial.capHoc ||
    form.khoiLop !== initial.khoiLop ||
    form.truong !== initial.truong ||
    form.hocLuc !== initial.hocLuc ||
    form.soDienThoai !== initial.soDienThoai ||
    form.email !== initial.email ||
    form.diaChi !== initial.diaChi;

  const setField = <K extends keyof StudentFormState>(
    k: K,
    v: StudentFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
    setSubmitError(null);
    setSavedMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSavedMsg(null);

    const nextErrs: Partial<Record<keyof StudentFormState, string>> = {};
    if (!form.hoTen.trim()) nextErrs.hoTen = "Nhập họ và tên học viên";
    if (!form.khoiLop.trim()) nextErrs.khoiLop = "Chọn khối / lớp";
    if (form.soDienThoai.trim() && !isValidPhone(form.soDienThoai)) {
      nextErrs.soDienThoai = PHONE_ERROR;
    }
    if (form.email.trim() && !isValidEmail(form.email.trim())) {
      nextErrs.email = "Email chưa đúng định dạng";
    }
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    try {
      await updateMutation.mutateAsync({
        id: student.id,
        data: {
          hoTen: form.hoTen.trim(),
          capHoc: form.capHoc,
          khoiLop: form.khoiLop.trim(),
          truong: form.truong.trim() || null,
          hocLuc: form.hocLuc.trim() || null,
          soDienThoai: form.soDienThoai.trim()
            ? normalizePhone(form.soDienThoai)
            : null,
          email: form.email.trim() || null,
          diaChi: form.diaChi.trim() || null,
        },
      });
      await onSaved();
      setSavedMsg("Đã lưu thông tin học viên.");
    } catch (err) {
      setSubmitError(
        extractApiError(err, "Không thể cập nhật thông tin học viên.").message,
      );
    }
  };

  return (
    <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
      <header className="border-b border-[#e3e8f0] px-5 py-4">
        <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
          Thông tin học tập &amp; cá nhân
        </h2>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5 p-5"
      >
        {/* Avatar */}
        <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-[#e3e8f0] bg-[#f8fafc] p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#eef2ff] font-display text-lg font-bold text-[#4338ca]">
            {getInitials(student.hoTen)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-base font-semibold text-[#172b4d]">
                {student.hoTen}
              </p>
              <span className="rounded-[6px] bg-[#eaf0f5] px-2 py-0.5 font-mono text-xs font-semibold text-[#33465c]">
                {student.ma}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Họ và tên *"
            maxLength={100}
            value={form.hoTen}
            onChange={(e) => setField("hoTen", e.target.value)}
            error={errors.hoTen}
            disabled={updateMutation.isPending}
          />
          <Field
            label="Ngày sinh"
            value={formatNgay(student.ngaySinh)}
            readOnly
            hint="Ngày sinh cố định sau khi khởi tạo hồ sơ."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SelectField
            variant="auth"
            label="Cấp học *"
            value={form.capHoc}
            onChange={(e) => {
              const nextCap = e.target.value as CapHoc;
              setForm((prev) => ({
                ...prev,
                capHoc: nextCap,
                khoiLop: KHOI_LOP_THEO_CAP[nextCap][0] ?? "",
              }));
              setSubmitError(null);
              setSavedMsg(null);
            }}
            disabled={updateMutation.isPending}
          >
            {ALL_CAP_HOC.map((c) => (
              <option key={c} value={c}>
                {CAP_HOC_LABEL[c]}
              </option>
            ))}
          </SelectField>

          <SelectField
            variant="auth"
            label="Khối / lớp *"
            value={
              khoiOptions.includes(form.khoiLop)
                ? form.khoiLop
                : khoiOptions[0] ?? ""
            }
            onChange={(e) => setField("khoiLop", e.target.value)}
            error={errors.khoiLop}
            disabled={updateMutation.isPending}
          >
            {khoiOptions.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </SelectField>

          <Field
            label="Giới tính"
            value={formatGioiTinh(student.gioiTinh)}
            readOnly
          />
        </div>

        <Field
          label="Trường đang học"
          maxLength={200}
          placeholder="Ví dụ: THCS Đống Đa"
          value={form.truong}
          onChange={(e) => setField("truong", e.target.value)}
          disabled={updateMutation.isPending}
        />

        <TextareaField
          variant="auth"
          label="Học lực hiện tại"
          rows={3}
          maxLength={2000}
          placeholder="Ghi nhận học lực hoặc lưu ý hỗ trợ học tập"
          value={form.hocLuc}
          onChange={(e) => setField("hocLuc", e.target.value)}
          disabled={updateMutation.isPending}
        />

        <div className="grid grid-cols-1 gap-4 border-t border-[#e3e8f0] pt-4 sm:grid-cols-2">
          <Field
            label="Số điện thoại"
            type="tel"
            inputMode="tel"
            placeholder="0901234567"
            value={form.soDienThoai}
            onChange={(e) => setField("soDienThoai", e.target.value)}
            error={errors.soDienThoai}
            disabled={updateMutation.isPending}
          />
          <Field
            label="Email"
            type="email"
            maxLength={254}
            placeholder="ten@email.com"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            error={errors.email}
            disabled={updateMutation.isPending}
          />
        </div>

        <Field
          label="Địa chỉ"
          maxLength={255}
          placeholder="Số nhà, tên đường, phường/xã, quận/huyện"
          value={form.diaChi}
          onChange={(e) => setField("diaChi", e.target.value)}
          disabled={updateMutation.isPending}
        />

        {savedMsg && (
          <Notice tone="success" small>
            {savedMsg}
          </Notice>
        )}
        {submitError && <ErrorState variant="inline" message={submitError} />}

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e3e8f0] pt-4">
          <Button
            variant="secondary"
            disabled={!isDirty || updateMutation.isPending}
            onClick={() => {
              setForm(initial);
              setErrors({});
              setSubmitError(null);
              setSavedMsg(null);
            }}
          >
            Khôi phục
          </Button>
          <Button
            type="submit"
            disabled={!isDirty}
            isLoading={updateMutation.isPending}
          >
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </section>
  );
}
