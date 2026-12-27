"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2, FileUp, Info } from "lucide-react";
import {
  CapHoc,
  GioiTinh,
  HinhThucDay,
  LoaiHoSoNangLuc,
  MucDichUpload,
} from "@/api/generated/model";
import {
  useStorageCreateUploadUrl,
  useTutorsApply,
} from "@/api/generated/peasyApi";
import {
  AvailabilityIntervalPicker,
  formatAvailabilitySummary,
  type KhungGioSlot,
} from "@/components/common/availability-picker";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  CurrencyField,
  DateField,
  Field,
  PasswordField,
  SelectField,
  TextareaField,
} from "@/components/ui/field";
import { extractApiError } from "@/lib/api-error";
import { ALL_CAP_HOC, CAP_HOC_LABEL, isValidEmail } from "@/lib/auth-labels";
import {
  uploadFileToStorage,
  validateUploadFile,
} from "@/lib/storage-upload";
import { useActiveSubjectCatalog } from "@/lib/subject-catalog";
import { KHU_VUC_SUGGESTIONS } from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";
import { PHONE_ERROR, isValidPhone, normalizePhone } from "@/lib/yeu-cau/data";
import { isMockingEnabled } from "@/mocks/init";

type Errors = Partial<Record<string, string>>;
type FileSlotKey = "bangCap" | "chanDung" | "cccdTruoc" | "cccdSau";

