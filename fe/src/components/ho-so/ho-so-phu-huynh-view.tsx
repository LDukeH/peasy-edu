"use client";

import React, { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  GraduationCap,
  Lock,
  Pencil,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  CapHoc,
  GioiTinh,
  type ParentDetailDto,
  type StudentDto,
} from "@/api/generated/model";
import {
  getParentsFindMeQueryKey,
  getStudentsFindAllQueryKey,
  getStudentsFindOneQueryKey,
  useParentsFindMe,
  useParentsUpdate,
  useStudentsCreate,
  useStudentsFindAll,
  useStudentsFindOne,
  useStudentsUpdate,
} from "@/api/generated/peasyApi";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  DateField,
  Field,
  SelectField,
  TextareaField,
} from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { ALL_CAP_HOC, CAP_HOC_LABEL, isValidEmail } from "@/lib/auth-labels";
import { KHOI_LOP_THEO_CAP } from "@/lib/subject-catalog";
import { formatNgay } from "@/lib/tai-chinh/data";
import { formatDateTimeVN } from "@/lib/utils";
import { PHONE_ERROR, isValidPhone, normalizePhone } from "@/lib/yeu-cau/data";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PH";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function useTodayIso(): string | undefined {
  return React.useSyncExternalStore(
    () => () => {},
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },
    () => undefined,
  );
}

interface ParentFormState {
  hoTen: string;
  soDienThoai: string;
  email: string;
  zalo: string;
  diaChi: string;
}

function toParentForm(p: ParentDetailDto): ParentFormState {
  return {
    hoTen: p.hoTen,
    soDienThoai: p.soDienThoai,
    email: p.email ?? "",
    zalo: p.zalo ?? "",
    diaChi: p.diaChi ?? "",
  };
}

export interface HoSoPhuHuynhViewProps {
  parent?: ParentDetailDto;
  onReload?: () => void;
}

