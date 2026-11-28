"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { gopKhungGio, normalizePhone } from "@/lib/yeu-cau/data";
import {
  KENH_TIEP_NHAN,
  TAI_KHOAN_GIA_DINH,
  timHoSoTheoSdt,
  useMockState,
  type YeuCauForm,
} from "@/lib/yeu-cau/store";

const MON_HOC = ["Toán", "Ngữ văn", "Tiếng Anh", "Vật lý", "Hóa học", "Sinh học"];
const LOP = Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`);
const KHUNG_GIO = [
  "Thứ 2 18:30–20:00",
  "Thứ 3 18:30–20:00",
  "Thứ 4 18:30–20:00",
  "Thứ 5 18:30–20:00",
  "Thứ 6 18:30–20:00",
  "Thứ 7 08:00–11:30",
];
const NEW_PARENT = "__new__";

function parseMoney(v: string): number | null {
  const d = v.replace(/\D/g, "");
  return d ? Number(d) : null;
}
const vnd = (n: number | null) => (n === null ? "—" : `${n.toLocaleString("vi-VN")} ₫`);

type Errors = Partial<Record<string, string>>;

export interface YeuCauFormValues {
  hocVien: string;
  kenh: string;
  form: YeuCauForm;
  /** Mã PH đã có (null khi dùng `phuHuynhMoi`). */
  phuHuynhMa: string | null;
  phuHuynhMoi?: { hoTen: string; soDienThoai: string; email: string };
}

interface Props {
  mode: "family" | "dieu-phoi";
  nextCode: string;
  /** Trả về chuỗi lỗi (hiển thị dưới nút gửi) hoặc không trả gì nếu thành công. */
  onSubmit: (v: YeuCauFormValues) => string | void;
}

/** Form tạo yêu cầu tìm gia sư, dùng cho cả Gia đình (tự gửi) và Điều phối (nhập thay phụ huynh). */
export function YeuCauFormView({ mode, nextCode, onSubmit }: Props) {
  const coordinator = mode === "dieu-phoi";
  const { hoSo } = useMockState();
  const [f, setF] = useState({
    hocVien: "Lê Hoàng Nam",
    lop: "Lớp 8",
    truong: "THCS Đống Đa",
    mon: "Toán",
    mucTieu: "Củng cố đại số, hạn chế nhầm dấu, đạt từ 8 điểm cuối học kỳ I.",
    mucHienTai: "Điểm gần nhất 6,5 / 10 · Cần củng cố nền tảng",
    khuVuc: "Phường 25, Bình Thạnh, TP.HCM",
    hinhThuc: "TAI_NHA",
    hinhThucLop: "1_KEM_1",
    khungGio: ["Thứ 3 18:30–20:00", "Thứ 5 18:30–20:00"],
    soBuoi: "2 buổi / tuần · 90 phút",
    batDau: "2026-11-03",
    nganSachMin: "230.000 ₫",
    nganSachMax: "300.000 ₫",
    diaChi: coordinator ? "25/4 Nguyễn Xí, Phường 25, Bình Thạnh" : "",
    dongY: true,
    kenh: "Hotline",
    phuHuynhMa: TAI_KHOAN_GIA_DINH.ma as string,
    moiHoTen: "",
    moiSdt: "",
    moiEmail: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState("");

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setSubmitError("");
  };

  const min = parseMoney(f.nganSachMin);
  const max = parseMoney(f.nganSachMax);
  const budgetOk = min !== null && max !== null && max > min;
  const needsAddress = f.hinhThuc === "TAI_NHA";
  const isNew = coordinator && f.phuHuynhMa === NEW_PARENT;
  const selected = coordinator && !isNew ? hoSo.find((h) => h.ma === f.phuHuynhMa) : undefined;
  const dupNew = isNew ? timHoSoTheoSdt(f.moiSdt, { yeuCau: [], hoSo }) : undefined;

  const missing: string[] = [];
  if (needsAddress && !f.diaChi.trim()) missing.push("địa chỉ cụ thể");
  if (!f.dongY) missing.push("đồng ý xử lý dữ liệu");

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.hocVien.trim()) e.hocVien = "Nhập tên học viên.";
    if (!f.mon) e.mon = "Chọn môn cần học.";
    if (!f.mucTieu.trim()) e.mucTieu = "Nhập mục tiêu học tập.";
    if (!f.khuVuc.trim()) e.khuVuc = "Nhập khu vực học.";
    if (f.khungGio.length === 0) e.khungGio = "Chọn ít nhất một khung giờ.";
    if (max === null) e.nganSachMax = "Nhập ngân sách tối đa.";
    else if (min !== null && max <= min) e.nganSachMax = "Ngân sách tối đa phải lớn hơn tối thiểu.";
    if (needsAddress && !f.diaChi.trim()) e.diaChi = "Bổ sung số nhà và tên đường. Địa chỉ chỉ chia sẻ với gia sư đã chọn.";
    if (!f.dongY) e.dongY = coordinator ? "Cần ghi nhận phụ huynh đã đồng ý." : "Cần đồng ý để gửi yêu cầu.";
    if (coordinator && !f.kenh) e.kenh = "Chọn kênh tiếp nhận.";
    if (isNew) {
      if (!f.moiHoTen.trim()) e.moiHoTen = "Nhập họ tên phụ huynh.";
      if (normalizePhone(f.moiSdt).length < 9) e.moiSdt = "Nhập số điện thoại hợp lệ.";
      else if (dupNew) e.moiSdt = `SĐT đã có hồ sơ ${dupNew.ma}. Chọn phụ huynh đó trong danh sách.`;
    }
    return e;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const form: YeuCauForm = {
      truong: f.truong,
      lop: f.lop,
      mon: f.mon,
      mucTieu: f.mucTieu.trim(),
      mucHienTai: f.mucHienTai.trim(),
      khuVuc: f.khuVuc.trim(),
      hinhThuc: f.hinhThuc,
      hinhThucLop: f.hinhThucLop,
      khungGio: f.khungGio,
      batDau: f.batDau,
      soBuoi: f.soBuoi,
      nganSachMin: min,
      nganSachMax: max,
      diaChi: f.diaChi.trim(),
    };
    const err = onSubmit({
      hocVien: f.hocVien.trim(),
      kenh: coordinator ? f.kenh : "Cổng gia đình",
      form,
      phuHuynhMa: coordinator ? (isNew ? null : f.phuHuynhMa) : TAI_KHOAN_GIA_DINH.ma,
      phuHuynhMoi: isNew ? { hoTen: f.moiHoTen.trim(), soDienThoai: f.moiSdt.trim(), email: f.moiEmail.trim() } : undefined,
    });
    if (err) setSubmitError(err);
  };

  const radioCls = "flex cursor-pointer items-center gap-2 text-xs text-[#33465c]";
  const box = "flex flex-col gap-2 rounded-[8px] border border-[#dce4eb] bg-white p-3";
  const card = "flex flex-col gap-5 rounded-[12px] border border-[#dce4eb] bg-white p-6";

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">
          {coordinator ? "Tạo yêu cầu thay phụ huynh" : "Tìm gia sư phù hợp cho con"}
        </h1>
        {coordinator && <span className="rounded-md bg-[#eaf0f5] px-3 py-1.5 text-xs text-[#3d5266]">Điện thoại · Zalo · Trung tâm</span>}
      </div>

      <form noValidate onSubmit={submit} className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          <section className={card}>
            <h2 className="text-base font-semibold text-[#172b4d]">Thông tin học viên</h2>
            {coordinator && (
              <fieldset className={cn(box, errors.kenh && "border-[1.5px] border-[#b81c1c]")}>
                <legend className="sr-only">Kênh tiếp nhận</legend>
                <span className="text-xs text-[#52677d]">Kênh tiếp nhận *</span>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {KENH_TIEP_NHAN.map((k) => (
                    <label key={k} className={radioCls}>
                      <input type="radio" name="kenh" checked={f.kenh === k} onChange={() => set("kenh", k)} className="accent-[#116f7c]" /> {k}
                    </label>
                  ))}
                </div>
                {errors.kenh && <p role="alert" className="text-xs text-[#b81c1c]">{errors.kenh}</p>}
              </fieldset>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Học viên *" value={f.hocVien} onChange={(e) => set("hocVien", e.target.value)} error={errors.hocVien} />
              <SelectField variant="auth" label="Lớp hiện tại *" value={f.lop} onChange={(e) => set("lop", e.target.value)}>
                {LOP.map((l) => <option key={l}>{l}</option>)}
              </SelectField>
              <Field label="Trường" value={f.truong} onChange={(e) => set("truong", e.target.value)} />
              <SelectField variant="auth" label="Môn cần học *" value={f.mon} onChange={(e) => set("mon", e.target.value)} error={errors.mon}>
                {MON_HOC.map((m) => <option key={m}>{m}</option>)}
              </SelectField>
            </div>
            <TextareaField variant="auth" rows={3} label="Mục tiêu học tập *" value={f.mucTieu} onChange={(e) => set("mucTieu", e.target.value)} error={errors.mucTieu} />
            <Field label="Mức hiện tại" value={f.mucHienTai} onChange={(e) => set("mucHienTai", e.target.value)} />
          </section>

          <section className={card}>
            <h2 className="text-base font-semibold text-[#172b4d]">Lịch học &amp; ngân sách</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
              <Field label="Khu vực học *" value={f.khuVuc} onChange={(e) => set("khuVuc", e.target.value)} error={errors.khuVuc} />
              <fieldset className={box}>
                <legend className="sr-only">Hình thức</legend>
                <span className="text-xs text-[#52677d]">Hình thức</span>
                <label className={radioCls}><input type="radio" name="hinhThuc" checked={f.hinhThuc === "TAI_NHA"} onChange={() => set("hinhThuc", "TAI_NHA")} className="accent-[#116f7c]" /> Tại nhà gia đình</label>
                <label className={radioCls}><input type="radio" name="hinhThuc" checked={f.hinhThuc === "ONLINE"} onChange={() => set("hinhThuc", "ONLINE")} className="accent-[#116f7c]" /> Trực tuyến</label>
              </fieldset>
              <fieldset className={box}>
                <legend className="sr-only">Hình thức lớp</legend>
                <span className="text-xs text-[#52677d]">Hình thức lớp</span>
                <label className={radioCls}><input type="radio" name="hinhThucLop" checked={f.hinhThucLop === "1_KEM_1"} onChange={() => set("hinhThucLop", "1_KEM_1")} className="accent-[#116f7c]" /> 1 kèm 1</label>
                <label className={radioCls}><input type="radio" name="hinhThucLop" checked={f.hinhThucLop === "NHOM"} onChange={() => set("hinhThucLop", "NHOM")} className="accent-[#116f7c]" /> Học nhóm (2–5 học viên)</label>
              </fieldset>
            </div>

            <fieldset className={cn(box, errors.khungGio && "border-[1.5px] border-[#b81c1c]")}>
              <legend className="sr-only">Khung giờ có thể học</legend>
              <span className="text-xs text-[#52677d]">Khung giờ có thể học *</span>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {KHUNG_GIO.map((k) => (
                  <label key={k} className={radioCls}>
                    <input
                      type="checkbox"
                      checked={f.khungGio.includes(k)}
                      onChange={(e) => set("khungGio", e.target.checked ? [...f.khungGio, k] : f.khungGio.filter((x) => x !== k))}
                      className="accent-[#116f7c]"
                    />
                    {k}
                  </label>
                ))}
              </div>
              {errors.khungGio && <p role="alert" className="text-xs text-[#b81c1c]">{errors.khungGio}</p>}
            </fieldset>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Số buổi / thời lượng" value={f.soBuoi} onChange={(e) => set("soBuoi", e.target.value)} />
              <Field label="Bắt đầu dự kiến" type="date" value={f.batDau} onChange={(e) => set("batDau", e.target.value)} />
              <Field label="Ngân sách tối thiểu / buổi" inputMode="numeric" value={f.nganSachMin} onChange={(e) => set("nganSachMin", e.target.value)} />
              <Field
                label="Ngân sách tối đa / buổi *"
                inputMode="numeric"
                value={f.nganSachMax}
                onChange={(e) => set("nganSachMax", e.target.value)}
                error={errors.nganSachMax}
                hint={budgetOk ? "Ngân sách hợp lệ: tối đa lớn hơn tối thiểu." : undefined}
              />
            </div>

            {needsAddress && (
              <Field label="Địa chỉ cụ thể *" placeholder="Nhập thông tin..." value={f.diaChi} onChange={(e) => set("diaChi", e.target.value)} error={errors.diaChi} />
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Liên hệ &amp; gửi yêu cầu</h2>

            {coordinator ? (
              <>
                <SelectField variant="auth" label="Phụ huynh *" value={f.phuHuynhMa} onChange={(e) => set("phuHuynhMa", e.target.value)}>
                  {hoSo.map((h) => (
                    <option key={h.ma} value={h.ma}>{h.ma} · {h.hoTen} · {h.soDienThoai}</option>
                  ))}
                  <option value={NEW_PARENT}>+ Phụ huynh mới (tạo hồ sơ kèm theo)</option>
                </SelectField>
                {selected && (
                  <p className="text-sm leading-6 text-[#33465c]">
                    {selected.hoTen} · {selected.soDienThoai}{selected.email ? ` · ${selected.email}` : ""}
                  </p>
                )}
                {isNew && (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <Field label="Họ tên phụ huynh *" value={f.moiHoTen} onChange={(e) => set("moiHoTen", e.target.value)} error={errors.moiHoTen} />
                    <Field label="Số điện thoại *" inputMode="tel" value={f.moiSdt} onChange={(e) => set("moiSdt", e.target.value)} error={errors.moiSdt} />
                    <Field label="Email (không bắt buộc)" type="email" value={f.moiEmail} onChange={(e) => set("moiEmail", e.target.value)} />
                    {dupNew && (
                      <p className="text-xs text-[#9a3412] sm:col-span-3">
                        SĐT này đã có hồ sơ{" "}
                        <Link href={`/dieu-phoi/ho-so/${dupNew.ma}`} className="font-semibold underline">{dupNew.ma}</Link>
                        . Hãy chọn phụ huynh đó trong danh sách thay vì tạo mới.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="text-sm leading-6 text-[#33465c]">
                <p className="text-[#52677d]">Phụ huynh</p>
                <p>{TAI_KHOAN_GIA_DINH.ten} · {TAI_KHOAN_GIA_DINH.soDienThoai} · {TAI_KHOAN_GIA_DINH.email}</p>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-2 text-sm leading-6 text-[#33465c]">
              <input type="checkbox" checked={f.dongY} onChange={(e) => set("dongY", e.target.checked)} aria-invalid={!!errors.dongY} className="mt-1.5 accent-[#116f7c]" />
              <span>
                {coordinator
                  ? "Phụ huynh đã đồng ý trung tâm xử lý dữ liệu cá nhân (điều phối ghi nhận khi liên hệ)."
                  : "Tôi đồng ý để PeasyEdu xử lý dữ liệu cá nhân của tôi và của con (học sinh chưa đủ 18 tuổi) để tư vấn và xếp lớp, theo chính sách bảo mật. Thời điểm đồng ý được ghi nhận."}
              </span>
            </label>
            {errors.dongY && <p role="alert" className="text-xs text-[#b81c1c]">{errors.dongY}</p>}
            {submitError && <p role="alert" className="rounded-[8px] bg-[#fdeeee] px-3 py-2 text-xs text-[#9f2424]">{submitError}</p>}
            <Button type="submit" className="self-start">{coordinator ? "Lưu yêu cầu vào hàng đợi" : "Gửi yêu cầu tìm gia sư"}</Button>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Tóm tắt yêu cầu</h2>
            <dl className="flex flex-col gap-4 text-sm text-[#33465c]">
              <div><dt className="text-xs text-[#52677d]">Học viên / môn</dt><dd>{f.hocVien || "—"} · {f.mon} {f.lop.replace("Lớp ", "")}</dd></div>
              <div><dt className="text-xs text-[#52677d]">Lịch mong muốn</dt><dd>{f.khungGio.length ? gopKhungGio(f.khungGio) : "—"}</dd></div>
              <div><dt className="text-xs text-[#52677d]">Ngân sách</dt><dd>{vnd(min)}–{vnd(max)} / buổi</dd></div>
              <div><dt className="text-xs text-[#52677d]">Sau khi gửi</dt><dd>Mã dự kiến {nextCode}</dd></div>
            </dl>
            {missing.length > 0 ? (
              <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-3 py-3 text-xs leading-[18px] text-[#155e75]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <div>
                  <p>Còn thiếu {missing.join(", ")}</p>
                  <p>Hoàn tất trường được đánh dấu để gửi yêu cầu.</p>
                </div>
              </div>
            ) : (
              coordinator && (
                <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-3 py-3 text-xs leading-[18px] text-[#155e75]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <p>Sẵn sàng lưu</p>
                    <p>Các trường bắt buộc đã đủ; yêu cầu sẽ vào hàng đợi tiếp nhận.</p>
                  </div>
                </div>
              )
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Gia đình sẽ được hỗ trợ thế nào?</h2>
            <ol className="flex flex-col gap-3 text-sm text-[#33465c]">
              <li>1. Điều phối xác nhận nhu cầu.</li>
              <li>2. Nhận tối đa 3 gia sư đã xác minh.</li>
              <li>3. Gia đình chọn và học thử.</li>
              <li>4. Thống nhất lịch, mở lớp chính thức.</li>
            </ol>
          </section>
          <Link href={coordinator ? "/dieu-phoi/yeu-cau" : "/gia-dinh/yeu-cau"} className="text-xs text-[#116f7c] hover:underline">
            ← {coordinator ? "Về danh sách yêu cầu" : "Danh sách yêu cầu của gia đình"}
          </Link>
        </aside>
      </form>
    </div>
  );
}
