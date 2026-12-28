"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { CapHoc, VaiTro } from "@/api/generated/model";
import {
  AvailabilityIntervalPicker,
  formatAvailabilitySummary,
  slotsToLegacyStrings,
  type KhungGioSlot,
} from "@/components/common/availability-picker";
import { ErrorState } from "@/components/common/error-state";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  DateField,
  Field,
  SelectField,
  TextareaField,
} from "@/components/ui/field";
import { MoneyText } from "@/components/ui/money-text";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { ALL_CAP_HOC, CAP_HOC_LABEL } from "@/lib/auth-labels";
import {
  KHOI_LOP_THEO_CAP,
  filterSubjectsByCapHoc,
  useActiveSubjectCatalog,
} from "@/lib/subject-catalog";
import { cn } from "@/lib/utils";
import { useFamilyProfile, useHoSoApiList } from "@/lib/yeu-cau/api";
import { PHONE_ERROR, isValidPhone } from "@/lib/yeu-cau/data";
import { isMockingEnabled } from "@/mocks/init";
import {
  KENH_TIEP_NHAN,
  TAI_KHOAN_GIA_DINH,
  fmtIsoDate,
  timHoSoTheoSdt,
  type YeuCauForm,
} from "@/lib/yeu-cau/store";
import {
  BudgetInputSection,
  FormCompletionChecklist,
  GoalPresetChips,
  KHU_VUC_OPTIONS,
  computeScheduleMetrics,
  parseAddressIntoParts,
  scrollToFirstFormError,
  type ChecklistStepItem,
} from "./yeu-cau-form-shared";

const NEW_PARENT = "__new__";
const NEW_STUDENT = "__new_student__";

type Errors = Partial<Record<string, string>>;

export interface YeuCauFormValues {
  hocVien: string;
  /** ID học viên đã tồn tại trong BE (chỉ có khi chọn từ danh sách học viên có sẵn). */
  hocVienId?: number;
  /** Ngày sinh (YYYY-MM-DD) khi tạo hồ sơ học viên mới. */
  hocVienNgaySinh?: string;
  /** Chỉ có khi mode === "dieu-phoi" (ISS-023: không gửi kenhTiepNhan từ PHU_HUYNH) */
  kenh?: string;
  form: YeuCauForm;
  phuHuynhMa: string | null;
  phuHuynhMoi?: { hoTen: string; soDienThoai: string; email: string };
}

interface Props {
  mode: "family" | "dieu-phoi";
  initialCapHoc?: CapHoc;
  initialMon?: string;
  /** Trả về chuỗi lỗi (hiển thị dưới nút gửi) hoặc không trả gì nếu thành công. */
  onSubmit: (v: YeuCauFormValues) => string | void | Promise<string | void>;
}

