"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, Minus, Plus } from "lucide-react";
import {
  CapHoc,
  HinhThucHoc,
  LoaiDangKyYeuCau,
} from "@/api/generated/model";
import { useRequestsSubmit } from "@/api/generated/peasyApi";
import {
  AvailabilityIntervalPicker,
  formatAvailabilitySummary,
  slotsToLegacyStrings,
  type KhungGioSlot,
} from "@/components/common/availability-picker";
import { ErrorState } from "@/components/common/error-state";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  CurrencyField,
  DateField,
  Field,
  NumberStepperField,
  PasswordField,
  SelectField,
  TextareaField,
} from "@/components/ui/field";
import { MoneyText } from "@/components/ui/money-text";
import { extractApiError } from "@/lib/api-error";
import { ALL_CAP_HOC, CAP_HOC_LABEL, isValidEmail } from "@/lib/auth-labels";
import {
  KHOI_LOP_THEO_CAP,
  filterSubjectsByCapHoc,
  useActiveSubjectCatalog,
} from "@/lib/subject-catalog";
import { cn } from "@/lib/utils";
import { PHONE_ERROR, isValidPhone, normalizePhone } from "@/lib/yeu-cau/data";
import { isMockingEnabled } from "@/mocks/init";
import {
  fmtIsoDate,
  taoYeuCau,
  timHoSoTheoSdt,
  useMockState,
  type YeuCauForm,
} from "@/lib/yeu-cau/store";

const DURATION_PRESETS = [60, 90, 120] as const;

const BUDGET_PRESETS = [200_000, 250_000, 300_000, 400_000] as const;
const BUDGET_STEP = 50_000;

const KHU_VUC_OPTIONS = [
  "Quận 1",
  "Quận 3",
  "Quận 4",
  "Quận 5",
  "Quận 6",
  "Quận 7",
  "Quận 8",
  "Quận 10",
  "Quận 11",
  "Quận 12",
  "Bình Thạnh",
  "Phú Nhuận",
  "Tân Bình",
  "Tân Phú",
  "Gò Vấp",
  "Bình Tân",
  "TP. Thủ Đức",
  "Huyện Bình Chánh",
  "Huyện Nhà Bè",
  "Huyện Hóc Môn",
  "Huyện Củ Chi",
  "Khu vực khác",
] as const;

type Errors = Partial<Record<string, string>>;

