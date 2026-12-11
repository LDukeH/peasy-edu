"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  getParentsFindAllQueryKey,
  getStudentsFindAllQueryKey,
  useParentsCreate,
  useStudentsCreate,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { DateField, Field, SelectField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { inferCapHoc, toApiPhone, useHoSoApiList } from "@/lib/yeu-cau/api";
import { PHONE_ERROR, isValidPhone } from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  taoHoSo,
  timHoSoTheoSdt,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const KENH = [
  "Giới thiệu",
  "Website",
  "Facebook",
  "Zalo",
  "Hotline",
  "Tại trung tâm",
];
const LOP = Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`);

export function TaoHoSoModal({
  soDienThoaiBanDau,
  onClose,
}: {
  soDienThoaiBanDau: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const { hoSo } = useHoSoApiList();
  const createParent = useParentsCreate();
  const createStudent = useStudentsCreate();
  const [v, setV] = useState({
    hoTen: "",
    sdt: soDienThoaiBanDau,
    email: "",
    kenh: "Hotline",
    hvTen: "",
    hvNgaySinh: "",
    hvLop: "Lớp 8",
    hvTruong: "",
    dongY: false,
  });
  const [err, setErr] = useState<Partial<Record<string, string>>>({});
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };

  const trung = timHoSoTheoSdt(v.sdt, { yeuCau: [], hoSo });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!v.hoTen.trim()) er.hoTen = "Nhập họ và tên phụ huynh";
    if (!isValidPhone(v.sdt)) er.sdt = PHONE_ERROR;
    else if (trung) er.sdt = `Số điện thoại đã thuộc hồ sơ ${trung.ma}`;
    if (!v.hvTen.trim()) er.hvTen = "Nhập họ và tên học viên";
    if (!v.dongY) {
      er.dongY = "Cần ghi nhận phụ huynh đã đồng ý xử lý dữ liệu cá nhân";
    }
    setErr(er);
    if (Object.keys(er).length) return;

    if (!isMockingEnabled) {
      try {
        const parent = await createParent.mutateAsync({
          data: {
            hoTen: v.hoTen.trim(),
            soDienThoai: toApiPhone(v.sdt),
            dongYXuLyDuLieu: true,
            email: v.email.trim() || null,
            kenhTiepNhan: v.kenh,
          },
        });
        await createStudent.mutateAsync({
          data: {
            hoTen: v.hvTen.trim(),
            ngaySinh: v.hvNgaySinh || "2012-09-01",
            capHoc: inferCapHoc(v.hvLop),
            khoiLop: v.hvLop,
            quanHeVoiNguoiDaiDien: "Con",
            phuHuynhId: parent.id,
            truong: v.hvTruong.trim() || null,
          },
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getParentsFindAllQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getStudentsFindAllQueryKey() }),
        ]);
        onClose();
        router.push(`/dieu-phoi/ho-so/${parent.ma}`);
      } catch (error) {
        setErr({ sdt: extractApiError(error, "Không thể tạo hồ sơ.").message });
      }
      return;
    }
    const res = taoHoSo({
      hoTen: v.hoTen,
      soDienThoai: v.sdt,
      email: v.email,
      kenh: v.kenh,
      hocVien: {
        ten: v.hvTen,
        ngaySinh: v.hvNgaySinh,
        lop: v.hvLop,
        truong: v.hvTruong,
      },
      dongY: v.dongY,
      nguoiTao: user?.hoTen ?? DIEU_PHOI_HIEN_TAI.ten,
    });
    if (!res.ok) {
      setErr({ sdt: `Số điện thoại đã thuộc hồ sơ ${res.existing.ma}` });
      return;
    }
    onClose();
    router.push(`/dieu-phoi/ho-so/${res.record.ma}`);
  };

  return (
    <Modal
      title="Tạo hồ sơ phụ huynh & học viên"
      onClose={onClose}
      maxWidth="max-w-[600px]"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Nhóm 1: Thông tin phụ huynh */}
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-[#172b4d]">
            1. Thông tin phụ huynh (Người đại diện)
          </h3>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field
              variant="dialog"
              label="Họ và tên phụ huynh *"
              placeholder="Ví dụ: Nguyễn Thu Trang"
              value={v.hoTen}
              onChange={(e) => set("hoTen", e.target.value)}
              error={err.hoTen}
            />
            <Field
              variant="dialog"
              label="Số điện thoại *"
              type="tel"
              inputMode="tel"
              placeholder="0901234567"
              value={v.sdt}
              onChange={(e) => set("sdt", e.target.value)}
              error={err.sdt}
            />
            <Field
              variant="dialog"
              label="Email (không bắt buộc)"
              type="email"
              placeholder="ten@email.com"
              value={v.email}
              onChange={(e) => set("email", e.target.value)}
            />
            <SelectField
              variant="dialog"
              label="Kênh biết đến trung tâm"
              value={v.kenh}
              onChange={(e) => set("kenh", e.target.value)}
            >
              {KENH.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </SelectField>
          </div>

          {trung && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#b2730d]/35 bg-[#fff7de] px-3.5 py-2.5 text-xs leading-5 text-[#7a440a]"
            >
              <p className="font-semibold">
                Số điện thoại đã thuộc hồ sơ {trung.ma} ({trung.hoTen})
              </p>
              <Link
                href={`/dieu-phoi/ho-so/${trung.ma}`}
                onClick={onClose}
                className="mt-1 inline-block font-semibold text-[#116f7c] underline"
              >
                Mở hồ sơ đã có
              </Link>
            </div>
          )}
        </div>

        {/* Nhóm 2: Thông tin học viên */}
        <div className="flex flex-col gap-3 border-t border-[#e3e8f0] pt-4">
          <h3 className="text-sm font-semibold text-[#172b4d]">
            2. Thông tin học viên
          </h3>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field
              variant="dialog"
              label="Họ và tên học viên *"
              placeholder="Ví dụ: Lê Minh Khôi"
              value={v.hvTen}
              onChange={(e) => set("hvTen", e.target.value)}
              error={err.hvTen}
            />
            <DateField
              variant="dialog"
              label="Ngày sinh (không bắt buộc)"
              value={v.hvNgaySinh}
              onChange={(e) => set("hvNgaySinh", e.target.value)}
            />
            <SelectField
              variant="dialog"
              label="Khối / lớp hiện tại"
              value={v.hvLop}
              onChange={(e) => set("hvLop", e.target.value)}
            >
              {LOP.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </SelectField>
            <Field
              variant="dialog"
              label="Trường đang học"
              placeholder="Ví dụ: THCS Phú Nhuận"
              value={v.hvTruong}
              onChange={(e) => set("hvTruong", e.target.value)}
            />
          </div>
        </div>

        <div className="border-t border-[#e3e8f0] pt-3">
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[#33465c]">
            <input
              type="checkbox"
              checked={v.dongY}
              onChange={(e) => set("dongY", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#116f7c]"
            />
            <span>
              Xác nhận phụ huynh đã đồng ý cho trung tâm xử lý dữ liệu cá nhân của phụ huynh và học viên *
            </span>
          </label>
          {err.dongY && (
            <p role="alert" className="mt-1 text-xs text-[#b81c1c]">
              {err.dongY}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" disabled={!!trung}>
            Tạo hồ sơ
          </Button>
        </div>
      </form>
    </Modal>
  );
}