export function YeuCauFormView({
  mode,
  initialCapHoc,
  initialMon,
  onSubmit,
}: Props) {
  const coordinator = mode === "dieu-phoi";
  const formRef = useRef<HTMLFormElement | null>(null);

  const { user } = useAuthSession();
  const isReadOnlyManager = coordinator && user?.vaiTro === VaiTro.QUAN_LY;
  const { hoSo } = useHoSoApiList({ enabled: coordinator });
  const { parent: apiFamilyParent, students: apiFamilyStudents } =
    useFamilyProfile({ enabled: !coordinator });
  const { subjects } = useActiveSubjectCatalog();

  const familyProfile = useMemo(() => {
    if (coordinator) return undefined;
    if (!isMockingEnabled) {
      if (!apiFamilyParent) return undefined;
      return {
        ma: apiFamilyParent.ma,
        hoTen: apiFamilyParent.hoTen,
        soDienThoai: apiFamilyParent.soDienThoai,
        email: apiFamilyParent.email ?? "",
        diaChi: apiFamilyParent.diaChi ?? "",
        students: apiFamilyStudents,
        hocVien: apiFamilyStudents[0]
          ? {
              ma: apiFamilyStudents[0].ma,
              ten: apiFamilyStudents[0].hoTen,
              lop: apiFamilyStudents[0].khoiLop,
            }
          : undefined,
      };
    }
    if (user?.maDoiTuong) {
      const matched = hoSo.find((h) => h.ma === user.maDoiTuong);
      if (matched) return matched;
    }
    return hoSo.find((h) => h.ma === TAI_KHOAN_GIA_DINH.ma);
  }, [coordinator, apiFamilyParent, apiFamilyStudents, hoSo, user]);

  const [f, setF] = useState({
    phuHuynhMa: coordinator
      ? (hoSo[0]?.ma ?? NEW_PARENT)
      : (familyProfile?.ma ?? (isMockingEnabled ? TAI_KHOAN_GIA_DINH.ma : "")),
    moiHoTen: "",
    moiSdt: "",
    moiEmail: "",
    kenh: "Hotline" as string,
    studentChoice: "",
    hocVienMoi: "",
    hocVienNgaySinh: "",
    capHocOverride: null as CapHoc | null,
    lopOverride: null as string | null,
    truongOverride: null as string | null,
    monId: 0,
    mucTieu: "",
    mucHienTai: "",
    tieuChiGiaSu: "",
    hinhThuc: "TAI_NHA" as "TAI_NHA" | "ONLINE",
    khuVucOverride: null as string | null,
    diaChiOverride: null as string | null,
    batDau: "",
    khungGioSlots: [] as KhungGioSlot[],
    nganSachMoiBuoi: null as number | null,
    dongY: false, // ISS-009: Luôn mặc định chưa chọn (false)
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({
      ...prev,
      [k]: undefined,
      ...(k === "khuVucOverride" ? { khuVuc: undefined } : {}),
      ...(k === "diaChiOverride" ? { diaChi: undefined } : {}),
      ...(k === "hinhThuc" && v === "ONLINE"
        ? { khuVuc: undefined, diaChi: undefined }
        : {}),
    }));
    if (k === "hinhThuc" && v === "ONLINE") {
      setTouched((prev) => ({ ...prev, khuVuc: false, diaChi: false }));
    }
    setSubmitError("");
  };

  const handleCapHocChange = (nextCap: CapHoc) => {
    const nextKhoiList = KHOI_LOP_THEO_CAP[nextCap];
    const nextSubs = filterSubjectsByCapHoc(subjects, nextCap);
    setF((prev) => ({
      ...prev,
      capHocOverride: nextCap,
      lopOverride: nextKhoiList[0] ?? "",
      monId: nextSubs[0]?.id ?? 0,
    }));
    setErrors((prev) => ({ ...prev, capHoc: undefined, monId: undefined }));
  };

  const isNewParent = coordinator && f.phuHuynhMa === NEW_PARENT;
  const selectedParent = coordinator
    ? !isNewParent
      ? hoSo.find((h) => h.ma === f.phuHuynhMa)
      : undefined
    : familyProfile;

  const existingStudentOptions = useMemo<
    Array<{
      value: string;
      id?: number;
      label: string;
      name: string;
      capHoc?: CapHoc;
      khoiLop?: string;
      truong?: string | null;
    }>
  >(() => {
    if (!selectedParent || isNewParent) return [];
    const apiStudents =
      "students" in selectedParent ? selectedParent.students : undefined;
    if (!isMockingEnabled && apiStudents) {
      return apiStudents.map((s) => ({
        value: String(s.id),
        id: s.id,
        label: `${s.hoTen} (${s.ma} — ${s.khoiLop})`,
        name: s.hoTen,
        capHoc: s.capHoc,
        khoiLop: s.khoiLop,
        truong: s.truong,
      }));
    }
    if (selectedParent.hocVien?.ten && selectedParent.hocVien.ma !== "—") {
      return [
        {
          value: "existing",
          label: `${selectedParent.hocVien.ten} (${selectedParent.hocVien.ma} — ${selectedParent.hocVien.lop})`,
          name: selectedParent.hocVien.ten,
          khoiLop: selectedParent.hocVien.lop,
        },
      ];
    }
    return [];
  }, [selectedParent, isNewParent]);

  const effectiveStudentChoice = useMemo(() => {
    if (existingStudentOptions.length === 0) return NEW_STUDENT;
    if (f.studentChoice === NEW_STUDENT) return NEW_STUDENT;
    if (existingStudentOptions.some((o) => o.value === f.studentChoice)) {
      return f.studentChoice;
    }
    return existingStudentOptions[0]!.value;
  }, [existingStudentOptions, f.studentChoice]);

  const isCreatingNewStudent =
    isNewParent ||
    existingStudentOptions.length === 0 ||
    effectiveStudentChoice === NEW_STUDENT;

  const selectedExistingStudent = isCreatingNewStudent
    ? undefined
    : existingStudentOptions.find((o) => o.value === effectiveStudentChoice);

  const handleStudentChoiceChange = (nextVal: string) => {
    setF((prev) => ({
      ...prev,
      studentChoice: nextVal,
      ...(nextVal !== NEW_STUDENT
        ? {
            capHocOverride: null,
            lopOverride: null,
            truongOverride: null,
          }
        : {}),
    }));
    setSubmitError("");
  };

  const parsedParentAddress = useMemo(
    () =>
      !coordinator && !isMockingEnabled
        ? parseAddressIntoParts(apiFamilyParent?.diaChi)
        : { diaChi: "", khuVuc: "" },
    [apiFamilyParent?.diaChi, coordinator],
  );

  const effectiveCapHoc: CapHoc =
    f.capHocOverride ??
    initialCapHoc ??
    selectedExistingStudent?.capHoc ??
    CapHoc.THCS;

  const allowedKhoi = KHOI_LOP_THEO_CAP[effectiveCapHoc] ?? [];
  const effectiveLop =
    f.lopOverride && allowedKhoi.includes(f.lopOverride)
      ? f.lopOverride
      : !initialCapHoc &&
          selectedExistingStudent?.khoiLop &&
          allowedKhoi.includes(selectedExistingStudent.khoiLop)
        ? selectedExistingStudent.khoiLop
        : (allowedKhoi[0] ?? "Lớp 6");

  const effectiveTruong =
    f.truongOverride ?? selectedExistingStudent?.truong ?? "";
  const effectiveKhuVuc = f.khuVucOverride ?? parsedParentAddress.khuVuc;
  const effectiveDiaChi = f.diaChiOverride ?? parsedParentAddress.diaChi;

  const availableSubjects = useMemo(
    () => filterSubjectsByCapHoc(subjects, effectiveCapHoc),
    [subjects, effectiveCapHoc],
  );

  const effectiveMonId = useMemo(() => {
    if (availableSubjects.length === 0) return 0;
    if (f.monId !== 0 && availableSubjects.some((s) => s.id === f.monId)) {
      return f.monId;
    }
    if (initialMon && f.monId === 0) {
      const byName = availableSubjects.find((s) =>
        s.tenMon.toLowerCase().includes(initialMon.toLowerCase()),
      );
      if (byName) return byName.id;
    }
    return availableSubjects[0]!.id;
  }, [availableSubjects, f.monId, initialMon]);

  const resolvedStudentName = selectedExistingStudent
    ? selectedExistingStudent.name
    : f.hocVienMoi.trim();

  const needsAddress = f.hinhThuc === "TAI_NHA";
  const selectedSubject = availableSubjects.find(
    (s) => s.id === effectiveMonId,
  );
  const dupNewParent = isNewParent
    ? timHoSoTheoSdt(f.moiSdt, { yeuCau: [], hoSo })
    : undefined;

  const todayIso = React.useSyncExternalStore(
    () => () => {},
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },
    () => undefined,
  );

  const validateAll = (): Errors => {
    const e: Errors = {};
    if (isNewParent) {
      if (!f.moiHoTen.trim()) e.moiHoTen = "Nhập họ và tên phụ huynh";
      if (!isValidPhone(f.moiSdt)) e.moiSdt = PHONE_ERROR;
      else if (dupNewParent) {
        e.moiSdt = `Số điện thoại đã thuộc hồ sơ ${dupNewParent.ma} (${dupNewParent.hoTen}). Chọn phụ huynh có sẵn ở trên`;
      }
    }
    if (coordinator && !f.kenh) {
      e.kenh = "Chọn kênh tiếp nhận yêu cầu";
    }
    if (!resolvedStudentName) {
      e.hocVienMoi = "Nhập họ và tên học viên";
    }
    if (isCreatingNewStudent) {
      if (!f.hocVienNgaySinh) {
        e.hocVienNgaySinh = "Chọn ngày sinh thực tế của học viên";
      } else if (todayIso && f.hocVienNgaySinh > todayIso) {
        e.hocVienNgaySinh = "Ngày sinh không được ở tương lai";
      }
    }
    if (!selectedSubject) {
      e.monId = "Chọn môn cần học";
    }
    if (!f.mucTieu.trim()) {
      e.mucTieu = "Mô tả ngắn gọn mục tiêu học tập cần đạt";
    }
    if (needsAddress) {
      if (!effectiveKhuVuc.trim()) e.khuVuc = "Chọn quận/huyện học tại nhà";
      if (!effectiveDiaChi.trim()) {
        e.diaChi = "Nhập số nhà, tên đường để ghép gia sư đúng khu vực";
      }
    }
    if (f.khungGioSlots.length === 0) {
      e.khungGioSlots = "Thêm ít nhất 1 khung giờ học trong tuần";
    }
    if (!f.dongY) {
      e.dongY = coordinator
        ? "Xác nhận phụ huynh đã đồng ý xử lý dữ liệu cá nhân trước khi lưu"
        : "Vui lòng đồng ý xử lý dữ liệu cá nhân để gửi yêu cầu";
    }
    return e;
  };

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrs = validateAll();
    setErrors((prev) => ({ ...prev, [field]: nextErrs[field] }));
  };

  const scheduleMetrics = useMemo(
    () => computeScheduleMetrics(f.khungGioSlots),
    [f.khungGioSlots],
  );

  const checklistItems = useMemo<ChecklistStepItem[]>(() => {
    const step1Done =
      (!isNewParent ||
        (Boolean(f.moiHoTen.trim()) &&
          isValidPhone(f.moiSdt) &&
          !dupNewParent)) &&
      Boolean(resolvedStudentName) &&
      (!isCreatingNewStudent || Boolean(f.hocVienNgaySinh));
    const step2Done = Boolean(selectedSubject) && Boolean(f.mucTieu.trim());
    const step3Done =
      !needsAddress ||
      (Boolean(effectiveKhuVuc.trim()) && Boolean(effectiveDiaChi.trim()));
    const step4Done = f.khungGioSlots.length > 0 && f.dongY;
    return [
      { id: "student", label: "Thông tin học viên", done: step1Done },
      { id: "need", label: "Môn học & mục tiêu", done: step2Done },
      { id: "mode", label: "Hình thức & địa điểm", done: step3Done },
      { id: "schedule", label: "Lịch học & xác nhận", done: step4Done },
    ];
  }, [
    dupNewParent,
    effectiveDiaChi,
    effectiveKhuVuc,
    f.dongY,
    f.hocVienNgaySinh,
    f.khungGioSlots.length,
    f.moiHoTen,
    f.moiSdt,
    f.mucTieu,
    isCreatingNewStudent,
    isNewParent,
    needsAddress,
    resolvedStudentName,
    selectedSubject,
  ]);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (isReadOnlyManager) return;
    const nextErrs = validateAll();
    setErrors(nextErrs);
    const errorKeys = Object.keys(nextErrs);
    if (errorKeys.length > 0) {
      scrollToFirstFormError(formRef.current, errorKeys);
      return;
    }

    const formPayload: YeuCauForm = {
      capHoc: effectiveCapHoc,
      truong: effectiveTruong.trim(),
      lop: effectiveLop,
      mon: selectedSubject?.tenMon ?? "",
      monHocId: selectedSubject?.id,
      mucTieu: f.mucTieu.trim(),
      mucHienTai: f.mucHienTai.trim(),
      tieuChiGiaSu: f.tieuChiGiaSu.trim(),
      khuVuc: needsAddress ? effectiveKhuVuc.trim() : "",
      hinhThuc: f.hinhThuc,
      soBuoiMoiTuan: scheduleMetrics.soBuoiMoiTuan || 1,
      thoiLuongPhut: scheduleMetrics.thoiLuongPhut,
      khungGioSlots: f.khungGioSlots,
      khungGio: slotsToLegacyStrings(f.khungGioSlots),
      batDau: f.batDau,
      nganSachMoiBuoi: f.nganSachMoiBuoi,
      diaChi: needsAddress ? effectiveDiaChi.trim() : "",
    };
    setIsSubmitting(true);
    try {
      const err = await onSubmit({
        hocVien: resolvedStudentName,
        ...(selectedExistingStudent?.id
          ? { hocVienId: selectedExistingStudent.id }
          : {}),
        ...(isCreatingNewStudent && f.hocVienNgaySinh
          ? { hocVienNgaySinh: f.hocVienNgaySinh }
          : {}),
        // ISS-023: Không truyền kenhTiepNhan khi phụ huynh tự gửi
        ...(coordinator ? { kenh: f.kenh } : {}),
        form: formPayload,
        phuHuynhMa: coordinator
          ? isNewParent
            ? null
            : f.phuHuynhMa
          : (familyProfile?.ma ?? TAI_KHOAN_GIA_DINH.ma),
        phuHuynhMoi: isNewParent
          ? {
              hoTen: f.moiHoTen.trim(),
              soDienThoai: f.moiSdt.trim(),
              email: f.moiEmail.trim(),
            }
          : undefined,
      });
      if (err) setSubmitError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const returnHref = coordinator ? "/dieu-phoi/yeu-cau" : "/gia-dinh/yeu-cau";

  if (isReadOnlyManager) {
    return (
      <div className="mx-auto flex max-w-[680px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">
          Tài khoản Quản lý chỉ có quyền xem yêu cầu
        </h1>
        <p className="text-sm text-[#52677d]">
          Theo phân quyền MVP, thao tác tạo yêu cầu hộ phụ huynh do Điều phối
          viên thực hiện.
        </p>
        <Link
          href="/dieu-phoi/yeu-cau"
          className={cn(buttonClasses("default"), "self-center")}
        >
          Về danh sách yêu cầu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title={
          coordinator ? "Tạo yêu cầu hộ phụ huynh" : "Tạo yêu cầu tìm gia sư"
        }
      />

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_320px]"
      >
        {/* Cột chính */}
        <div className="flex flex-col gap-5">
          {/* Card 1: Người liên hệ & học viên */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              {coordinator
                ? "1. Phụ huynh & kênh tiếp nhận"
                : "1. Thông tin học viên"}
            </h2>

            {coordinator ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField
                    variant="auth"
                    label="Hồ sơ phụ huynh *"
                    value={f.phuHuynhMa}
                    onChange={(e) => {
                      const val = e.target.value;
                      setField("phuHuynhMa", val);
                      setField(
                        "studentChoice",
                        val === NEW_PARENT ? NEW_STUDENT : "",
                      );
                    }}
                  >
                    {hoSo.map((h) => (
                      <option key={h.ma} value={h.ma}>
                        {h.ma} — {h.hoTen} ({h.soDienThoai})
                      </option>
                    ))}
                    <option value={NEW_PARENT}>
                      + Tạo hồ sơ phụ huynh mới
                    </option>
                  </SelectField>

                  <div data-field="kenh">
                    <SelectField
                      variant="auth"
                      label="Kênh tiếp nhận *"
                      value={f.kenh}
                      onChange={(e) => setField("kenh", e.target.value)}
                      error={errors.kenh}
                    >
                      {KENH_TIEP_NHAN.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                </div>

                {isNewParent ? (
                  <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] p-4 sm:grid-cols-3">
                    <div data-field="moiHoTen">
                      <Field
                        label="Họ và tên phụ huynh *"
                        placeholder="Ví dụ: Nguyễn Văn An"
                        value={f.moiHoTen}
                        onChange={(e) => setField("moiHoTen", e.target.value)}
                        onBlur={() => markTouched("moiHoTen")}
                        error={errors.moiHoTen}
                      />
                    </div>
                    <div data-field="moiSdt">
                      <Field
                        label="Số điện thoại *"
                        type="tel"
                        inputMode="tel"
                        placeholder="0901234567"
                        value={f.moiSdt}
                        onChange={(e) => setField("moiSdt", e.target.value)}
                        onBlur={() => markTouched("moiSdt")}
                        error={errors.moiSdt}
                      />
                    </div>
                    <Field
                      label="Email (không bắt buộc)"
                      type="email"
                      placeholder="ten@email.com"
                      value={f.moiEmail}
                      onChange={(e) => setField("moiEmail", e.target.value)}
                    />
                  </div>
                ) : (
                  selectedParent && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#f5f8fa] px-3.5 py-2.5 text-xs text-[#33465c]">
                      <span>
                        Người liên hệ:{" "}
                        <strong className="font-semibold text-[#172b4d]">
                          {selectedParent.hoTen}
                        </strong>{" "}
                        ({selectedParent.soDienThoai})
                      </span>
                      {selectedParent.email && (
                        <span className="text-[#52677d]">
                          {selectedParent.email}
                        </span>
                      )}
                    </div>
                  )
                )}
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#f5f8fa] px-3.5 py-2.5 text-xs text-[#33465c]">
                <span>
                  Người gửi:{" "}
                  <strong className="font-semibold text-[#172b4d]">
                    {user?.hoTen ??
                      familyProfile?.hoTen ??
                      TAI_KHOAN_GIA_DINH.ten}
                  </strong>
                </span>
                <span className="tabular-nums text-[#52677d]">
                  {user?.soDienThoai ??
                    familyProfile?.soDienThoai ??
                    TAI_KHOAN_GIA_DINH.soDienThoai}
                </span>
              </div>
            )}

            {/* Chọn học viên */}
            {existingStudentOptions.length > 0 && !isNewParent ? (
              <div className="flex flex-col gap-4">
                <SelectField
                  variant="auth"
                  label="Chọn học viên *"
                  value={effectiveStudentChoice}
                  onChange={(e) => handleStudentChoiceChange(e.target.value)}
                >
                  {existingStudentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value={NEW_STUDENT}>+ Thêm học viên mới</option>
                </SelectField>

                {isCreatingNewStudent && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div data-field="hocVienMoi">
                      <Field
                        label="Họ và tên học viên mới *"
                        placeholder="Nhập họ và tên học viên"
                        value={f.hocVienMoi}
                        onChange={(e) => setField("hocVienMoi", e.target.value)}
                        onBlur={() => markTouched("hocVienMoi")}
                        error={errors.hocVienMoi}
                      />
                    </div>
                    <div data-field="hocVienNgaySinh">
                      <DateField
                        label="Ngày sinh học viên *"
                        max={todayIso}
                        value={f.hocVienNgaySinh}
                        onChange={(e) =>
                          setField("hocVienNgaySinh", e.target.value)
                        }
                        onBlur={() => markTouched("hocVienNgaySinh")}
                        error={errors.hocVienNgaySinh}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div data-field="hocVienMoi">
                  <Field
                    label="Họ và tên học viên *"
                    placeholder="Nhập họ và tên học viên"
                    value={f.hocVienMoi}
                    onChange={(e) => setField("hocVienMoi", e.target.value)}
                    onBlur={() => markTouched("hocVienMoi")}
                    error={errors.hocVienMoi}
                  />
                </div>
                <div data-field="hocVienNgaySinh">
                  <DateField
                    label="Ngày sinh học viên *"
                    max={todayIso}
                    value={f.hocVienNgaySinh}
                    onChange={(e) =>
                      setField("hocVienNgaySinh", e.target.value)
                    }
                    onBlur={() => markTouched("hocVienNgaySinh")}
                    error={errors.hocVienNgaySinh}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Card 2: Nhu cầu học tập */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              2. Nhu cầu học tập
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                variant="auth"
                label="Cấp học *"
                value={effectiveCapHoc}
                onChange={(e) => handleCapHocChange(e.target.value as CapHoc)}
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
                value={effectiveLop}
                onChange={(e) => setField("lopOverride", e.target.value)}
              >
                {KHOI_LOP_THEO_CAP[effectiveCapHoc].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </SelectField>
            </div>

            {effectiveCapHoc === CapHoc.TIEU_HOC && (
              <div className="flex items-start gap-2 rounded-[8px] border border-[#77c5cf]/50 bg-[#eaf7fa] px-3.5 py-2.5 text-xs leading-[18px] text-[#155e75]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Theo Thông tư 29/2024/TT-BGDĐT, học sinh Tiểu học chỉ đăng ký
                  bồi dưỡng các môn năng khiếu, nghệ thuật và kỹ năng sống.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div data-field="monId">
                <SelectField
                  variant="auth"
                  label="Môn cần học *"
                  value={effectiveMonId}
                  onChange={(e) => setField("monId", Number(e.target.value))}
                  error={errors.monId}
                >
                  {availableSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tenMon}
                    </option>
                  ))}
                </SelectField>
              </div>

              <Field
                label="Trường đang học (không bắt buộc)"
                placeholder="Ví dụ: THCS Đống Đa"
                value={effectiveTruong}
                onChange={(e) => setField("truongOverride", e.target.value)}
              />
            </div>

            <div data-field="mucTieu" className="flex flex-col gap-2">
              <TextareaField
                variant="auth"
                label="Mục tiêu học tập *"
                rows={3}
                placeholder="Ví dụ: Củng cố kiến thức đại số học kỳ I, rèn thói quen trình bày bài tự luận rõ ràng"
                value={f.mucTieu}
                onChange={(e) => setField("mucTieu", e.target.value)}
                onBlur={() => markTouched("mucTieu")}
                error={errors.mucTieu}
              />
              <GoalPresetChips
                value={f.mucTieu}
                onChange={(next) => setField("mucTieu", next)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Học lực hiện tại (không bắt buộc)"
                placeholder="Ví dụ: Điểm kiểm tra gần nhất 6,5 / 10"
                value={f.mucHienTai}
                onChange={(e) => setField("mucHienTai", e.target.value)}
              />
              <Field
                label="Yêu cầu về gia sư (không bắt buộc)"
                placeholder="Ví dụ: Kiên nhẫn, có kinh nghiệm dạy THCS"
                value={f.tieuChiGiaSu}
                onChange={(e) => setField("tieuChiGiaSu", e.target.value)}
              />
            </div>
          </section>

          {/* Card 3: Hình thức & địa điểm học (Ẩn Học nhóm ở MVP theo OQ-05) */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              3. Hình thức &amp; địa điểm học
            </h2>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-[13px] font-medium leading-[18px] text-[#33465c]">
                Hình thức học * (1 kèm 1)
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      key: "TAI_NHA",
                      title: "Tại nhà",
                      desc: "Gia sư dạy trực tiếp tại địa chỉ của gia đình",
                    },
                    {
                      key: "ONLINE",
                      title: "Trực tuyến",
                      desc: "Học trực tuyến, không giới hạn khu vực",
                    },
                  ] as const
                ).map((opt) => {
                  const checked = f.hinhThuc === opt.key;
                  return (
                    <label
                      key={opt.key}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 transition-colors",
                        checked
                          ? "border-[#116f7c] bg-[#eef8f9]"
                          : "border-[#dce4eb] bg-white hover:bg-[#f5f8fa]",
                      )}
                    >
                      <input
                        type="radio"
                        name="hinhThuc"
                        checked={checked}
                        onChange={() => setField("hinhThuc", opt.key)}
                        className="mt-0.5 size-4 accent-[#116f7c]"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-[#172b4d]">
                          {opt.title}
                        </span>
                        <span className="text-xs text-[#52677d]">
                          {opt.desc}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {needsAddress && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[240px_1fr]">
                <div data-field="khuVuc">
                  <SelectField
                    variant="auth"
                    label="Quận / Huyện *"
                    value={effectiveKhuVuc}
                    onChange={(e) => setField("khuVucOverride", e.target.value)}
                    onBlur={() => markTouched("khuVuc")}
                    error={
                      touched.khuVuc || errors.khuVuc
                        ? errors.khuVuc
                        : undefined
                    }
                  >
                    <option value="">Chọn quận / huyện</option>
                    {KHU_VUC_OPTIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div data-field="diaChi">
                  <Field
                    label="Địa chỉ học cụ thể *"
                    placeholder="Số nhà, tên đường, phường/xã"
                    hint="Chỉ chia sẻ với gia sư sau khi gia đình chọn và gia sư nhận lớp"
                    value={effectiveDiaChi}
                    onChange={(e) => setField("diaChiOverride", e.target.value)}
                    onBlur={() => markTouched("diaChi")}
                    error={
                      touched.diaChi || errors.diaChi
                        ? errors.diaChi
                        : undefined
                    }
                  />
                </div>
              </div>
            )}
          </section>

          {/* Card 4: Lịch học & ngân sách */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              4. Lịch học &amp; ngân sách
            </h2>

            <div data-field="khungGioSlots">
              <AvailabilityIntervalPicker
                label="Lịch học mong muốn *"
                value={f.khungGioSlots}
                onChange={(slots) => setField("khungGioSlots", slots)}
                error={errors.khungGioSlots}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <BudgetInputSection
                value={f.nganSachMoiBuoi}
                onChange={(val) => setField("nganSachMoiBuoi", val)}
              />

              <DateField
                label="Ngày muốn bắt đầu (không bắt buộc)"
                min={todayIso}
                value={f.batDau}
                onChange={(e) => setField("batDau", e.target.value)}
              />
            </div>
          </section>

          {/* Card 5: Xác nhận & gửi */}
          <section
            data-field="dongY"
            className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6"
          >
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-[#33465c]">
              <input
                type="checkbox"
                checked={f.dongY}
                onChange={(e) => setField("dongY", e.target.checked)}
                className="mt-1 size-4 shrink-0 accent-[#116f7c]"
              />
              <span>
                {coordinator
                  ? "Xác nhận phụ huynh đã đồng ý cho trung tâm xử lý dữ liệu cá nhân của gia đình và học viên để phục vụ tư vấn, ghép gia sư *"
                  : "Tôi đồng ý cho PeasyEdu xử lý dữ liệu cá nhân của gia đình và học viên nhằm phục vụ việc tư vấn và giới thiệu gia sư phù hợp *"}
              </span>
            </label>
            {errors.dongY && (
              <p role="alert" className="-mt-2 text-xs text-[#b81c1c]">
                {errors.dongY}
              </p>
            )}

            {submitError && (
              <ErrorState variant="inline" message={submitError} />
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" size="lg" isLoading={isSubmitting}>
                {coordinator ? "Tạo yêu cầu" : "Gửi yêu cầu tìm gia sư"}
              </Button>
              <Link
                href={returnHref}
                className={buttonClasses("secondary", false, "lg")}
              >
                Hủy
              </Link>
            </div>
          </section>
        </div>

        {/* Cột phải: Tiến độ + Tóm tắt trực quan */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
          <FormCompletionChecklist items={checklistItems} />

          <section className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Tóm tắt yêu cầu
            </h2>
            <dl className="flex flex-col gap-3 text-xs">
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Học viên</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {resolvedStudentName || "Chưa nhập"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Môn &amp; lớp</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {selectedSubject
                    ? `${selectedSubject.tenMon} — ${effectiveLop}`
                    : effectiveLop}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Hình thức</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {needsAddress
                    ? `Tại nhà${effectiveKhuVuc.trim() ? ` (${effectiveKhuVuc.trim()})` : ""}`
                    : "Trực tuyến"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Thời lượng</dt>
                <dd className="text-right font-semibold tabular-nums text-[#172b4d]">
                  {f.khungGioSlots.length === 0
                    ? "Chưa chọn"
                    : scheduleMetrics.minDuration ===
                        scheduleMetrics.maxDuration
                      ? `${f.khungGioSlots.length} buổi/tuần, ${scheduleMetrics.minDuration} phút/buổi`
                      : `${f.khungGioSlots.length} buổi/tuần (${scheduleMetrics.minDuration}–${scheduleMetrics.maxDuration} phút/buổi)`}
                </dd>
              </div>
              <div className="flex flex-col gap-1 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Lịch học mong muốn</dt>
                <dd className="font-medium leading-5 text-[#172b4d]">
                  {formatAvailabilitySummary(f.khungGioSlots)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Ngân sách dự kiến</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {f.nganSachMoiBuoi ? (
                    <MoneyText
                      amount={f.nganSachMoiBuoi}
                      size="sm"
                      tone="primary"
                      suffix="/ buổi"
                    />
                  ) : (
                    "Thỏa thuận"
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#52677d]">Bắt đầu dự kiến</dt>
                <dd className="text-right font-semibold tabular-nums text-[#172b4d]">
                  {fmtIsoDate(f.batDau)}
                </dd>
              </div>
            </dl>
          </section>

          {!coordinator && (
            <section className="flex flex-col gap-2 rounded-[12px] border border-[#dce4eb] bg-white p-5 text-xs leading-5 text-[#52677d]">
              <h3 className="text-sm font-semibold text-[#172b4d]">
                Quy trình hỗ trợ gia đình
              </h3>
              <p>
                1. Điều phối viên liên hệ xác nhận nhu cầu trong 24 giờ làm việc
              </p>
              <p>2. Đề xuất tối đa 3 hồ sơ gia sư đã xác minh bằng cấp</p>
              <p>
                3. Gia đình chọn gia sư và xếp buổi học thử trước khi mở lớp
              </p>
            </section>
          )}
        </aside>
      </form>
    </div>
  );
}
