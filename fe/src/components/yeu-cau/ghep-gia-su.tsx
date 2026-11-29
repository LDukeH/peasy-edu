"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Info } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { cn } from "@/lib/utils";
import { gopKhungGio } from "@/lib/yeu-cau/data";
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
  { key: "kinhNghiem", label: "Kinh nghiệm THCS ≥ 2 năm" },
  { key: "khongTrungLich", label: "Không trùng lịch đang dạy" },
  { key: "hinhThuc", label: "Hình thức: Tại nhà" },
  { key: "soLop", label: "Số lớp đang dạy < 5 lớp" },
];

export function GhepGiaSu({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const rec = useYeuCau(ma);
  if (!ready) return null;
  if (!rec) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy yêu cầu {ma}</h1>
        <Link href="/dieu-phoi/yeu-cau" className={cn(buttonClasses("default"), "self-center")}>Về danh sách yêu cầu</Link>
      </div>
    );
  }
  return <Noi key={rec.ma} rec={rec} />;
}

function Noi({ rec }: { rec: YeuCauRecord }) {
  const router = useRouter();
  const by = DIEU_PHOI_HIEN_TAI.ten;
  const req: YeuCauGhep = {
    mon: rec.mon,
    quan: rec.khuVuc,
    nganSachMax: rec.nganSachMax,
    hinhThuc: rec.form?.hinhThuc ?? "TAI_NHA",
    khungGio: rec.form?.khungGio ?? [],
    truong: rec.truong,
  };
  const online = req.hinhThuc === "ONLINE";
  const macDinh: BoLoc = { mon: req.mon, quan: online ? "" : req.quan, bangCap: true, kinhNghiem: true, khongTrungLich: true, hinhThuc: true, soLop: true };

  const [draft, setDraft] = useState<BoLoc>(macDinh);
  const [applied, setApplied] = useState<BoLoc>(macDinh);
  const [chon, setChon] = useState<string[]>(rec.deXuat?.tutorIds ?? []);
  const [loiNhan, setLoiNhan] = useState(rec.deXuat?.loiNhan ?? "");
  const [xemThem, setXemThem] = useState(false);
  const [luu, setLuu] = useState(false);
  const [khongTim, setKhongTim] = useState(false);
  const [lyDo, setLyDo] = useState("");

  const choPhep = rec.trangThai === "DANG_TIM_GS" || rec.trangThai === "DA_DE_XUAT";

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
  const canhBao = giaSuDaChon.map((g) => canhBaoTT29(g, req.truong)).filter(Boolean);
  const daDu = chon.length >= MAX_DE_XUAT;

  const toggle = (id: string) => {
    setLuu(false);
    setChon((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= MAX_DE_XUAT ? c : [...c, id]));
  };

  const gui = () => {
    // → BE: POST /requests/:id/proposals { tutorIds, loiNhan } rồi PATCH status "DA_DE_XUAT"
    guiDeXuat(rec.ma, chon, giaSuDaChon.map((g) => g.ten), loiNhan, by);
    router.push(`/dieu-phoi/yeu-cau/${rec.ma}`);
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">Ghép gia sư · {rec.ma}</h1>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs font-semibold text-[#155e75]">{rec.mon} {rec.lop}</span>
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs text-[#3d5266]">{rec.hocVien} · {rec.khuVuc}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={!choPhep} onClick={() => setKhongTim(true)}>Không tìm được gia sư phù hợp</Button>
        <Link href={`/dieu-phoi/yeu-cau/${rec.ma}`} className="text-sm text-[#116f7c] hover:underline">← Về chi tiết yêu cầu</Link>
      </div>

      {!choPhep && (
        <div role="status" className="rounded-[8px] bg-[#fff7de] px-4 py-3 text-sm text-[#7a440a]">
          {rec.trangThai === "MOI" || rec.trangThai === "DA_TU_VAN"
            ? "Cần ghi nhận đã tư vấn và xác nhận nhu cầu (chuyển sang “Đang tìm gia sư”) trước khi ghép gia sư."
            : "Yêu cầu đang ở trạng thái không còn nhận đề xuất mới nên chỉ xem được danh sách."}
        </div>
      )}

      <QuyTrinhStepper step={1} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[330px_1fr]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Điều kiện bắt buộc</h2>
            <SelectField variant="auth" label="Môn / khối lớp" value={draft.mon} onChange={(e) => setDraft({ ...draft, mon: e.target.value })}>
              {MON_GHEP.map((m) => <option key={m} value={m}>{m} · Lớp {rec.lop}</option>)}
            </SelectField>
            <SelectField variant="auth" label="Khu vực nhận lớp" value={draft.quan} onChange={(e) => setDraft({ ...draft, quan: e.target.value })}>
              {online && <option value="">Tất cả khu vực</option>}
              {QUAN_GHEP.map((q) => <option key={q}>{q}</option>)}
            </SelectField>
            <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
              <p className="text-xs text-[#52677d]">Lịch rảnh trùng khớp</p>
              <p className="text-sm text-[#172b4d]">{req.khungGio.length ? gopKhungGio(req.khungGio) : "Chưa có lịch mong muốn"}</p>
            </div>
            <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
              <p className="text-xs text-[#52677d]">Mức phí tối đa / buổi</p>
              <p className="text-sm text-[#172b4d]">{vnd(req.nganSachMax)} / 90 phút</p>
            </div>
            <div className="flex flex-col gap-2">
              {CHECKS.map((c) => (
                <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm text-[#33465c]">
                  <input type="checkbox" checked={draft[c.key]} onChange={(e) => setDraft({ ...draft, [c.key]: e.target.checked })} className="accent-[#116f7c]" />
                  {c.key === "hinhThuc" ? (online ? "Hình thức: Trực tuyến" : "Hình thức: Tại nhà") : c.label}
                </label>
              ))}
            </div>
            <Button className="self-start" onClick={() => setApplied(draft)}>Áp dụng bộ lọc</Button>
            <p className="text-sm text-[#52677d]">{DANH_SACH_GIA_SU.length} gia sư → {ketQua.length} hồ sơ đủ điều kiện</p>
          </section>

          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Trọng số · Tổng 100%</h2>
            <ul className="flex flex-col gap-2 text-xs text-[#33465c]">
              {TRONG_SO.map((t) => (
                <li key={t.key} className="flex items-center justify-between">
                  <span>{t.label}</span>
                  <span className="flex items-center gap-1.5 font-semibold text-[#116f7c]"><span className="size-2 rounded-full bg-[#116f7c]" />{t.w}%</span>
                </li>
              ))}
            </ul>
            <p className="text-xs leading-5 text-[#52677d]">
              Điểm tổng = Σ (điểm tiêu chí × trọng số). Tiêu chí chuẩn hóa về thang 100; tổng điểm làm tròn số nguyên. Chuyên môn, lịch rảnh, hình thức, hồ sơ là điều kiện bắt buộc, không chấm điểm.
            </p>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-[#172b4d]">Kết quả xếp hạng</h2>
              <p className="text-xs text-[#52677d]">{ketQua.length} gia sư phù hợp · Sắp xếp theo tổng điểm giảm dần</p>
            </div>

            {ketQua.length === 0 && (
              <p className="rounded-[8px] bg-[#f5f8fa] px-4 py-6 text-center text-sm text-[#52677d]">
                Không có hồ sơ nào đủ điều kiện. Nới bộ lọc hoặc chọn “Không tìm được gia sư phù hợp”.
              </p>
            )}

            {hienThi.map(({ g, diem }) => {
              const dangChon = chon.includes(g.id);
              const lich = lichTrungKhop(req.khungGio, g);
              const warn = canhBaoTT29(g, req.truong);
              const khoa = !dangChon && daDu;
              return (
                <article key={g.id} className={cn("flex flex-col gap-3 rounded-[10px] border p-4", dangChon ? "border-[#116f7c] bg-[#f4fbfc]" : "border-[#dce4eb]")}>
                  <div className="flex items-start justify-between gap-3">
                    <label className={cn("flex items-start gap-3", khoa || !choPhep ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
                      <input type="checkbox" checked={dangChon} disabled={khoa || !choPhep} onChange={() => toggle(g.id)} aria-label={`Chọn ${g.ten}`} className="mt-1 accent-[#116f7c]" />
                      <span>
                        <span className="block text-sm font-semibold text-[#172b4d]">{g.ten}</span>
                        <span className="block text-xs text-[#52677d]">{g.bangCap} · {g.kinhNghiemNam} năm</span>
                      </span>
                    </label>
                    <div className="text-right">
                      <p className="text-3xl font-semibold leading-8 text-[#116f7c]">{diem}</p>
                      <p className="text-xs text-[#52677d]">/ 100 điểm</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div><dt className="text-[#52677d]">Học phí / 90 phút</dt><dd className="text-sm font-semibold text-[#172b4d]">{vnd(g.hocPhi90)}</dd></div>
                    <div><dt className="text-[#52677d]">Lịch trùng khớp</dt><dd className="text-sm font-semibold text-[#172b4d]">{lich.tong ? `${lich.khop}/${lich.tong} buổi · ${lich.phanTram}%` : "—"}</dd></div>
                    <div><dt className="text-[#52677d]">Đánh giá</dt><dd className="text-sm font-semibold text-[#172b4d]">{g.diemDanhGia.toString().replace(".", ",")} / 5 · {g.soDanhGia} đánh giá</dd></div>
                    <div className="flex items-end"><Link href="/ho-so-gia-su" className="text-xs font-semibold text-[#116f7c] hover:underline">Xem hồ sơ →</Link></div>
                  </dl>
                  <p className="text-xs text-[#52677d]">
                    {TRONG_SO.map((t) => `${t.short} ${g.diem[t.key]}`).join(" · ")}
                  </p>
                  {warn && <p role="alert" className="rounded-[8px] bg-[#fff7de] px-3 py-2.5 text-xs leading-[18px] text-[#7a440a]">{warn}</p>}
                </article>
              );
            })}

            {!xemThem && conLai > 0 && (
              <button type="button" onClick={() => setXemThem(true)} className="flex cursor-pointer items-center gap-1 self-start text-sm text-[#33465c] hover:text-[#116f7c]">
                {conLai} hồ sơ khác đủ điều kiện · Xem thêm <ChevronDown className="h-4 w-4" aria-hidden />
              </button>
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <div>
              <h2 className="text-base font-semibold text-[#172b4d]">Danh sách đề xuất · {chon.length} / {MAX_DE_XUAT}</h2>
              <p className="text-xs text-[#52677d]">{chon.length ? `Đã chọn: ${giaSuDaChon.map((g) => g.ten).join(" · ")}` : "Chưa chọn gia sư nào. Tick vào hồ sơ ở trên để thêm."}</p>
            </div>
            {daDu && (
              <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-3 py-3 text-xs leading-[18px] text-[#155e75]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <div>
                  <p>Đã đạt tối đa {MAX_DE_XUAT} gia sư</p>
                  <p>Bỏ chọn một hồ sơ trước khi thêm gia sư khác.</p>
                </div>
              </div>
            )}
            <TextareaField variant="dialog" label="Lời nhắn cho gia đình" rows={3} value={loiNhan} onChange={(e) => { setLoiNhan(e.target.value); setLuu(false); }} disabled={!choPhep} />
            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={!choPhep || chon.length === 0} onClick={gui}>
                {canhBao.length > 0 ? `Xác nhận cảnh báo TT 29 và gửi ${chon.length} đề xuất` : `Gửi ${chon.length || ""} đề xuất`.replace("  ", " ")}
              </Button>
              <Button
                variant="outline"
                disabled={!choPhep}
                onClick={() => {
                  // → BE: PUT /requests/:id/proposals (nháp)
                  luuDeXuatNhap(rec.ma, chon, loiNhan);
                  setLuu(true);
                }}
              >
                Lưu danh sách
              </Button>
              {luu && <span role="status" className="flex items-center gap-1 text-xs text-[#166534]"><Check className="h-3.5 w-3.5" aria-hidden /> Đã lưu danh sách</span>}
            </div>
          </section>
        </div>
      </div>

      {khongTim && (
        <Modal title="Không tìm được gia sư phù hợp" onClose={() => setKhongTim(false)}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              ghiNhanKhongTimDuoc(rec.ma, lyDo, by);
              router.push(`/dieu-phoi/yeu-cau/${rec.ma}`);
            }}
          >
            <p className="text-sm text-[#52677d]">Ghi lại lý do để theo dõi trong lịch sử yêu cầu. Yêu cầu vẫn ở trạng thái “Đang tìm gia sư”.</p>
            <TextareaField variant="dialog" label="Lý do" rows={3} value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setKhongTim(false)}>Hủy</Button>
              <Button type="submit">Ghi nhận</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
