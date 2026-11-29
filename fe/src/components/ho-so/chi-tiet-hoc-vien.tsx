"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  PHONE_ERROR,
  TRANG_THAI_HO_SO_LABEL,
  TRANG_THAI_HO_SO_TONE,
  TRANG_THAI_YEU_CAU_LABEL,
  isValidPhone,
} from "@/lib/yeu-cau/data";
import {
  capNhatHoSo,
  fmtDateTime,
  timHoSoTheoSdt,
  useHoSo,
  useMockState,
  useStoreReady,
  type HoSoRecord,
} from "@/lib/yeu-cau/store";

const LOP = Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`);

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2.5">
      <p className="text-xs text-[#52677d]">{label}</p>
      <p className="mt-0.5 text-sm text-[#172b4d]">{value || "—"}</p>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[#172b4d]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ChiTietHocVien({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const rec = useHoSo(ma);
  if (!ready) return null;
  if (!rec) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy hồ sơ {ma}</h1>
        <Link href="/dieu-phoi/ho-so" className={cn(buttonClasses("default"), "self-center")}>Về danh sách hồ sơ</Link>
      </div>
    );
  }
  return <Noi key={rec.ma} rec={rec} />;
}

function Noi({ rec }: { rec: HoSoRecord }) {
  const mock = useMockState();
  const hv = rec.hocVien;
  const yeuCau = mock.yeuCau.filter((y) => y.phuHuynhMa === rec.ma);

  const [editHv, setEditHv] = useState(false);
  // UpdateStudentDto (W2-C2) chỉ cho sửa họ tên, lớp, trường, học lực; ngày sinh và quan hệ là chỉ đọc.
  const [dHv, setDHv] = useState({ ten: hv.ten, lop: hv.lop, truong: hv.truong, hocLucDauVao: hv.hocLucDauVao });
  const [hvErr, setHvErr] = useState("");
  const [editPh, setEditPh] = useState(false);
  // UpdateParentDto (W2-C2) không cho sửa kênh biết đến sau khi tạo.
  const [dPh, setDPh] = useState({ hoTen: rec.hoTen, soDienThoai: rec.soDienThoai, email: rec.email });
  const [phErr, setPhErr] = useState<Partial<Record<string, string>>>({});

  const luuHv = () => {
    if (!dHv.ten.trim()) {
      setHvErr("Nhập họ tên học viên.");
      return;
    }
    setHvErr("");
    // → BE: PATCH /students/:id { hoTen, capHoc, khoiLop, truong, hocLuc }
    capNhatHoSo(
      rec.ma,
      (r) => ({ ...r, hocVienTen: dHv.ten.trim(), hocVien: { ...r.hocVien, ten: dHv.ten.trim(), lop: dHv.lop, truong: dHv.truong, hocLucDauVao: dHv.hocLucDauVao } }),
      `cập nhật thông tin học viên ${hv.ma}.`,
    );
    setEditHv(false);
  };

  const luuPh = () => {
    const er: Record<string, string> = {};
    if (!dPh.hoTen.trim()) er.hoTen = "Nhập họ tên phụ huynh.";
    if (!isValidPhone(dPh.soDienThoai)) er.soDienThoai = PHONE_ERROR;
    else {
      const trung = timHoSoTheoSdt(dPh.soDienThoai, mock);
      if (trung && trung.ma !== rec.ma) er.soDienThoai = `SĐT đã thuộc hồ sơ ${trung.ma}.`;
    }
    setPhErr(er);
    if (Object.keys(er).length) return;
    // → BE: PATCH /parents/:id
    capNhatHoSo(rec.ma, (r) => ({ ...r, hoTen: dPh.hoTen.trim(), soDienThoai: dPh.soDienThoai.trim(), email: dPh.email.trim() }), `cập nhật thông tin phụ huynh ${rec.ma}.`);
    setEditPh(false);
  };

  const doiDongY = (dongY: boolean) => {
    if (dongY === hv.dongY) return;
    const stamp = fmtDateTime(new Date());
    capNhatHoSo(
      rec.ma,
      (r) => ({
        ...r,
        hocVien: { ...r.hocVien, dongY, dongYLuc: dongY ? stamp : "", nguoiDongY: dongY ? `${r.hoTen} · Người đại diện` : "" },
      }),
      dongY ? "ghi nhận phụ huynh đồng ý xử lý dữ liệu cá nhân." : "ghi nhận phụ huynh không đồng ý xử lý dữ liệu cá nhân.",
    );
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">{hv.ten}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs font-semibold text-[#3d5266]">{hv.ma}</span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs font-semibold text-[#155e75]">PH: {rec.hoTen} · {rec.ma}</span>
          <Link href="/dieu-phoi/ho-so" className="text-xs text-[#116f7c] hover:underline">← Danh sách hồ sơ</Link>
        </div>
      </div>

      <Card
        title="Thông tin học viên"
        action={
          editHv ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => { setDHv({ ten: hv.ten, lop: hv.lop, truong: hv.truong, hocLucDauVao: hv.hocLucDauVao }); setHvErr(""); setEditHv(false); }}>Hủy</Button>
              <Button size="sm" onClick={luuHv}>Lưu</Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditHv(true)}>Chỉnh sửa</Button>
          )
        }
      >
        {editHv ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Họ tên học viên *" value={dHv.ten} error={hvErr} onChange={(e) => { setDHv({ ...dHv, ten: e.target.value }); setHvErr(""); }} />
            <SelectField variant="auth" label="Lớp hiện tại" value={dHv.lop} onChange={(e) => setDHv({ ...dHv, lop: e.target.value })}>
              {[...new Set([dHv.lop, ...LOP])].map((l) => <option key={l}>{l}</option>)}
            </SelectField>
            <Field label="Trường" value={dHv.truong} onChange={(e) => setDHv({ ...dHv, truong: e.target.value })} />
            <Field label="Học lực đầu vào" value={dHv.hocLucDauVao} onChange={(e) => setDHv({ ...dHv, hocLucDauVao: e.target.value })} />
            <Tile label="Ngày sinh (không sửa được)" value={hv.ngaySinh} />
            <Tile label="Quan hệ với người đại diện (không sửa được)" value={hv.quanHe} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tile label="Ngày sinh" value={hv.ngaySinh} />
            <Tile label="Lớp hiện tại" value={hv.lop} />
            <Tile label="Trường" value={hv.truong} />
            <Tile label="Học lực đầu vào" value={hv.hocLucDauVao} />
            <Tile label="Người đại diện" value={`${rec.hoTen} · ${rec.ma}`} />
            <Tile label="Quan hệ với người đại diện" value={hv.quanHe} />
          </div>
        )}
        <div className="rounded-[8px] bg-[#ddf2f4] px-4 py-3 text-xs leading-[18px] text-[#1e4b56]">
          <p className="flex items-center gap-2 font-semibold">
            <span className="size-2 rounded-full bg-[#116f7c]" /> {TRANG_THAI_HO_SO_LABEL[rec.trangThai]}
            <span className={cn("rounded px-1.5 py-0.5 text-[11px]", TRANG_THAI_HO_SO_TONE[rec.trangThai])}>{rec.soLop} lớp</span>
          </p>
          <p>Trạng thái học viên tự tính từ trạng thái các lớp, không sửa tay.</p>
        </div>
      </Card>

      <Card
        title="Thông tin phụ huynh"
        action={
          editPh ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => { setDPh({ hoTen: rec.hoTen, soDienThoai: rec.soDienThoai, email: rec.email }); setPhErr({}); setEditPh(false); }}>Hủy</Button>
              <Button size="sm" onClick={luuPh}>Lưu</Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditPh(true)}>Chỉnh sửa</Button>
          )
        }
      >
        {editPh ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Họ tên *" value={dPh.hoTen} error={phErr.hoTen} onChange={(e) => setDPh({ ...dPh, hoTen: e.target.value })} />
            <Field label="Số điện thoại *" inputMode="tel" value={dPh.soDienThoai} error={phErr.soDienThoai} onChange={(e) => setDPh({ ...dPh, soDienThoai: e.target.value })} />
            <Field label="Email" type="email" value={dPh.email} onChange={(e) => setDPh({ ...dPh, email: e.target.value })} />
            <Tile label="Kênh biết đến (không sửa được)" value={rec.kenh} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tile label="Họ tên" value={rec.hoTen} />
            <Tile label="Số điện thoại" value={rec.soDienThoai} />
            <Tile label="Email" value={rec.email} />
            <Tile label="Kênh biết đến" value={rec.kenh} />
            <Tile label="Số học viên" value={String(rec.soHocVien)} />
            <Tile label="Số lớp" value={String(rec.soLop)} />
          </div>
        )}
      </Card>

      <Card title="Đồng ý xử lý dữ liệu cá nhân">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <fieldset className="rounded-[8px] border border-[#dce4eb] px-3 py-2.5">
            <legend className="sr-only">Đã đồng ý</legend>
            <p className="text-xs text-[#52677d]">Đã đồng ý</p>
            <div className="mt-1.5 flex gap-5 text-sm text-[#172b4d]">
              <label className="flex cursor-pointer items-center gap-2"><input type="radio" name="dongY" checked={hv.dongY} onChange={() => doiDongY(true)} className="accent-[#116f7c]" /> Có</label>
              <label className="flex cursor-pointer items-center gap-2"><input type="radio" name="dongY" checked={!hv.dongY} onChange={() => doiDongY(false)} className="accent-[#116f7c]" /> Không</label>
            </div>
          </fieldset>
          <Tile label="Thời điểm ghi nhận" value={hv.dongY ? hv.dongYLuc : "—"} />
          <Tile label="Người đồng ý" value={hv.dongY ? hv.nguoiDongY : "—"} />
        </div>
        <p className="text-xs text-[#52677d]">Khi chưa có ghi nhận: hiển thị “Chưa ghi nhận đồng ý” và thời điểm “—”.</p>
        {!hv.dongY && <p className="flex items-center gap-1 text-xs font-semibold text-[#7a440a]">Chưa ghi nhận đồng ý</p>}
      </Card>

      <Card title="Các lớp của học viên">
        {rec.lopHoc.length > 0 ? (
          <div className="overflow-x-auto rounded-[8px] border border-[#dce4eb]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#f5f8fa] text-xs text-[#52677d]">
                <tr>{["Mã lớp", "Môn / khối", "Gia sư", "Lịch học", "Trạng thái"].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rec.lopHoc.map((l) => (
                  <tr key={l.ma} className="border-t border-[#eaf0f5]">
                    <td className="px-4 py-2.5 font-semibold text-[#172b4d]">{l.ma}</td>
                    <td className="px-4 py-2.5 text-[#33465c]">{l.monKhoi}</td>
                    <td className="px-4 py-2.5 text-[#33465c]">{l.giaSu}</td>
                    <td className="px-4 py-2.5 text-[#33465c]">{l.lich}</td>
                    <td className="px-4 py-2.5 text-[#33465c]">{l.trangThai}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-[8px] bg-[#f5f8fa] px-4 py-6 text-center text-sm text-[#52677d]">
            {rec.soLop > 0 ? `Học viên có ${rec.soLop} lớp; danh sách lớp sẽ hiển thị khi nối API.` : "Học viên chưa có lớp nào."}
          </p>
        )}
      </Card>

      <Card
        title="Yêu cầu tìm gia sư"
        action={<Link href="/dieu-phoi/yeu-cau/tao" className={buttonClasses("outline", false, "sm")}>+ Tạo yêu cầu</Link>}
      >
        {yeuCau.length === 0 ? (
          <p className="text-sm text-[#52677d]">Phụ huynh chưa có yêu cầu nào.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[#eaf0f5] text-sm">
            {yeuCau.map((y) => (
              <li key={y.ma} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <Link href={`/dieu-phoi/yeu-cau/${y.ma}`} className="font-semibold text-[#116f7c] hover:underline">{y.ma} · {y.hocVien} · {y.mon} {y.lop}</Link>
                <span className="text-[#52677d]">{TRANG_THAI_YEU_CAU_LABEL[y.trangThai]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Lịch sử thay đổi">
        {rec.lichSu.length === 0 ? (
          <p className="text-sm text-[#52677d]">Chưa có thay đổi nào.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm leading-6 text-[#33465c]">
            {rec.lichSu.map((h, i) => (
              <li key={`${h.title}-${i}`} className="flex gap-2"><Check className="mt-1.5 h-3.5 w-3.5 shrink-0 text-[#52677d]" aria-hidden /><span>{h.title} — {h.note}</span></li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