function calcAgeYears(isoDob: string): number {
  const m = isoDob.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return -1;
  const birth = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const md = now.getMonth() - birth.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function PublicRequestIntakeContent() {
  const searchParams = useSearchParams();
  const submitMutation = useRequestsSubmit();
  const mock = useMockState();
  const { subjects } = useActiveSubjectCatalog();

  const paramCap = searchParams.get("capHoc") as CapHoc | null;
  const paramMon = searchParams.get("mon") ?? "";
  const initialCap =
    paramCap && ALL_CAP_HOC.includes(paramCap) ? paramCap : CapHoc.THCS;

  const [f, setF] = useState({
    loaiDangKy: LoaiDangKyYeuCau.PHU_HUYNH as LoaiDangKyYeuCau,
    hoTenNguoiGui: "",
    soDienThoai: "",
    email: "",
    matKhau: "",
    hocVienTen: "",
    ngaySinh: "",
    quanHe: "Con",
    capHoc: initialCap,
    lop: KHOI_LOP_THEO_CAP[initialCap][0] ?? "Lớp 6",
    truong: "",
    monId: 0,
    mucTieu: "",
    mucHienTai: "",
    tieuChiGiaSu: "",
    hinhThuc: "TAI_NHA" as "TAI_NHA" | "ONLINE",
    khuVuc: "",
    diaChi: "",
    soBuoiMoiTuan: 2,
    durationMode: "preset" as "preset" | "custom",
    thoiLuongPhut: 90,
    batDau: "",
    khungGioSlots: [] as KhungGioSlot[],
    nganSachMoiBuoi: null as number | null,
    dongY: false, // ISS-009: không pre-check đồng ý dữ liệu cá nhân
  });

  const [errors, setErrors] = useState<Errors>({});
  const [duplicatePhoneConflict, setDuplicatePhoneConflict] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const availableSubjects = useMemo(
    () => filterSubjectsByCapHoc(subjects, f.capHoc),
    [subjects, f.capHoc],
  );

  const effectiveMonId = useMemo(() => {
    if (availableSubjects.length === 0) return 0;
    if (f.monId !== 0 && availableSubjects.some((s) => s.id === f.monId)) {
      return f.monId;
    }
    if (paramMon && f.monId === 0) {
      const matched = availableSubjects.find((s) =>
        s.tenMon.toLowerCase().includes(paramMon.toLowerCase()),
      );
      if (matched) return matched.id;
    }
    return availableSubjects[0]!.id;
  }, [availableSubjects, f.monId, paramMon]);

  const setField = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({
      ...prev,
      [k]: undefined,
      ...(k === "hinhThuc" && v === "ONLINE"
        ? { khuVuc: undefined, diaChi: undefined }
        : {}),
    }));
    if (k === "soDienThoai") setDuplicatePhoneConflict(false);
    setSubmitError("");
  };

  const stepBudget = (delta: number) => {
    const current = f.nganSachMoiBuoi ?? 0;
    const next = Math.max(0, current + delta);
    setField("nganSachMoiBuoi", next > 0 ? next : null);
  };

  const handleCapHocChange = (nextCap: CapHoc) => {
    const nextKhoi = KHOI_LOP_THEO_CAP[nextCap][0] ?? "";
    const nextSubs = filterSubjectsByCapHoc(subjects, nextCap);
    setF((prev) => ({
      ...prev,
      capHoc: nextCap,
      lop: nextKhoi,
      monId: nextSubs[0]?.id ?? 0,
    }));
  };

  const todayIso = React.useSyncExternalStore(
    () => () => {},
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },
    () => undefined,
  );

  const isSelfLearner = f.loaiDangKy === LoaiDangKyYeuCau.BAN_THAN;
  const needsAddress = f.hinhThuc === "TAI_NHA";
  const selectedSubject = availableSubjects.find((s) => s.id === effectiveMonId);
  const learnerName = isSelfLearner
    ? f.hoTenNguoiGui.trim()
    : f.hocVienTen.trim();

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.hoTenNguoiGui.trim()) {
      e.hoTenNguoiGui = isSelfLearner
        ? "Nhập họ và tên học viên"
        : "Nhập họ và tên phụ huynh";
    }
    if (!isValidPhone(f.soDienThoai)) {
      e.soDienThoai = PHONE_ERROR;
    }
    if (f.email.trim() && !isValidEmail(f.email)) {
      e.email = "Email chưa đúng định dạng";
    }
    if (f.matKhau.trim().length < 8 || f.matKhau.length > 72) {
      e.matKhau = "Mật khẩu từ 8 đến 72 ký tự để theo dõi trạng thái yêu cầu";
    }
    if (!isSelfLearner && !f.hocVienTen.trim()) {
      e.hocVienTen = "Nhập họ và tên học viên";
    }
    if (!f.ngaySinh) {
      e.ngaySinh = "Chọn ngày sinh học viên";
    } else if (isSelfLearner && calcAgeYears(f.ngaySinh) < 18) {
      e.ngaySinh = "Học viên dưới 18 tuổi cần phụ huynh đại diện đăng ký";
    }
    if (!selectedSubject) e.monId = "Chọn môn cần học";
    if (!f.mucTieu.trim()) e.mucTieu = "Nhập mục tiêu học tập cần đạt";
    if (needsAddress) {
      if (!f.khuVuc.trim()) e.khuVuc = "Chọn quận/huyện học tại nhà";
      if (!f.diaChi.trim()) e.diaChi = "Nhập địa chỉ cụ thể để ghép gia sư";
    }
    if (f.khungGioSlots.length === 0) {
      e.khungGioSlots = "Thêm ít nhất 1 khung giờ học mong muốn";
    }
    if (!f.dongY) {
      e.dongY = "Vui lòng đồng ý xử lý dữ liệu cá nhân trước khi gửi";
    }
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError("");
    setDuplicatePhoneConflict(false);
    const nextErrs = validate();
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    const cleanPhone = normalizePhone(f.soDienThoai);
    // ISS-006: Không tự động gộp vào hồ sơ cũ theo SĐT chưa xác thực — trả cảnh báo 409 mời Đăng nhập
    const existingLocal = isMockingEnabled
      ? timHoSoTheoSdt(cleanPhone, mock)
      : undefined;
    if (existingLocal) {
      setDuplicatePhoneConflict(true);
      return;
    }

    try {
      const nhuCauDto = {
        monHocId: selectedSubject!.id,
        capHoc: f.capHoc,
        khoiLop: f.lop,
        mucTieu: f.mucTieu.trim(),
        hinhThuc: needsAddress ? HinhThucHoc.TAI_NHA : HinhThucHoc.ONLINE,
        ...(needsAddress ? { diaChi: `${f.diaChi.trim()}, ${f.khuVuc.trim()}` } : {}),
        soBuoiMoiTuan: f.soBuoiMoiTuan,
        thoiLuongPhut: f.thoiLuongPhut,
        khungGioMongMuon: f.khungGioSlots,
        ...(f.mucHienTai.trim() ? { hocLucHienTai: f.mucHienTai.trim() } : {}),
        ...(f.tieuChiGiaSu.trim() ? { tieuChiGiaSu: f.tieuChiGiaSu.trim() } : {}),
        ...(f.nganSachMoiBuoi ? { nganSachMoiBuoi: f.nganSachMoiBuoi } : {}),
        ...(f.batDau ? { ngayMuonBatDau: f.batDau } : {}),
      };

      const apiRes = await submitMutation.mutateAsync({
        data: {
          dangKy: isSelfLearner
            ? {
                loaiDangKy: LoaiDangKyYeuCau.BAN_THAN,
                matKhau: f.matKhau,
                dongYXuLyDuLieu: true,
                banThan: {
                  hoTen: f.hoTenNguoiGui.trim(),
                  ngaySinh: f.ngaySinh,
                  capHoc: f.capHoc,
                  khoiLop: f.lop,
                  soDienThoai: cleanPhone,
                  ...(f.email.trim() ? { email: f.email.trim() } : {}),
                  ...(f.truong.trim() ? { truong: f.truong.trim() } : {}),
                },
              }
            : {
                loaiDangKy: LoaiDangKyYeuCau.PHU_HUYNH,
                matKhau: f.matKhau,
                phuHuynh: {
                  hoTen: f.hoTenNguoiGui.trim(),
                  soDienThoai: cleanPhone,
                  ...(f.email.trim() ? { email: f.email.trim() } : {}),
                  dongYXuLyDuLieu: true,
                },
                hocVien: [
                  {
                    hoTen: f.hocVienTen.trim(),
                    ngaySinh: f.ngaySinh,
                    capHoc: f.capHoc,
                    khoiLop: f.lop,
                    quanHeVoiNguoiDaiDien: f.quanHe,
                    ...(f.truong.trim() ? { truong: f.truong.trim() } : {}),
                  },
                ],
              },
          nhuCau: nhuCauDto,
        },
      });
      if (apiRes?.ma) {
        setSubmittedCode(apiRes.ma);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (!isMockingEnabled) {
        setSubmitError("Không thể gửi yêu cầu. Vui lòng thử lại sau.");
        return;
      }
    } catch (err: unknown) {
      const status = (err as { status?: number; response?: { status?: number } })?.status ??
        (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        setDuplicatePhoneConflict(true);
        return;
      }
      if (!isMockingEnabled) {
        setSubmitError(
          extractApiError(err, "Không thể gửi yêu cầu. Vui lòng thử lại sau.").message,
        );
        return;
      }
    }

    const formSnapshot: YeuCauForm = {
      capHoc: f.capHoc,
      truong: f.truong.trim(),
      lop: f.lop,
      mon: selectedSubject?.tenMon ?? "",
      monHocId: selectedSubject?.id,
      mucTieu: f.mucTieu.trim(),
      mucHienTai: f.mucHienTai.trim(),
      tieuChiGiaSu: f.tieuChiGiaSu.trim(),
      khuVuc: needsAddress ? f.khuVuc.trim() : "",
      hinhThuc: f.hinhThuc,
      soBuoiMoiTuan: f.soBuoiMoiTuan,
      thoiLuongPhut: f.thoiLuongPhut,
      khungGioSlots: f.khungGioSlots,
      khungGio: slotsToLegacyStrings(f.khungGioSlots),
      batDau: f.batDau,
      nganSachMoiBuoi: f.nganSachMoiBuoi,
      diaChi: needsAddress ? f.diaChi.trim() : "",
    };

    const localRes = taoYeuCau({
      nguon: "PUBLIC",
      phuHuynhMoi: {
        hoTen: f.hoTenNguoiGui.trim(),
        soDienThoai: cleanPhone,
        email: f.email.trim(),
        ngaySinhHocVien: f.ngaySinh,
        quanHe: isSelfLearner ? "Bản thân" : f.quanHe,
      },
      hocVien: learnerName,
      form: formSnapshot,
      nguoiTao: f.hoTenNguoiGui.trim(),
    });

    if (!localRes.ok) {
      if (localRes.error === "TRUNG_SDT") {
        setDuplicatePhoneConflict(true);
      } else {
        setSubmitError("Không thể gửi yêu cầu. Vui lòng thử lại sau.");
      }
      return;
    }

    setSubmittedCode(localRes.record.ma);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (submittedCode) {
    return (
      <div className="mx-auto max-w-[680px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center flex flex-col items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ecfdf3] text-[#166534]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-[#172b4d]">
          Đã gửi yêu cầu {submittedCode} thành công
        </h1>
        <p className="max-w-lg text-sm leading-6 text-[#52677d]">
          Tài khoản theo số điện thoại <strong className="text-[#172b4d]">{normalizePhone(f.soDienThoai)}</strong> đã sẵn sàng. Điều phối viên sẽ liên hệ tư vấn trong vòng 24 giờ làm việc.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/login" className={buttonClasses("default", false, "lg")}>
            Đăng nhập để theo dõi yêu cầu
          </Link>
          <Link href="/" className={buttonClasses("secondary", false, "lg")}>
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] flex flex-col gap-7">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-2xl font-bold leading-8 tracking-tight text-[#172b4d]">
          Đăng ký tìm gia sư
        </h1>
        <p className="text-sm leading-[22px] text-[#52677d]">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-[#116f7c] hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>

      {duplicatePhoneConflict && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[12px] border border-[#b2730d]/40 bg-[#fff7de] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#7a440a]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b2730d]" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Số điện thoại này đã có tài khoản hoặc hồ sơ tại trung tâm
              </p>
              <p className="text-xs leading-5 mt-0.5">
                Để bảo mật thông tin gia đình, vui lòng đăng nhập để gửi yêu cầu mới dưới hồ sơ của bạn.
              </p>
            </div>
          </div>
          <Link href="/login" className={cn(buttonClasses("default"), "shrink-0")}>
            Đi tới Đăng nhập
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_320px]"
      >
        <div className="flex flex-col gap-5">
          {/* Card 1: Người đăng ký & học viên */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              1. Tài khoản liên hệ & học viên
            </h2>

            <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <legend className="sr-only">Đối tượng đăng ký</legend>
              {(
                [
                  {
                    key: LoaiDangKyYeuCau.PHU_HUYNH,
                    title: "Phụ huynh đăng ký cho con",
                    desc: "Dành cho học sinh từ Tiểu học đến THPT",
                  },
                  {
                    key: LoaiDangKyYeuCau.BAN_THAN,
                    title: "Học viên tự đăng ký (từ 18 tuổi)",
                    desc: "Sinh viên đại học hoặc người đi làm",
                  },
                ] as const
              ).map((opt) => {
                const active = f.loaiDangKy === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 transition-colors",
                      active
                        ? "border-[#116f7c] bg-[#eef8f9]"
                        : "border-[#dce4eb] bg-white hover:bg-[#f5f8fa]",
                    )}
                  >
                    <input
                      type="radio"
                      name="loaiDangKy"
                      checked={active}
                      onChange={() => setField("loaiDangKy", opt.key)}
                      className="mt-0.5 size-4 accent-[#116f7c]"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-[#172b4d]">
                        {opt.title}
                      </span>
                      <span className="text-xs text-[#52677d]">{opt.desc}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={isSelfLearner ? "Họ và tên học viên *" : "Họ và tên phụ huynh *"}
                placeholder="Nhập họ và tên đầy đủ"
                value={f.hoTenNguoiGui}
                onChange={(e) => setField("hoTenNguoiGui", e.target.value)}
                error={errors.hoTenNguoiGui}
              />
              <Field
                label="Số điện thoại (tên đăng nhập) *"
                type="tel"
                inputMode="tel"
                placeholder="0901234567"
                value={f.soDienThoai}
                onChange={(e) => setField("soDienThoai", e.target.value)}
                error={errors.soDienThoai}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Email (không bắt buộc)"
                type="email"
                placeholder="ten@email.com"
                value={f.email}
                onChange={(e) => setField("email", e.target.value)}
                error={errors.email}
              />
              <PasswordField
                label="Mật khẩu theo dõi yêu cầu *"
                placeholder="Tối thiểu 8 ký tự"
                value={f.matKhau}
                onChange={(e) => setField("matKhau", e.target.value)}
                error={errors.matKhau}
              />
            </div>

            {!isSelfLearner ? (
              <div className="grid grid-cols-1 gap-4 border-t border-[#e3e8f0] pt-4 sm:grid-cols-3">
                <Field
                  label="Họ và tên học viên *"
                  placeholder="Nhập họ và tên con"
                  value={f.hocVienTen}
                  onChange={(e) => setField("hocVienTen", e.target.value)}
                  error={errors.hocVienTen}
                />
                <DateField
                  label="Ngày sinh học viên *"
                  max={todayIso}
                  value={f.ngaySinh}
                  onChange={(e) => setField("ngaySinh", e.target.value)}
                  error={errors.ngaySinh}
                />
                <SelectField
                  variant="auth"
                  label="Mối quan hệ *"
                  value={f.quanHe}
                  onChange={(e) => setField("quanHe", e.target.value)}
                >
                  <option value="Con">Cha / Mẹ</option>
                  <option value="Người giám hộ">Người giám hộ</option>
                </SelectField>
              </div>
            ) : (
              <div className="max-w-xs border-t border-[#e3e8f0] pt-4">
                <DateField
                  label="Ngày sinh *"
                  max={todayIso}
                  value={f.ngaySinh}
                  onChange={(e) => setField("ngaySinh", e.target.value)}
                  error={errors.ngaySinh}
                />
              </div>
            )}
          </section>

          {/* Card 2: Nhu cầu học tập */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              2. Nhu cầu học tập
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                variant="auth"
                label="Cấp học *"
                value={f.capHoc}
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
                value={f.lop}
                onChange={(e) => setField("lop", e.target.value)}
              >
                {KHOI_LOP_THEO_CAP[f.capHoc].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </SelectField>
            </div>

            {f.capHoc === CapHoc.TIEU_HOC && (
              <div className="flex items-start gap-2 rounded-[8px] border border-[#77c5cf]/50 bg-[#eaf7fa] px-3.5 py-2.5 text-xs leading-[18px] text-[#155e75]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Theo Thông tư 29/2024/TT-BGDĐT, bậc Tiểu học chỉ đăng ký các môn năng khiếu, nghệ thuật và kỹ năng sống.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

              <Field
                label="Trường đang học (không bắt buộc)"
                placeholder="Ví dụ: THCS Đống Đa"
                value={f.truong}
                onChange={(e) => setField("truong", e.target.value)}
              />
            </div>

            <TextareaField
              variant="auth"
              label="Mục tiêu học tập *"
              rows={3}
              placeholder="Mô tả mục tiêu điểm số hoặc kỹ năng cần cải thiện"
              value={f.mucTieu}
              onChange={(e) => setField("mucTieu", e.target.value)}
              error={errors.mucTieu}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Học lực hiện tại (không bắt buộc)"
                placeholder="Ví dụ: Trung bình khá"
                value={f.mucHienTai}
                onChange={(e) => setField("mucHienTai", e.target.value)}
              />
              <Field
                label="Yêu cầu về gia sư (không bắt buộc)"
                placeholder="Ví dụ: Sinh viên Sư phạm hoặc giáo viên tự do"
                value={f.tieuChiGiaSu}
                onChange={(e) => setField("tieuChiGiaSu", e.target.value)}
              />
            </div>
          </section>

          {/* Card 3: Hình thức & địa điểm (Radio Hình thức học trước; ONLINE ẩn Khu vực + Địa chỉ) */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              3. Hình thức & địa điểm học
            </h2>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[13px] font-medium leading-[18px] text-[#33465c]">
                Hình thức học * (1 kèm 1)
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      key: "TAI_NHA",
                      title: "Tại nhà",
                      desc: "Gia sư dạy trực tiếp tại địa chỉ đăng ký",
                    },
                    {
                      key: "ONLINE",
                      title: "Trực tuyến",
                      desc: "Học từ xa linh hoạt, không cần địa chỉ nhà",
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
                        name="public-mode"
                        checked={checked}
                        onChange={() => setField("hinhThuc", opt.key)}
                        className="mt-0.5 size-4 accent-[#116f7c]"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-[#172b4d]">
                          {opt.title}
                        </span>
                        <span className="text-xs text-[#52677d]">{opt.desc}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {needsAddress && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[240px_1fr]">
                <SelectField
                  variant="auth"
                  label="Quận / Huyện *"
                  value={f.khuVuc}
                  onChange={(e) => setField("khuVuc", e.target.value)}
                  error={errors.khuVuc}
                >
                  <option value="">Chọn quận / huyện</option>
                  {KHU_VUC_OPTIONS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </SelectField>
                <Field
                  label="Địa chỉ học cụ thể *"
                  placeholder="Số nhà, tên đường, phường/xã"
                  hint="Chỉ chia sẻ với gia sư sau khi gia đình chọn và gia sư nhận lớp"
                  value={f.diaChi}
                  onChange={(e) => setField("diaChi", e.target.value)}
                  error={errors.diaChi}
                />
              </div>
            )}
          </section>

          {/* Card 4: Lịch học & ngân sách */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              4. Lịch học & ngân sách
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberStepperField
                label="Số buổi mỗi tuần *"
                value={f.soBuoiMoiTuan}
                onChange={(n) => setField("soBuoiMoiTuan", n)}
                min={1}
                max={7}
                suffix="buổi/tuần"
              />

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[13px] font-medium leading-[18px] text-[#33465c]">
                  Thời lượng mỗi buổi *
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    role="group"
                    aria-label="Chọn thời lượng mỗi buổi"
                    className="inline-flex flex-wrap items-center rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] p-1 gap-1"
                  >
                    {DURATION_PRESETS.map((mins) => {
                      const active =
                        f.durationMode === "preset" && f.thoiLuongPhut === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setField("durationMode", "preset");
                            setField("thoiLuongPhut", mins);
                          }}
                          className={cn(
                            "h-8 rounded-[6px] px-3 text-sm font-semibold tabular-nums transition-colors cursor-pointer",
                            active
                              ? "bg-[#116f7c] text-white shadow-xs"
                              : "text-[#33465c] hover:bg-white/80 hover:text-[#172b4d]",
                          )}
                        >
                          {mins} phút
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={f.durationMode === "custom"}
                      onClick={() => setField("durationMode", "custom")}
                      className={cn(
                        "h-8 rounded-[6px] px-3 text-sm font-semibold transition-colors cursor-pointer",
                        f.durationMode === "custom"
                          ? "bg-[#116f7c] text-white shadow-xs"
                          : "text-[#33465c] hover:bg-white/80 hover:text-[#172b4d]",
                      )}
                    >
                      Khác
                    </button>
                  </div>
                  {f.durationMode === "custom" && (
                    <div className="w-36">
                      <NumberStepperField
                        label="Số phút"
                        value={f.thoiLuongPhut}
                        onChange={(n) => setField("thoiLuongPhut", n)}
                        min={30}
                        max={240}
                        step={15}
                        suffix="phút"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <AvailabilityIntervalPicker
              label="Lịch học mong muốn *"
              value={f.khungGioSlots}
              onChange={(slots) => setField("khungGioSlots", slots)}
              minDurationMinutes={f.thoiLuongPhut}
              error={errors.khungGioSlots}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="flex items-end gap-1.5">
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => stepBudget(-BUDGET_STEP)}
                    disabled={!f.nganSachMoiBuoi || f.nganSachMoiBuoi <= 0}
                    aria-label="Giảm ngân sách 50.000 ₫"
                    className="h-[42px] w-10 shrink-0"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <CurrencyField
                    label="Ngân sách dự kiến / buổi (không bắt buộc)"
                    value={f.nganSachMoiBuoi}
                    onChange={(val) => setField("nganSachMoiBuoi", val)}
                    suffix="₫ / buổi"
                    className="flex-1"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => stepBudget(BUDGET_STEP)}
                    aria-label="Tăng ngân sách 50.000 ₫"
                    className="h-[42px] w-10 shrink-0"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {BUDGET_PRESETS.map((amount) => {
                    const active = f.nganSachMoiBuoi === amount;
                    return (
                      <button
                        key={amount}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setField("nganSachMoiBuoi", amount)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                          active
                            ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                            : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
                        )}
                      >
                        {amount.toLocaleString("vi-VN")} ₫
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={f.nganSachMoiBuoi === null}
                    onClick={() => setField("nganSachMoiBuoi", null)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                      f.nganSachMoiBuoi === null
                        ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                        : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
                    )}
                  >
                    Thỏa thuận
                  </button>
                </div>
              </div>
              <DateField
                label="Ngày muốn bắt đầu (không bắt buộc)"
                min={todayIso}
                value={f.batDau}
                onChange={(e) => setField("batDau", e.target.value)}
              />
            </div>
          </section>

          {/* Card 5: Xác nhận */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-[#33465c]">
              <input
                type="checkbox"
                checked={f.dongY}
                onChange={(e) => setField("dongY", e.target.checked)}
                className="mt-1 size-4 shrink-0 accent-[#116f7c]"
              />
              <span>
                Tôi đồng ý cho PeasyEdu xử lý dữ liệu cá nhân theo chính sách bảo mật để tạo tài khoản và giới thiệu gia sư phù hợp *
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

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                size="lg"
                isLoading={submitMutation.isPending}
              >
                Gửi yêu cầu tìm gia sư
              </Button>
              <Link href="/" className={buttonClasses("secondary", false, "lg")}>
                Hủy
              </Link>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
          <section className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Tóm tắt đăng ký
            </h2>
            <dl className="flex flex-col gap-3 text-xs">
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Học viên</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {learnerName || "Chưa nhập"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Môn & lớp</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {selectedSubject ? `${selectedSubject.tenMon} — ${f.lop}` : f.lop}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Hình thức</dt>
                <dd className="text-right font-semibold text-[#172b4d]">
                  {needsAddress
                    ? `Tại nhà${f.khuVuc.trim() ? ` (${f.khuVuc.trim()})` : ""}`
                    : "Trực tuyến"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#e3e8f0] pb-2.5">
                <dt className="text-[#52677d]">Thời lượng</dt>
                <dd className="text-right font-semibold tabular-nums text-[#172b4d]">
                  {f.soBuoiMoiTuan} buổi/tuần, {f.thoiLuongPhut} phút/buổi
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
        </aside>
      </form>
    </div>
  );
}

export default function YeuCauTimGiaSuPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8fa] text-[#33465c]">
      <PublicNavbar />
      <main className="flex-1 px-4 py-10 sm:px-8 lg:py-12">
        <Suspense fallback={null}>
          <PublicRequestIntakeContent />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