export function HoSoPhuHuynhView({
  parent: initialParent,
  onReload,
}: HoSoPhuHuynhViewProps) {
  const queryClient = useQueryClient();
  const meQuery = useParentsFindMe({
    query: { enabled: !initialParent, retry: false },
  });
  const parent = initialParent ?? meQuery.data;

  const studentsQuery = useStudentsFindAll(
    { page: 1, pageSize: 50 },
    { query: { enabled: Boolean(parent), retry: false } },
  );

  const [addingStudent, setAddingStudent] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [studentToast, setStudentToast] = useState<string | null>(null);

  if (!parent) {
    if (meQuery.isPending) return <LoadingSkeleton variant="detail" />;
    return (
      <div className="mx-auto max-w-[1180px]">
        <ErrorState
          variant="retry"
          title="Không thể tải hồ sơ phụ huynh"
          message={
            extractApiError(meQuery.error, "Vui lòng thử lại sau.").message
          }
          onRetry={() => (onReload ? onReload() : meQuery.refetch())}
        />
      </div>
    );
  }

  const students = studentsQuery.data?.items ?? [];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Hồ sơ cá nhân"
        badge={<StatusBadge tone="info" label="Phụ huynh" />}
        actions={
          students.length > 0 ? (
            <Link
              href="/gia-dinh/ho-so/hoc-vien"
              className={buttonClasses("secondary", false, "default")}
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Hồ sơ học viên
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Cột chính: Thông tin phụ huynh + Danh sách học viên */}
        <div className="flex min-w-0 flex-col gap-6">
          <ParentInfoCard
            key={`${parent.id}-${parent.hoTen}-${parent.soDienThoai}-${parent.email ?? ""}-${parent.zalo ?? ""}-${parent.diaChi ?? ""}`}
            parent={parent}
            onSaved={async () => {
              await queryClient.invalidateQueries({
                queryKey: getParentsFindMeQueryKey(),
              });
              onReload?.();
            }}
          />

          <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e8f0] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                  Danh sách học viên
                </h2>
                <span className="rounded-full bg-[#eaf0f5] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#33465c]">
                  {students.length}
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStudentToast(null);
                  setAddingStudent(true);
                }}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Thêm học viên
              </Button>
            </header>

            <div className="flex flex-col gap-4 p-5">
              {studentToast && (
                <Notice tone="success" small>
                  {studentToast}
                </Notice>
              )}

              {studentsQuery.isPending ? (
                <LoadingSkeleton variant="table-row" count={2} />
              ) : studentsQuery.isError ? (
                <ErrorState
                  variant="retry"
                  title="Không thể tải danh sách học viên"
                  message={
                    extractApiError(
                      studentsQuery.error,
                      "Vui lòng thử lại sau.",
                    ).message
                  }
                  onRetry={() => studentsQuery.refetch()}
                />
              ) : students.length === 0 ? (
                <EmptyState
                  title="Chưa có học viên nào"
                  description="Thêm thông tin con để đăng ký tìm gia sư và theo dõi lịch học."
                  action={{
                    label: "Thêm học viên",
                    onClick: () => setAddingStudent(true),
                  }}
                />
              ) : (
                <ul className="flex flex-col gap-3">
                  {students.map((s) => (
                    <StudentListCard
                      key={s.id}
                      student={s}
                      onEdit={() => {
                        setStudentToast(null);
                        setEditingStudentId(s.id);
                      }}
                    />
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* Cột phải: Bảo mật & Quyền riêng tư PDPL bất biến */}
        <aside className="flex min-w-0 flex-col gap-6">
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
                    Số điện thoại đăng nhập
                  </dt>
                  <dd className="font-mono font-semibold text-[#172b4d]">
                    {parent.soDienThoai}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs font-medium text-[#52677d]">
                    Ngày tạo hồ sơ
                  </dt>
                  <dd className="tabular-nums text-[#172b4d]">
                    {formatDateTimeVN(parent.ngayTao)}
                  </dd>
                </div>
                {parent.kenhTiepNhan && (
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-xs font-medium text-[#52677d]">
                      Kênh tiếp nhận
                    </dt>
                    <dd className="text-[#172b4d]">{parent.kenhTiepNhan}</dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-col gap-2 border-t border-[#e3e8f0] pt-4">
                <Button variant="secondary" disabled className="w-full">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Đổi mật khẩu
                </Button>
                <p className="text-xs leading-[18px] text-[#52677d]">
                  Chức năng đổi mật khẩu trực tuyến chưa hỗ trợ. Liên hệ điều phối
                  viên nếu cần cấp lại mật khẩu.
                </p>
              </div>
            </div>
          </section>

          <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
            <header className="flex items-center gap-2 border-b border-[#e3e8f0] px-5 py-4">
              <ShieldCheck
                className="h-4.5 w-4.5 text-[#116f7c]"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Bảo vệ dữ liệu cá nhân (PDPL)
              </h2>
            </header>
            <div className="flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#52677d]">
                  Trạng thái đồng ý
                </span>
                <StatusBadge
                  tone={parent.dongYXuLyDuLieu ? "success" : "neutral"}
                  label={
                    parent.dongYXuLyDuLieu ? "Đã ghi nhận" : "Chưa ghi nhận"
                  }
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-[#52677d]">
                  Thời điểm ghi nhận
                </span>
                <span className="text-sm font-medium tabular-nums text-[#172b4d]">
                  {parent.thoiDiemGhiNhanDongY
                    ? formatDateTimeVN(parent.thoiDiemGhiNhanDongY)
                    : "—"}
                </span>
              </div>
              <p className="rounded-[8px] border border-[#e3e8f0] bg-[#f8fafc] px-3 py-2.5 text-xs leading-[18px] text-[#52677d]">
                Bản ghi đồng ý xử lý dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP
                được lưu bất biến và không thể tự chỉnh sửa.
              </p>
            </div>
          </section>
        </aside>
      </div>

      {addingStudent && (
        <ThemHocVienModal
          phuHuynhId={parent.id}
          onClose={() => setAddingStudent(false)}
          onCreated={async (ten) => {
            setAddingStudent(false);
            setStudentToast(`Đã thêm hồ sơ học viên ${ten}.`);
            await queryClient.invalidateQueries({
              queryKey: getStudentsFindAllQueryKey(),
            });
          }}
        />
      )}

      {editingStudentId !== null && (
        <SuaHocVienModal
          studentId={editingStudentId}
          onClose={() => setEditingStudentId(null)}
          onSaved={async (ten) => {
            const id = editingStudentId;
            setEditingStudentId(null);
            setStudentToast(`Đã cập nhật thông tin học viên ${ten}.`);
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: getStudentsFindAllQueryKey(),
              }),
              queryClient.invalidateQueries({
                queryKey: getStudentsFindOneQueryKey(id),
              }),
            ]);
          }}
        />
      )}
    </div>
  );
}

/* ------------------------ Thông tin phụ huynh ------------------------ */

function ParentInfoCard({
  parent,
  onSaved,
}: {
  parent: ParentDetailDto;
  onSaved: () => Promise<void>;
}) {
  const updateMutation = useParentsUpdate();
  const [form, setForm] = useState<ParentFormState>(() => toParentForm(parent));
  const [errors, setErrors] = useState<Partial<Record<keyof ParentFormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const initial = useMemo(() => toParentForm(parent), [parent]);
  const isDirty =
    form.hoTen !== initial.hoTen ||
    form.soDienThoai !== initial.soDienThoai ||
    form.email !== initial.email ||
    form.zalo !== initial.zalo ||
    form.diaChi !== initial.diaChi;

  const setField = <K extends keyof ParentFormState>(k: K, v: ParentFormState[K]) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
    setSubmitError(null);
    setSavedMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSavedMsg(null);

    const nextErrs: Partial<Record<keyof ParentFormState, string>> = {};
    if (!form.hoTen.trim()) nextErrs.hoTen = "Nhập họ và tên phụ huynh";
    if (!isValidPhone(form.soDienThoai)) nextErrs.soDienThoai = PHONE_ERROR;
    if (form.email.trim() && !isValidEmail(form.email.trim())) {
      nextErrs.email = "Email chưa đúng định dạng";
    }
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    try {
      await updateMutation.mutateAsync({
        id: parent.id,
        data: {
          hoTen: form.hoTen.trim(),
          soDienThoai: normalizePhone(form.soDienThoai),
          email: form.email.trim() || null,
          zalo: form.zalo.trim() || null,
          diaChi: form.diaChi.trim() || null,
        },
      });
      await onSaved();
      setSavedMsg("Đã lưu thông tin phụ huynh.");
    } catch (err) {
      setSubmitError(
        extractApiError(err, "Không thể cập nhật hồ sơ phụ huynh.").message,
      );
    }
  };

  return (
    <section className="flex flex-col rounded-[12px] border border-[#dce4eb] bg-white">
      <header className="border-b border-[#e3e8f0] px-5 py-4">
        <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
          Thông tin phụ huynh
        </h2>
      </header>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-5">
        {/* Avatar */}
        <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-[#e3e8f0] bg-[#f8fafc] p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#ddf2f4] font-display text-lg font-bold text-[#116f7c]">
            {getInitials(parent.hoTen)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-base font-semibold text-[#172b4d]">
                {parent.hoTen}
              </p>
              <span className="rounded-[6px] bg-[#eaf0f5] px-2 py-0.5 font-mono text-xs font-semibold text-[#33465c]">
                {parent.ma}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Họ và tên *"
            value={form.hoTen}
            maxLength={100}
            onChange={(e) => setField("hoTen", e.target.value)}
            error={errors.hoTen}
            disabled={updateMutation.isPending}
          />
          <Field
            label="Số điện thoại *"
            type="tel"
            inputMode="tel"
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
          <Field
            label="Zalo liên hệ"
            maxLength={50}
            placeholder="Số Zalo hoặc tên hiển thị"
            value={form.zalo}
            onChange={(e) => setField("zalo", e.target.value)}
            disabled={updateMutation.isPending}
          />
        </div>

        <Field
          label="Địa chỉ liên hệ"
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

/* ------------------------ Thẻ học viên trong DS ------------------------ */

function StudentListCard({
  student,
  onEdit,
}: {
  student: StudentDto;
  onEdit: () => void;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#172b4d]">
            {student.hoTen}
          </span>
          <span className="rounded-[6px] bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#33465c] border border-[#dce4eb]">
            {student.ma}
          </span>
          <StatusBadge
            tone="neutral"
            showDot={false}
            label={`${CAP_HOC_LABEL[student.capHoc]} · ${student.khoiLop}`}
          />
        </div>
        <p className="text-xs leading-[18px] text-[#52677d]">
          Ngày sinh: <span className="tabular-nums">{formatNgay(student.ngaySinh)}</span>
          {" · "}Quan hệ: {student.quanHeVoiNguoiDaiDien}
          {student.truong ? ` · ${student.truong}` : ""}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Chỉnh sửa
        </Button>
        <Link
          href={`/gia-dinh/ho-so/hoc-vien?studentId=${student.id}`}
          className={buttonClasses("ghost", false, "sm")}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Chi tiết
        </Link>
      </div>
    </li>
  );
}

/* ------------------------ Modal Thêm học viên ------------------------ */

function ThemHocVienModal({
  phuHuynhId,
  onClose,
  onCreated,
}: {
  phuHuynhId: number;
  onClose: () => void;
  onCreated: (ten: string) => Promise<void>;
}) {
  const createMutation = useStudentsCreate();
  const todayIso = useTodayIso();
  const [hoTen, setHoTen] = useState("");
  const [ngaySinh, setNgaySinh] = useState("");
  const [gioiTinh, setGioiTinh] = useState<"" | GioiTinh>("");
  const [capHoc, setCapHoc] = useState<CapHoc>(CapHoc.THCS);
  const [khoiLop, setKhoiLop] = useState<string>(KHOI_LOP_THEO_CAP[CapHoc.THCS][0] ?? "Lớp 6");
  const [quanHe, setQuanHe] = useState("Con");
  const [truong, setTruong] = useState("");
  const [hocLuc, setHocLuc] = useState("");
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleCapHocChange = (nextCap: CapHoc) => {
    setCapHoc(nextCap);
    setKhoiLop(KHOI_LOP_THEO_CAP[nextCap][0] ?? "");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrs: Partial<Record<string, string>> = {};
    if (!hoTen.trim()) nextErrs.hoTen = "Nhập họ và tên học viên";
    if (!ngaySinh) nextErrs.ngaySinh = "Chọn ngày sinh học viên";
    else if (todayIso && ngaySinh > todayIso) {
      nextErrs.ngaySinh = "Ngày sinh không được ở tương lai";
    }
    if (!khoiLop.trim()) nextErrs.khoiLop = "Chọn khối / lớp";
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    try {
      await createMutation.mutateAsync({
        data: {
          hoTen: hoTen.trim(),
          ngaySinh,
          capHoc,
          khoiLop: khoiLop.trim(),
          quanHeVoiNguoiDaiDien: quanHe.trim() || "Con",
          phuHuynhId,
          ...(gioiTinh ? { gioiTinh } : {}),
          truong: truong.trim() || null,
          hocLuc: hocLuc.trim() || null,
        },
      });
      await onCreated(hoTen.trim());
    } catch (err) {
      setSubmitError(
        extractApiError(err, "Không thể thêm hồ sơ học viên.").message,
      );
    }
  };

  return (
    <Modal
      title="Thêm hồ sơ học viên"
      onClose={onClose}
      disableClose={createMutation.isPending}
      maxWidth="max-w-[580px]"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            variant="dialog"
            label="Họ và tên học viên *"
            placeholder="Nhập họ và tên con"
            maxLength={100}
            value={hoTen}
            onChange={(e) => {
              setHoTen(e.target.value);
              setErrors((p) => ({ ...p, hoTen: undefined }));
            }}
            error={errors.hoTen}
            disabled={createMutation.isPending}
          />
          <DateField
            variant="dialog"
            label="Ngày sinh *"
            max={todayIso}
            value={ngaySinh}
            onChange={(e) => {
              setNgaySinh(e.target.value);
              setErrors((p) => ({ ...p, ngaySinh: undefined }));
            }}
            error={errors.ngaySinh}
            disabled={createMutation.isPending}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SelectField
            variant="dialog"
            label="Cấp học *"
            value={capHoc}
            onChange={(e) => handleCapHocChange(e.target.value as CapHoc)}
            disabled={createMutation.isPending}
          >
            {ALL_CAP_HOC.map((c) => (
              <option key={c} value={c}>
                {CAP_HOC_LABEL[c]}
              </option>
            ))}
          </SelectField>

          <SelectField
            variant="dialog"
            label="Khối / lớp *"
            value={khoiLop}
            onChange={(e) => setKhoiLop(e.target.value)}
            error={errors.khoiLop}
            disabled={createMutation.isPending}
          >
            {KHOI_LOP_THEO_CAP[capHoc].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </SelectField>

          <SelectField
            variant="dialog"
            label="Giới tính"
            value={gioiTinh}
            onChange={(e) => setGioiTinh(e.target.value as "" | GioiTinh)}
            disabled={createMutation.isPending}
          >
            <option value="">Chưa chọn</option>
            <option value={GioiTinh.NAM}>Nam</option>
            <option value={GioiTinh.NU}>Nữ</option>
          </SelectField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            variant="dialog"
            label="Mối quan hệ *"
            value={quanHe}
            onChange={(e) => setQuanHe(e.target.value)}
            disabled={createMutation.isPending}
          >
            <option value="Con">Con</option>
            <option value="Cháu">Cháu</option>
            <option value="Em">Em</option>
            <option value="Người được giám hộ">Người được giám hộ</option>
          </SelectField>

          <Field
            variant="dialog"
            label="Trường đang học"
            placeholder="Ví dụ: THCS Đống Đa"
            maxLength={200}
            value={truong}
            onChange={(e) => setTruong(e.target.value)}
            disabled={createMutation.isPending}
          />
        </div>

        <TextareaField
          variant="dialog"
          label="Học lực hiện tại"
          rows={2}
          maxLength={2000}
          placeholder="Ví dụ: Điểm Toán gần nhất 7,0/10, cần củng cố hình học"
          value={hocLuc}
          onChange={(e) => setHocLuc(e.target.value)}
          disabled={createMutation.isPending}
        />

        {submitError && <ErrorState variant="inline" message={submitError} />}

        <div className="flex justify-end gap-2.5 border-t border-[#e3e8f0] pt-4">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={createMutation.isPending}
          >
            Hủy
          </Button>
          <Button type="submit" isLoading={createMutation.isPending}>
            Thêm học viên
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------ Modal Sửa học viên ------------------------ */

function SuaHocVienModal({
  studentId,
  onClose,
  onSaved,
}: {
  studentId: number;
  onClose: () => void;
  onSaved: (ten: string) => Promise<void>;
}) {
  const detailQuery = useStudentsFindOne(studentId, {
    query: { retry: false },
  });
  const updateMutation = useStudentsUpdate();

  return (
    <Modal
      title="Chỉnh sửa thông tin học viên"
      onClose={onClose}
      disableClose={updateMutation.isPending}
      maxWidth="max-w-[580px]"
    >
      {detailQuery.isPending ? (
        <LoadingSkeleton variant="text" count={5} />
      ) : detailQuery.isError || !detailQuery.data ? (
        <ErrorState
          variant="retry"
          title="Không tải được chi tiết học viên"
          message={
            extractApiError(detailQuery.error, "Vui lòng thử lại.").message
          }
          onRetry={() => detailQuery.refetch()}
        />
      ) : (
        <SuaHocVienFormBody
          key={detailQuery.data.id}
          student={detailQuery.data}
          isPending={updateMutation.isPending}
          onClose={onClose}
          onSubmit={async (payload) => {
            await updateMutation.mutateAsync({ id: studentId, data: payload });
            await onSaved(payload.hoTen ?? detailQuery.data.hoTen);
          }}
        />
      )}
    </Modal>
  );
}

function SuaHocVienFormBody({
  student,
  isPending,
  onClose,
  onSubmit,
}: {
  student: {
    hoTen: string;
    capHoc: CapHoc;
    khoiLop: string;
    truong: string | null;
    hocLuc: string | null;
    soDienThoai: string | null;
    email: string | null;
  };
  isPending: boolean;
  onClose: () => void;
  onSubmit: (data: {
    hoTen: string;
    capHoc: CapHoc;
    khoiLop: string;
    truong: string | null;
    hocLuc: string | null;
    soDienThoai: string | null;
    email: string | null;
  }) => Promise<void>;
}) {
  const [hoTen, setHoTen] = useState(student.hoTen);
  const [capHoc, setCapHoc] = useState<CapHoc>(student.capHoc);
  const [khoiLop, setKhoiLop] = useState(student.khoiLop);
  const [truong, setTruong] = useState(student.truong ?? "");
  const [hocLuc, setHocLuc] = useState(student.hocLuc ?? "");
  const [soDienThoai, setSoDienThoai] = useState(student.soDienThoai ?? "");
  const [email, setEmail] = useState(student.email ?? "");
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const khoiOptions = KHOI_LOP_THEO_CAP[capHoc];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrs: Partial<Record<string, string>> = {};
    if (!hoTen.trim()) nextErrs.hoTen = "Nhập họ và tên học viên";
    if (soDienThoai.trim() && !isValidPhone(soDienThoai)) {
      nextErrs.soDienThoai = PHONE_ERROR;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      nextErrs.email = "Email chưa đúng định dạng";
    }
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    try {
      await onSubmit({
        hoTen: hoTen.trim(),
        capHoc,
        khoiLop: khoiLop.trim(),
        truong: truong.trim() || null,
        hocLuc: hocLuc.trim() || null,
        soDienThoai: soDienThoai.trim() ? normalizePhone(soDienThoai) : null,
        email: email.trim() || null,
      });
    } catch (err) {
      setSubmitError(
        extractApiError(err, "Không thể lưu thông tin học viên.").message,
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field
        variant="dialog"
        label="Họ và tên học viên *"
        maxLength={100}
        value={hoTen}
        onChange={(e) => {
          setHoTen(e.target.value);
          setErrors((p) => ({ ...p, hoTen: undefined }));
        }}
        error={errors.hoTen}
        disabled={isPending}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          variant="dialog"
          label="Cấp học *"
          value={capHoc}
          onChange={(e) => {
            const nextCap = e.target.value as CapHoc;
            setCapHoc(nextCap);
            setKhoiLop(KHOI_LOP_THEO_CAP[nextCap][0] ?? "");
          }}
          disabled={isPending}
        >
          {ALL_CAP_HOC.map((c) => (
            <option key={c} value={c}>
              {CAP_HOC_LABEL[c]}
            </option>
          ))}
        </SelectField>

        <SelectField
          variant="dialog"
          label="Khối / lớp *"
          value={khoiOptions.includes(khoiLop) ? khoiLop : khoiOptions[0] ?? ""}
          onChange={(e) => setKhoiLop(e.target.value)}
          disabled={isPending}
        >
          {khoiOptions.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </SelectField>
      </div>

      <Field
        variant="dialog"
        label="Trường đang học"
        maxLength={200}
        value={truong}
        onChange={(e) => setTruong(e.target.value)}
        disabled={isPending}
      />

      <TextareaField
        variant="dialog"
        label="Học lực hiện tại"
        rows={2}
        maxLength={2000}
        value={hocLuc}
        onChange={(e) => setHocLuc(e.target.value)}
        disabled={isPending}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          variant="dialog"
          label="Số điện thoại học viên"
          type="tel"
          inputMode="tel"
          value={soDienThoai}
          onChange={(e) => {
            setSoDienThoai(e.target.value);
            setErrors((p) => ({ ...p, soDienThoai: undefined }));
          }}
          error={errors.soDienThoai}
          disabled={isPending}
        />
        <Field
          variant="dialog"
          label="Email học viên"
          type="email"
          maxLength={254}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((p) => ({ ...p, email: undefined }));
          }}
          error={errors.email}
          disabled={isPending}
        />
      </div>

      {submitError && <ErrorState variant="inline" message={submitError} />}

      <div className="flex justify-end gap-2.5 border-t border-[#e3e8f0] pt-4">
        <Button variant="secondary" onClick={onClose} disabled={isPending}>
          Hủy
        </Button>
        <Button type="submit" isLoading={isPending}>
          Lưu thay đổi
        </Button>
      </div>
    </form>
  );
}
