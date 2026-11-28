"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { normalizePhone } from "@/lib/yeu-cau/data";
import { DIEU_PHOI_HIEN_TAI, taoHoSo, timHoSoTheoSdt, useMockState } from "@/lib/yeu-cau/store";

const KENH = ["Giới thiệu", "Website", "Facebook", "Zalo", "Hotline", "Tại trung tâm"];
const LOP = Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`);

/** Tạo hồ sơ phụ huynh + học viên. Chặn tạo trùng số điện thoại và dẫn tới hồ sơ cũ. */
export function TaoHoSoModal({ soDienThoaiBanDau, onClose }: { soDienThoaiBanDau: string; onClose: () => void }) {
  const router = useRouter();
  const mock = useMockState();
  const [v, setV] = useState({
    hoTen: "",
    sdt: soDienThoaiBanDau,
    email: "",
    kenh: "Giới thiệu",
    hvTen: "",
    hvLop: "Lớp 8",
    hvTruong: "",
    dongY: false,
  });
  const [err, setErr] = useState<Partial<Record<string, string>>>({});
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };

  const trung = timHoSoTheoSdt(v.sdt, mock);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!v.hoTen.trim()) er.hoTen = "Nhập họ tên phụ huynh.";
    if (normalizePhone(v.sdt).length < 9) er.sdt = "Nhập số điện thoại hợp lệ.";
    else if (trung) er.sdt = `SĐT đã có hồ sơ ${trung.ma}.`;
    if (!v.hvTen.trim()) er.hvTen = "Nhập tên học viên.";
    if (!v.dongY) er.dongY = "Cần ghi nhận phụ huynh đã đồng ý xử lý dữ liệu.";
    setErr(er);
    if (Object.keys(er).length) return;
    // → BE: POST /parents rồi POST /students (BE trả 409 nếu trùng SĐT)
    const res = taoHoSo({
      hoTen: v.hoTen,
      soDienThoai: v.sdt,
      email: v.email,
      kenh: v.kenh,
      hocVien: { ten: v.hvTen, lop: v.hvLop, truong: v.hvTruong },
      dongY: v.dongY,
      nguoiTao: DIEU_PHOI_HIEN_TAI.ten,
    });
    if (!res.ok) {
      setErr({ sdt: `SĐT đã có hồ sơ ${res.existing.ma}.` });
      return;
    }
    onClose();
    router.push(`/dieu-phoi/ho-so/${res.record.ma}`);
  };

  return (
    <Modal title="Tạo hồ sơ phụ huynh và học viên" onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field variant="dialog" label="Họ tên phụ huynh *" value={v.hoTen} onChange={(e) => set("hoTen", e.target.value)} error={err.hoTen} />
          <Field variant="dialog" label="Số điện thoại *" inputMode="tel" value={v.sdt} onChange={(e) => set("sdt", e.target.value)} error={err.sdt} />
          <Field variant="dialog" label="Email (không bắt buộc)" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
          <SelectField variant="dialog" label="Kênh biết đến" value={v.kenh} onChange={(e) => set("kenh", e.target.value)}>
            {KENH.map((k) => <option key={k}>{k}</option>)}
          </SelectField>
          <Field variant="dialog" label="Tên học viên *" value={v.hvTen} onChange={(e) => set("hvTen", e.target.value)} error={err.hvTen} />
          <SelectField variant="dialog" label="Lớp hiện tại" value={v.hvLop} onChange={(e) => set("hvLop", e.target.value)}>
            {LOP.map((l) => <option key={l}>{l}</option>)}
          </SelectField>
        </div>
        <Field variant="dialog" label="Trường" value={v.hvTruong} onChange={(e) => set("hvTruong", e.target.value)} />

        {trung && (
          <div role="alert" className="rounded-[8px] bg-[#ddf2f4] px-4 py-3 text-xs leading-[18px] text-[#1e4b56]">
            <p>Cảnh báo: SĐT đã có hồ sơ {trung.ma}</p>
            <p>{trung.soDienThoai} · {trung.hoTen}. Không tạo hồ sơ trùng số điện thoại.</p>
            <Link href={`/dieu-phoi/ho-so/${trung.ma}`} onClick={onClose} className="mt-1 inline-block font-semibold underline">Mở hồ sơ cũ</Link>
          </div>
        )}

        <label className="flex cursor-pointer items-start gap-2 text-sm leading-6 text-[#33465c]">
          <input type="checkbox" checked={v.dongY} onChange={(e) => set("dongY", e.target.checked)} className="mt-1.5 accent-[#116f7c]" />
          <span>Phụ huynh đã đồng ý trung tâm xử lý dữ liệu cá nhân của phụ huynh và học viên.</span>
        </label>
        {err.dongY && <p role="alert" className="text-xs text-[#b81c1c]">{err.dongY}</p>}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button type="submit" disabled={!!trung}>Tạo hồ sơ</Button>
        </div>
      </form>
    </Modal>
  );
}
