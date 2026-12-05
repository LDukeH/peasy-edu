"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Info } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge, RequestStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import {
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
} from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  ghiNhanKhongTimDuoc,
  guiDeXuat,
  luuDeXuatNhap,
  useStoreReady,
  useYeuCau,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";
import {
  DANH_SACH_GIA_SU,
  MON_GHEP,
  QUAN_GHEP,
  TRONG_SO,
  canhBaoTT29,
  duDieuKien,
  lichTrungKhop,
  tongDiem,
  type BoLoc,
  type GiaSuUngVien,
  type YeuCauGhep,
} from "@/lib/yeu-cau/tutors";

const MAX_DE_XUAT = 3;
const TOP_HIEN_THI = 3;
const vnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

const CHECKS: Array<{ key: keyof Omit<BoLoc, "mon" | "quan">; label: string }> = [
  { key: "bangCap", label: "Đã xác minh bằng cấp" },
  { key: "kinhNghiem", label: "Kinh nghiệm giảng dạy từ 2 năm" },
  { key: "khongTrungLich", label: "Không trùng lịch đang dạy" },
  { key: "hinhThuc", label: "Đáp ứng hình thức học" },
  { key: "soLop", label: "Số lớp đang dạy dưới 5 lớp" },
];

export function GhepGiaSu({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const rec = useYeuCau(ma);
  if (!ready) return <LoadingSkeleton variant="detail" />;
  if (!rec) {
    return (
      <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">
          Không tìm thấy yêu cầu {ma}
        </h1>
        <Link
          href="/dieu-phoi/yeu-cau"
          className={cn(buttonClasses("default"), "self-center")}
        >
          Về danh sách yêu cầu
        </Link>
      </div>
    );
  }
  return <Noi key={rec.ma} rec={rec} />;
}

function Noi({ rec }: { rec: YeuCauRecord }) {
  const router = useRouter();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const by = user?.hoTen ?? DIEU_PHOI_HIEN_TAI.ten;

  const req: YeuCauGhep = {
    mon: rec.mon,
    quan: rec.khuVuc,
    nganSachMax: rec.nganSachMoiBuoi || rec.nganSachMax || 500000,
    hinhThuc: rec.form?.hinhThuc ?? rec.hinhThucHoc ?? "TAI_NHA",
    khungGio: rec.form?.khungGio ?? [],
    truong: rec.truong,
  };
  const online = req.hinhThuc === "ONLINE";
  const macDinh: BoLoc = {
    mon: MON_GHEP.includes(req.mon) ? req.mon : MON_GHEP[0]!,
    quan: online ? "" : req.quan,
    bangCap: true,
    kinhNghiem: true,
    khongTrungLich: true,
    hinhThuc: true,
    soLop: true,
  };

  const [draft, setDraft] = useState<BoLoc>(macDinh);
  const [applied, setApplied] = useState<BoLoc>(macDinh);
  const [chon, setChon] = useState<string[]>(rec.deXuat?.tutorIds ?? []);
  const [loiNhan, setLoiNhan] = useState(rec.deXuat?.loiNhan ?? "");
  const [xemThem, setXemThem] = useState(false);
  const [luu, setLuu] = useState(false);
  const [khongTim, setKhongTim] = useState(false);
  const [lyDo, setLyDo] = useState("");

  const choPhep =
    !isManagerReadOnly &&
    (rec.trangThai === "DANG_TIM_GS" || rec.trangThai === "DA_DE_XUAT");

  const ketQua = useMemo(
    () =>
      DANH_SACH_GIA_SU.filter((g) => duDieuKien(g, req, applied))
        .map((g) => ({ g, diem: tongDiem(g) }))
        .sort((a, b) => b.diem - a.diem),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applied, rec.ma],
  );
  const hienThi = xemThem ? ketQua : ketQua.slice(0, TOP_HIEN_THI);
  const conLai = ketQua.length - TOP_HIEN_THI;

  const giaSuDaChon: GiaSuUngVien[] = chon
    .map((id) => DANH_SACH_GIA_SU.find((g) => g.id === id))
    .filter((g): g is GiaSuUngVien => !!g);
  const canhBao = giaSuDaChon
    .map((g) => canhBaoTT29(g, req.truong))
    .filter(Boolean);
  const daDu = chon.length >= MAX_DE_XUAT;

  const toggle = (id: string) => {
    setLuu(false);
    setChon((c) =>
      c.includes(id)
        ? c.filter((x) => x !== id)
        : c.length >= MAX_DE_XUAT
          ? c
          : [...c, id],
    );
  };

  const gui = () => {
    guiDeXuat(
      rec.ma,
      chon,
      giaSuDaChon.map((g) => g.ten),
      loiNhan,
      by,
    );
    router.push(`/dieu-phoi/yeu-cau/${rec.ma}`);
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title={`Ghép gia sư — ${rec.ma}`}
        badge={<RequestStatusBadge status={rec.trangThai} />}
        description={`${rec.mon} — Lớp ${rec.lop} — Học viên: ${rec.hocVien} (${online ? "Trực tuyến" : rec.khuVuc})`}
        actions={
          <>
            {choPhep && (
              <Button variant="secondary" onClick={() => setKhongTim(true)}>
                Không tìm được gia sư phù hợp
              </Button>
            )}
            <Link
              href={`/dieu-phoi/yeu-cau/${rec.ma}`}
              className={buttonClasses("secondary")}
            >
              Về chi tiết yêu cầu
            </Link>
          </>
        }
      />

      {!choPhep && !isManagerReadOnly && (
        <div
          role="status"
          className="rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-4 py-3 text-sm text-[#7a440a]"
        >
          {rec.trangThai === "MOI" || rec.trangThai === "DA_TU_VAN"
            ? "Cần ghi nhận đã tư vấn và xác nhận nhu cầu (chuyển sang Đang tìm gia sư) trước khi gửi đề xuất."
            : "Yêu cầu đang ở trạng thái không còn nhận đề xuất mới nên chỉ xem được danh sách."}
        </div>
      )}

      <QuyTrinhStepper status={rec.trangThai} lyDoHuy={rec.lyDoHuy} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[330px_1fr]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Điều kiện bắt buộc
            </h2>
            <SelectField
              variant="auth"
              label="Môn & khối lớp"
              value={draft.mon}
              onChange={(e) => setDraft({ ...draft, mon: e.target.value })}
            >
              {MON_GHEP.map((m) => (
                <option key={m} value={m}>
                  {m} — Lớp {rec.lop}
                </option>
              ))}
            </SelectField>
            <SelectField
              variant="auth"
              label="Khu vực nhận lớp"
              value={draft.quan}
              onChange={(e) => setDraft({ ...draft, quan: e.target.value })}
            >
              {online && <option value="">Tất cả khu vực</option>}
              {QUAN_GHEP.map((q) => (
                <option key={q}>{q}</option>
              ))}
            </SelectField>
            <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] px-3 py-2.5">
              <p className="text-xs text-[#52677d]">Lịch học mong muốn</p>
              <p className="mt-0.5 text-sm font-medium text-[#172b4d]">
                {formatKhungGioFromSlotsOrStrings(
                  rec.form?.khungGioSlots,
                  rec.form?.khungGio,
                )}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] px-3 py-2.5">
              <p className="text-xs text-[#52677d]">Ngân sách dự kiến</p>
              <p className="mt-0.5 text-sm font-medium tabular-nums text-[#172b4d]">
                {formatBudgetPerSession(rec.nganSachMoiBuoi)}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {CHECKS.map((c) => (
                <label
                  key={c.key}
                  className="flex cursor-pointer items-center gap-2 text-sm text-[#33465c]"
                >
                  <input
                    type="checkbox"
                    checked={draft[c.key]}
                    onChange={(e) =>
                      setDraft({ ...draft, [c.key]: e.target.checked })
                    }
                    className="size-4 accent-[#116f7c]"
                  />
                  {c.key === "hinhThuc"
                    ? online
                      ? "Hình thức: Trực tuyến"
                      : "Hình thức: Tại nhà"
                    : c.label}
                </label>
              ))}
            </div>
            <Button className="w-full" onClick={() => setApplied(draft)}>
              Áp dụng bộ lọc
            </Button>
            <p className="text-xs text-[#52677d]">
              Đủ điều kiện: <strong className="text-[#172b4d]">{ketQua.length}</strong> /{" "}
              {DANH_SACH_GIA_SU.length} hồ sơ gia sư đang hoạt động
            </p>
          </section>

          <details className="group rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#172b4d]">
              <span>Trọng số xếp hạng (100%)</span>
              <ChevronDown
                className="h-4 w-4 text-[#52677d] transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="mt-3 flex flex-col gap-2 text-xs text-[#33465c]">
              {TRONG_SO.map((t) => (
                <li key={t.key} className="flex items-center justify-between">
                  <span>{t.label}</span>
                  <Badge variant="accent" className="tabular-nums">
                    {t.w}%
                  </Badge>
                </li>
              ))}
            </ul>
          </details>
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-[#172b4d]">
                Ứng viên gia sư phù hợp ({ketQua.length})
              </h2>
              <p className="text-xs text-[#52677d]">
                Chọn tối đa {MAX_DE_XUAT} hồ sơ để gửi cho phụ huynh so sánh
              </p>
            </div>

            {ketQua.length === 0 && (
              <p className="rounded-[8px] bg-[#f5f8fa] px-4 py-6 text-center text-sm text-[#52677d]">
                Không có hồ sơ nào thỏa bộ lọc hiện tại. Hãy nới điều kiện hoặc ghi nhận chưa tìm được gia sư phù hợp.
              </p>
            )}

            {hienThi.map(({ g, diem }) => {
              const dangChon = chon.includes(g.id);
              const lich = lichTrungKhop(req.khungGio, g);
              const warn = canhBaoTT29(g, req.truong);
              const khoa = !dangChon && daDu;
              return (
                <article
                  key={g.id}
                  className={cn(
                    "flex flex-col gap-3 rounded-[12px] border p-4 transition-colors",
                    dangChon
                      ? "border-[#116f7c] bg-[#f4fbfc]"
                      : "border-[#dce4eb] bg-white",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <label
                      className={cn(
                        "flex items-start gap-3",
                        khoa || !choPhep
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={dangChon}
                        disabled={khoa || !choPhep}
                        onChange={() => toggle(g.id)}
                        aria-label={`Chọn gia sư ${g.ten}`}
                        className="mt-1 size-4 accent-[#116f7c]"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-[#172b4d]">
                          {g.ten}
                        </span>
                        <span className="block text-xs text-[#52677d]">
                          {g.bangCap} — Kinh nghiệm {g.kinhNghiemNam} năm
                        </span>
                      </span>
                    </label>
                    <div className="text-right tabular-nums">
                      <p className="text-2xl font-semibold leading-7 text-[#116f7c]">
                        {diem}
                      </p>
                      <p className="text-[11px] text-[#52677d]">/ 100 điểm</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-[#52677d]">Thù lao / 90 phút</dt>
                      <dd className="text-sm font-semibold tabular-nums text-[#172b4d]">
                        {vnd(g.hocPhi90)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#52677d]">Khớp lịch học</dt>
                      <dd className="text-sm font-semibold tabular-nums text-[#172b4d]">
                        {lich.tong ? `${lich.khop}/${lich.tong} ca (${lich.phanTram}%)` : "Đáp ứng"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#52677d]">Đánh giá</dt>
                      <dd className="text-sm font-semibold tabular-nums text-[#172b4d]">
                        {g.diemDanhGia.toString().replace(".", ",")} / 5 ({g.soDanhGia})
                      </dd>
                    </div>
                    <div className="flex items-end">
                      <Link
                        href={`/dieu-phoi/gia-su/chi-tiet?ma=${encodeURIComponent(g.id)}`}
                        className="text-xs font-semibold text-[#116f7c] hover:underline"
                      >
                        Xem hồ sơ gia sư
                      </Link>
                    </div>
                  </dl>
                  {warn && (
                    <p
                      role="alert"
                      className="rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-3 py-2 text-xs leading-[18px] text-[#7a440a]"
                    >
                      {warn}
                    </p>
                  )}
                </article>
              );
            })}

            {!xemThem && conLai > 0 && (
              <button
                type="button"
                onClick={() => setXemThem(true)}
                className="flex cursor-pointer items-center gap-1 self-start text-sm font-medium text-[#116f7c] hover:underline"
              >
                Xem thêm {conLai} hồ sơ đủ điều kiện
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-[#172b4d]">
                Danh sách đề xuất ({chon.length}/{MAX_DE_XUAT})
              </h2>
              <p className="text-xs text-[#52677d]">
                {chon.length
                  ? `Đã chọn: ${giaSuDaChon.map((g) => g.ten).join(", ")}`
                  : "Tick vào ô chọn ở danh sách trên để thêm gia sư vào bộ đề xuất"}
              </p>
            </div>

            {daDu && (
              <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-3.5 py-2.5 text-xs leading-[18px] text-[#155e75]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Đã chọn đủ tối đa {MAX_DE_XUAT} gia sư. Bỏ chọn một hồ sơ nếu muốn đổi ứng viên khác.
                </span>
              </div>
            )}

            <TextareaField
              variant="dialog"
              label="Lời nhắn gửi kèm gia đình (không bắt buộc)"
              rows={3}
              placeholder="Ví dụ: Gửi gia đình 3 hồ sơ gia sư phù hợp nhất với lịch học tối Thứ 3, Thứ 5 của bé"
              value={loiNhan}
              onChange={(e) => {
                setLoiNhan(e.target.value);
                setLuu(false);
              }}
              disabled={!choPhep}
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={!choPhep || chon.length === 0} onClick={gui}>
                {canhBao.length > 0
                  ? `Xác nhận cảnh báo TT 29 và gửi ${chon.length} đề xuất`
                  : chon.length > 0
                    ? `Gửi ${chon.length} đề xuất cho phụ huynh`
                    : "Gửi đề xuất cho phụ huynh"}
              </Button>
              <Button
                variant="secondary"
                disabled={!choPhep}
                onClick={() => {
                  luuDeXuatNhap(rec.ma, chon, loiNhan);
                  setLuu(true);
                }}
              >
                Lưu nháp
              </Button>
              {luu && (
                <span
                  role="status"
                  className="flex items-center gap-1 text-xs font-medium text-[#166534]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã lưu nháp
                </span>
              )}
            </div>
          </section>
        </div>
      </div>

      {khongTim && (
        <Modal
          title="Ghi nhận chưa tìm được gia sư phù hợp"
          onClose={() => setKhongTim(false)}
        >
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              ghiNhanKhongTimDuoc(rec.ma, lyDo, by);
              router.push(`/dieu-phoi/yeu-cau/${rec.ma}`);
            }}
          >
            <p className="text-sm text-[#52677d]">
              Lưu lại lý do để theo dõi trong lịch sử xử lý. Yêu cầu vẫn giữ ở trạng thái Đang tìm gia sư.
            </p>
            <TextareaField
              variant="dialog"
              label="Lý do chưa tìm được ứng viên"
              rows={3}
              placeholder="Ví dụ: Chưa có gia sư Hóa 11 trống lịch khung giờ sáng Thứ 7 tại Gò Vấp"
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
            />
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setKhongTim(false)}>
                Hủy
              </Button>
              <Button type="submit">Lưu ghi nhận</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