export default function UngTuyenGiaSuPage() {
  const applyMutation = useTutorsApply();
  const createUploadUrlMutation = useStorageCreateUploadUrl();
  const { subjects } = useActiveSubjectCatalog();

  const [files, setFiles] = useState<Record<FileSlotKey, File | null>>({
    bangCap: null,
    chanDung: null,
    cccdTruoc: null,
    cccdSau: null,
  });
  const uploadedPathsRef = useRef<
    Partial<Record<FileSlotKey, { file: File; path: string }>>
  >({});
  const [isUploading, setIsUploading] = useState(false);

  const [f, setF] = useState({
    hoTen: "",
    ngaySinh: "",
    gioiTinh: GioiTinh.NU as GioiTinh,
    soCccd: "",
    soDienThoai: "",
    email: "",
    matKhau: "",
    diaChi: "",
    trinhDo: "Sinh viên Sư phạm",
    truongDaoTao: "",
    chuyenNganh: "",
    nienKhoa: "",
    kinhNghiem: "",
    gioiThieu: "",
    hinhThucDay: HinhThucDay.CA_HAI as HinhThucDay,
    khuVucNhanDay: [] as string[],
    selectedSubjectIds: [] as number[],
    selectedCapHoc: [CapHoc.THCS] as CapHoc[],
    lichRanh: [] as KhungGioSlot[],
    thuLaoMongMuon: null as number | null,
    checkAccurate: false,
    checkVerify: false,
    checkConsent: false,
  });

  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState("");
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const setField = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
    setSubmitError("");
  };

  const toggleItem = <T,>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const todayIso = useSyncExternalStore(
    () => () => {},
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    },
    () => undefined,
  );

  const needsDistrict =
    f.hinhThucDay === HinhThucDay.TAI_NHA || f.hinhThucDay === HinhThucDay.CA_HAI;

  const attachedCount = [
    files.bangCap,
    files.cccdTruoc,
    files.cccdSau,
    files.chanDung,
  ].filter(Boolean).length;

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.hoTen.trim()) e.hoTen = "Nhập họ và tên đầy đủ";
    if (!f.ngaySinh) e.ngaySinh = "Chọn ngày sinh";
    if (!/^\d{12}$/.test(f.soCccd.replace(/\D/g, ""))) {
      e.soCccd = "Số CCCD phải gồm đúng 12 chữ số";
    }
    if (!isValidPhone(f.soDienThoai)) e.soDienThoai = PHONE_ERROR;
    if (!isValidEmail(f.email)) e.email = "Nhập địa chỉ email hợp lệ";
    if (f.matKhau.trim().length < 8 || f.matKhau.length > 72) {
      e.matKhau = "Mật khẩu từ 8 đến 72 ký tự";
    }
    if (!f.diaChi.trim()) e.diaChi = "Nhập địa chỉ cư trú hiện tại";
    if (!f.truongDaoTao.trim()) e.truongDaoTao = "Nhập tên trường đào tạo";
    if (!f.chuyenNganh.trim()) e.chuyenNganh = "Nhập chuyên ngành đào tạo";
    if (f.selectedSubjectIds.length === 0) {
      e.selectedSubjectIds = "Chọn ít nhất 1 môn có thể giảng dạy";
    }
    if (f.selectedCapHoc.length === 0) {
      e.selectedCapHoc = "Chọn ít nhất 1 cấp học nhận dạy";
    }
    if (needsDistrict && f.khuVucNhanDay.length === 0) {
      e.khuVucNhanDay = "Chọn ít nhất 1 khu vực có thể đến dạy tại nhà";
    }
    if (f.lichRanh.length === 0) {
      e.lichRanh = "Thêm ít nhất 1 khung giờ rảnh trong tuần";
    }
    if (!files.bangCap || !files.cccdTruoc || !files.cccdSau || !files.chanDung) {
      e.files = "Đính kèm đủ 4 tệp minh chứng (văn bằng, CCCD 2 mặt và ảnh chân dung)";
    }
    if (!f.checkAccurate || !f.checkVerify || !f.checkConsent) {
      e.consents = "Vui lòng đánh dấu xác nhận đầy đủ cả 3 cam kết trước khi gửi hồ sơ";
    }
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError("");
    const nextErrs = validate();
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    const cccdDigits = f.soCccd.replace(/\D/g, "");
    const phoneDigits = normalizePhone(f.soDienThoai);

    const ensureUploaded = async (
      slot: FileSlotKey,
      mucDich: MucDichUpload,
    ): Promise<string> => {
      const file = files[slot];
      if (!file) {
        throw new Error("Thiếu tệp minh chứng bắt buộc.");
      }
      const cached = uploadedPathsRef.current[slot];
      if (cached && cached.file === file) {
        return cached.path;
      }
      const path = await uploadFileToStorage(file, mucDich, (data) =>
        createUploadUrlMutation.mutateAsync({ data }),
      );
      uploadedPathsRef.current[slot] = { file, path };
      return path;
    };

    try {
      setIsUploading(true);
      let cccdTruocPath: string;
      let cccdSauPath: string;
      let chanDungPath: string;
      let bangCapPath: string;

      if (isMockingEnabled) {
        cccdTruocPath = `ung-tuyen/mock/${files.cccdTruoc!.name}`;
        cccdSauPath = `ung-tuyen/mock/${files.cccdSau!.name}`;
        chanDungPath = `ung-tuyen/mock/${files.chanDung!.name}`;
        bangCapPath = `ung-tuyen/mock/${files.bangCap!.name}`;
      } else {
        [cccdTruocPath, cccdSauPath, chanDungPath, bangCapPath] =
          await Promise.all([
            ensureUploaded("cccdTruoc", MucDichUpload.CCCD_MAT_TRUOC),
            ensureUploaded("cccdSau", MucDichUpload.CCCD_MAT_SAU),
            ensureUploaded("chanDung", MucDichUpload.ANH_CHAN_DUNG),
            ensureUploaded("bangCap", MucDichUpload.GIAY_TO_NANG_LUC),
          ]);
      }
      setIsUploading(false);

      const result = await applyMutation.mutateAsync({
        data: {
          hoTen: f.hoTen.trim(),
          ngaySinh: f.ngaySinh,
          gioiTinh: f.gioiTinh,
          soCccd: cccdDigits,
          anhCccdMatTruoc: cccdTruocPath,
          anhCccdMatSau: cccdSauPath,
          soDienThoai: phoneDigits,
          email: f.email.trim(),
          diaChi: f.diaChi.trim(),
          anhChanDung: chanDungPath,
          trinhDo: f.trinhDo,
          truongDaoTao: f.truongDaoTao.trim(),
          chuyenNganh: f.chuyenNganh.trim(),
          nienKhoa: f.nienKhoa.trim() || "2020–2024",
          hinhThucDay: f.hinhThucDay,
          khuVucNhanDay: needsDistrict ? f.khuVucNhanDay : ["Trực tuyến"],
          thuLaoMongMuon: f.thuLaoMongMuon ?? undefined,
          gioiThieu: f.gioiThieu.trim() || undefined,
          kinhNghiem: f.kinhNghiem.trim() || undefined,
          monDay: f.selectedSubjectIds.map((monHocId) => {
            const sub = subjects.find((s) => s.id === monHocId);
            const validCaps = sub
              ? f.selectedCapHoc.filter((c) => sub.capHocApDung.includes(c))
              : f.selectedCapHoc;
            return {
              monHocId,
              capHoc: validCaps.length > 0 ? validCaps : [sub?.capHocApDung[0] ?? CapHoc.THCS],
            };
          }),
          lichRanh: f.lichRanh,
          hoSoNangLuc: [
            {
              loai: LoaiHoSoNangLuc.BANG_TOT_NGHIEP,
              ten: files.bangCap!.name,
              noiCap: f.truongDaoTao.trim(),
              ngayCap: todayIso ?? "2024-06-15",
              tep: bangCapPath,
            },
          ],
          matKhau: f.matKhau,
          dongYXuLyDuLieu: true,
        },
      });
      if (result?.ma) setSubmittedCode(result.ma);
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setIsUploading(false);
      if (isMockingEnabled) {
        setIsSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setSubmitError(
        extractApiError(
          err,
          "Không thể tải tài liệu hoặc gửi hồ sơ. Vui lòng kiểm tra lại và thử lại.",
        ).message,
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8fa] text-[#33465c]">
      <PublicNavbar />

      <main className="flex-1 px-4 py-10 sm:px-8 lg:py-12">
        {isSubmitted ? (
          <div className="mx-auto max-w-[680px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ecfdf3] text-[#166534]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#172b4d]">
              Đã tiếp nhận hồ sơ ứng tuyển{submittedCode ? ` (${submittedCode})` : ""}
            </h1>
            <p className="max-w-lg text-sm leading-6 text-[#52677d]">
              Tài khoản gia sư theo số điện thoại <strong className="text-[#172b4d]">{normalizePhone(f.soDienThoai)}</strong> đã được khởi tạo ở trạng thái <strong>Chờ duyệt</strong>. Điều phối viên sẽ kiểm tra văn bằng và liên hệ trong 48 giờ làm việc.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/login" className={buttonClasses("default", false, "lg")}>
                Đăng nhập cổng gia sư
              </Link>
              <Link href="/" className={buttonClasses("secondary", false, "lg")}>
                Về trang chủ
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-[1120px] flex flex-col gap-7">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl sm:text-[32px] sm:leading-[42px] font-semibold text-[#172b4d]">
                Ứng tuyển gia sư
              </h1>
              <p className="text-sm leading-[22px] text-[#52677d]">
                Hoàn tất hồ sơ chuyên môn, minh chứng văn bằng và khung giờ rảnh để nhận lời mời lớp phù hợp từ PeasyEdu.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_330px]"
            >
              <div className="flex flex-col gap-5">
                {/* Card 1: Thông tin cá nhân & tài khoản */}
                <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-[#172b4d]">
                    1. Thông tin cá nhân & tài khoản đăng nhập
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Họ và tên *"
                      placeholder="Nhập họ và tên đầy đủ"
                      value={f.hoTen}
                      onChange={(e) => setField("hoTen", e.target.value)}
                      error={errors.hoTen}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <DateField
                        label="Ngày sinh *"
                        max={todayIso}
                        value={f.ngaySinh}
                        onChange={(e) => setField("ngaySinh", e.target.value)}
                        error={errors.ngaySinh}
                      />
                      <SelectField
                        variant="auth"
                        label="Giới tính *"
                        value={f.gioiTinh}
                        onChange={(e) =>
                          setField("gioiTinh", e.target.value as GioiTinh)
                        }
                      >
                        <option value={GioiTinh.NU}>Nữ</option>
                        <option value={GioiTinh.NAM}>Nam</option>
                      </SelectField>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Số điện thoại (tên đăng nhập) *"
                      type="tel"
                      inputMode="tel"
                      placeholder="0901234567"
                      value={f.soDienThoai}
                      onChange={(e) => setField("soDienThoai", e.target.value)}
                      error={errors.soDienThoai}
                    />
                    <Field
                      label="Email *"
                      type="email"
                      placeholder="gia.su@email.com"
                      value={f.email}
                      onChange={(e) => setField("email", e.target.value)}
                      error={errors.email}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Số CCCD (12 chữ số) *"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="079200001234"
                      hint="Chỉ nhân sự xác minh được xem, tự động che khi hiển thị"
                      value={f.soCccd}
                      onChange={(e) => setField("soCccd", e.target.value)}
                      error={errors.soCccd}
                    />
                    <PasswordField
                      label="Mật khẩu cổng gia sư *"
                      placeholder="Tối thiểu 8 ký tự"
                      value={f.matKhau}
                      onChange={(e) => setField("matKhau", e.target.value)}
                      error={errors.matKhau}
                    />
                  </div>

                  <Field
                    label="Địa chỉ cư trú hiện tại *"
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, TP.HCM"
                    value={f.diaChi}
                    onChange={(e) => setField("diaChi", e.target.value)}
                    error={errors.diaChi}
                  />
                </section>

                {/* Card 2: Học vấn & năng lực giảng dạy */}
                <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-[#172b4d]">
                    2. Học vấn & chuyên môn giảng dạy
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SelectField
                      variant="auth"
                      label="Trình độ / Nghề nghiệp hiện tại *"
                      value={f.trinhDo}
                      onChange={(e) => setField("trinhDo", e.target.value)}
                    >
                      <option value="Sinh viên Sư phạm">Sinh viên Sư phạm</option>
                      <option value="Sinh viên Đại học">Sinh viên Đại học</option>
                      <option value="Cử nhân / Kỹ sư">Cử nhân / Kỹ sư</option>
                      <option value="Thạc sĩ">Thạc sĩ</option>
                      <option value="Giáo viên tự do">Giáo viên tự do</option>
                    </SelectField>
                    <Field
                      label="Niên khóa / Năm tốt nghiệp"
                      placeholder="Ví dụ: 2021–2025 hoặc 2023"
                      value={f.nienKhoa}
                      onChange={(e) => setField("nienKhoa", e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Trường đào tạo *"
                      placeholder="Ví dụ: Đại học Sư phạm TP.HCM"
                      value={f.truongDaoTao}
                      onChange={(e) => setField("truongDaoTao", e.target.value)}
                      error={errors.truongDaoTao}
                    />
                    <Field
                      label="Chuyên ngành *"
                      placeholder="Ví dụ: Sư phạm Toán học"
                      value={f.chuyenNganh}
                      onChange={(e) => setField("chuyenNganh", e.target.value)}
                      error={errors.chuyenNganh}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-[#33465c]">
                      Môn nhận giảng dạy *
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {subjects.map((s) => {
                        const checked = f.selectedSubjectIds.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() =>
                              setField(
                                "selectedSubjectIds",
                                toggleItem(f.selectedSubjectIds, s.id),
                              )
                            }
                            className={cn(
                              "rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                              checked
                                ? "bg-[#116f7c] text-white"
                                : "border border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
                            )}
                          >
                            {s.tenMon}
                          </button>
                        );
                      })}
                    </div>
                    {errors.selectedSubjectIds && (
                      <p role="alert" className="text-xs text-[#b81c1c]">
                        {errors.selectedSubjectIds}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium text-[#33465c]">
                      Cấp học nhận dạy *
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ALL_CAP_HOC.map((cap) => {
                        const checked = f.selectedCapHoc.includes(cap);
                        return (
                          <button
                            key={cap}
                            type="button"
                            aria-pressed={checked}
                            onClick={() =>
                              setField(
                                "selectedCapHoc",
                                toggleItem(f.selectedCapHoc, cap),
                              )
                            }
                            className={cn(
                              "rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                              checked
                                ? "bg-[#116f7c] text-white"
                                : "border border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
                            )}
                          >
                            {CAP_HOC_LABEL[cap]}
                          </button>
                        );
                      })}
                    </div>
                    {errors.selectedCapHoc && (
                      <p role="alert" className="text-xs text-[#b81c1c]">
                        {errors.selectedCapHoc}
                      </p>
                    )}
                  </div>

                  <Field
                    label="Kinh nghiệm giảng dạy (không bắt buộc)"
                    placeholder="Ví dụ: 2 năm kèm học sinh lớp 8–9 ôn thi tuyển sinh 10"
                    value={f.kinhNghiem}
                    onChange={(e) => setField("kinhNghiem", e.target.value)}
                  />

                  <TextareaField
                    variant="auth"
                    label="Phương pháp & giới thiệu bản thân (không bắt buộc)"
                    rows={3}
                    placeholder="Chia sẻ ngắn gọn cách truyền đạt, kèm bài tập và theo sát học viên"
                    value={f.gioiThieu}
                    onChange={(e) => setField("gioiThieu", e.target.value)}
                  />
                </section>

                {/* Card 3: Hình thức, khu vực, lịch rảnh & thù lao */}
                <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-[#172b4d]">
                    3. Khu vực, lịch rảnh & mức thù lao mong muốn
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SelectField
                      variant="auth"
                      label="Hình thức nhận dạy *"
                      value={f.hinhThucDay}
                      onChange={(e) =>
                        setField("hinhThucDay", e.target.value as HinhThucDay)
                      }
                    >
                      <option value={HinhThucDay.CA_HAI}>
                        Cả dạy tại nhà và trực tuyến
                      </option>
                      <option value={HinhThucDay.TAI_NHA}>Chỉ dạy tại nhà</option>
                      <option value={HinhThucDay.ONLINE}>Chỉ dạy trực tuyến</option>
                    </SelectField>

                    <CurrencyField
                      label="Thù lao mong muốn / buổi 90 phút"
                      value={f.thuLaoMongMuon}
                      onChange={(val) => setField("thuLaoMongMuon", val)}
                      suffix="₫ / buổi"
                      placeholder="Ví dụ: 200.000"
                    />
                  </div>

                  {needsDistrict && (
                    <div className="flex flex-col gap-2">
                      <span className="text-[13px] font-medium text-[#33465c]">
                        Khu vực nhận dạy tại nhà *
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {KHU_VUC_SUGGESTIONS.map((kv) => {
                          const checked = f.khuVucNhanDay.includes(kv);
                          return (
                            <button
                              key={kv}
                              type="button"
                              aria-pressed={checked}
                              onClick={() =>
                                setField(
                                  "khuVucNhanDay",
                                  toggleItem(f.khuVucNhanDay, kv),
                                )
                              }
                              className={cn(
                                "rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                                checked
                                  ? "bg-[#116f7c] text-white"
                                  : "border border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
                              )}
                            >
                              {kv}
                            </button>
                          );
                        })}
                      </div>
                      {errors.khuVucNhanDay && (
                        <p role="alert" className="text-xs text-[#b81c1c]">
                          {errors.khuVucNhanDay}
                        </p>
                      )}
                    </div>
                  )}

                  <AvailabilityIntervalPicker
                    label="Khung giờ rảnh có thể nhận lớp *"
                    value={f.lichRanh}
                    onChange={(slots) => setField("lichRanh", slots)}
                    error={errors.lichRanh}
                  />
                </section>

                {/* Card 4: Tệp minh chứng thực tế */}
                <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="text-base font-semibold text-[#172b4d]">
                      4. Tài liệu minh chứng bắt buộc
                    </h2>
                    <p className="text-xs text-[#52677d]">
                      Văn bằng hỗ trợ PDF, JPG, PNG, WEBP; ảnh chân dung và CCCD hỗ trợ JPG, PNG, WEBP (tối đa 15 MB mỗi tệp)
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {(
                      [
                        {
                          id: "file-bang",
                          slot: "bangCap" as FileSlotKey,
                          mucDich: MucDichUpload.GIAY_TO_NANG_LUC,
                          label: "Bằng tốt nghiệp / Thẻ sinh viên *",
                          accept: ".pdf,.jpg,.jpeg,.png,.webp",
                        },
                        {
                          id: "file-chan-dung",
                          slot: "chanDung" as FileSlotKey,
                          mucDich: MucDichUpload.ANH_CHAN_DUNG,
                          label: "Ảnh chân dung rõ mặt *",
                          accept: ".jpg,.jpeg,.png,.webp",
                        },
                        {
                          id: "file-cccd-truoc",
                          slot: "cccdTruoc" as FileSlotKey,
                          mucDich: MucDichUpload.CCCD_MAT_TRUOC,
                          label: "Ảnh CCCD mặt trước *",
                          accept: ".jpg,.jpeg,.png,.webp",
                        },
                        {
                          id: "file-cccd-sau",
                          slot: "cccdSau" as FileSlotKey,
                          mucDich: MucDichUpload.CCCD_MAT_SAU,
                          label: "Ảnh CCCD mặt sau *",
                          accept: ".jpg,.jpeg,.png,.webp",
                        },
                      ] as const
                    ).map((item) => {
                      const chosen = files[item.slot]?.name ?? "";
                      return (
                        <div key={item.id} className="flex flex-col gap-1.5">
                          <label
                            htmlFor={item.id}
                            className="text-[13px] font-medium text-[#33465c]"
                          >
                            {item.label}
                          </label>
                          <label
                            htmlFor={item.id}
                            className={cn(
                              "flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-dashed px-3.5 py-3 text-xs transition-colors",
                              chosen
                                ? "border-[#166534]/50 bg-[#ecfdf3] text-[#166534]"
                                : "border-[#bac7d6] bg-[#f5f8fa] text-[#52677d] hover:border-[#116f7c]",
                            )}
                          >
                            <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="truncate font-medium">
                              {chosen || "Chọn tệp từ thiết bị"}
                            </span>
                            <input
                              id={item.id}
                              type="file"
                              accept={item.accept}
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const fileErr = validateUploadFile(file, item.mucDich);
                                if (fileErr) {
                                  setErrors((prev) => ({ ...prev, files: fileErr }));
                                  e.target.value = "";
                                  return;
                                }
                                delete uploadedPathsRef.current[item.slot];
                                setFiles((prev) => ({ ...prev, [item.slot]: file }));
                                setErrors((prev) => ({ ...prev, files: undefined }));
                                setSubmitError("");
                              }}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>

                  {errors.files && (
                    <p role="alert" className="text-xs text-[#b81c1c]">
                      {errors.files}
                    </p>
                  )}
                </section>
              </div>

              {/* Cột phải: Xác nhận cam kết & nộp hồ sơ */}
              <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
                <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
                  <h2 className="text-base font-semibold text-[#172b4d]">
                    Kiểm tra & gửi hồ sơ
                  </h2>

                  <div className="rounded-[8px] bg-[#f5f8fa] p-3 text-xs text-[#33465c] space-y-1.5">
                    <p className="flex justify-between">
                      <span className="text-[#52677d]">Tài liệu đính kèm</span>
                      <strong className="tabular-nums text-[#172b4d]">
                        {attachedCount}/4 tệp
                      </strong>
                    </p>
                    <p className="flex justify-between gap-2">
                      <span className="text-[#52677d]">Lịch rảnh</span>
                      <span className="text-right font-medium text-[#172b4d]">
                        {formatAvailabilitySummary(f.lichRanh)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 text-xs leading-5 text-[#33465c]">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={f.checkAccurate}
                        onChange={(e) => setField("checkAccurate", e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-[#116f7c]"
                      />
                      <span>Tôi cam đoan thông tin kê khai là trung thực và chính xác *</span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={f.checkVerify}
                        onChange={(e) => setField("checkVerify", e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-[#116f7c]"
                      />
                      <span>Tôi đồng ý để trung tâm đối chiếu văn bằng và kinh nghiệm *</span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={f.checkConsent}
                        onChange={(e) => setField("checkConsent", e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-[#116f7c]"
                      />
                      <span>
                        Tôi đồng ý cho PeasyEdu xử lý dữ liệu cá nhân, bao gồm giấy tờ định danh, nhằm phục vụ xét duyệt hồ sơ gia sư *
                      </span>
                    </label>
                  </div>

                  {errors.consents && (
                    <p role="alert" className="text-xs text-[#b81c1c]">
                      {errors.consents}
                    </p>
                  )}

                  {submitError && (
                    <p role="alert" className="text-xs text-[#b81c1c]">
                      {submitError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    isLoading={isUploading || applyMutation.isPending}
                  >
                    {isUploading ? "Đang tải tài liệu lên..." : "Gửi hồ sơ ứng tuyển"}
                  </Button>
                </section>

                <section className="flex flex-col gap-2 rounded-[12px] border border-[#dce4eb] bg-white p-5 text-xs leading-5 text-[#52677d]">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#172b4d]">
                    <Info className="h-4 w-4 text-[#116f7c]" aria-hidden="true" />
                    Quy trình xét duyệt
                  </div>
                  <p>1. Kiểm tra văn bằng và giấy tờ định danh trong 24–48 giờ</p>
                  <p>2. Trao đổi ngắn qua điện thoại với điều phối viên</p>
                  <p>3. Kích hoạt tài khoản để nhận lời mời lớp phù hợp</p>
                </section>
              </aside>
            </form>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
