"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { RoleGuard } from "@/components/auth/role-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { saveCenterInfo, useCenterInfo } from "@/mocks/db";
import type { CenterInfo } from "@/mocks/types";

const MATRIX_HEAD = [
  "Vai trò (Mã hệ thống MVP)",
  "Yêu cầu & ghép gia sư",
  "Hồ sơ PH/HV & gia sư",
  "Lớp học & buổi học",
  "Học phí & thù lao",
  "Tài khoản & danh mục",
];

const MATRIX: Array<{ role: string; mvpRole: string; perms: string[] }> = [
  {
    role: "Quản lý / Chủ trung tâm",
    mvpRole: "QUAN_LY",
    perms: [
      "Chỉ xem (Read-only)",
      "Chỉ xem (Read-only)",
      "Giám sát toàn bộ",
      "Quản lý & phê duyệt",
      "Toàn quyền CRUD",
    ],
  },
  {
    role: "Nhân viên điều phối",
    mvpRole: "DIEU_PHOI",
    perms: [
      "Tiếp nhận, nhận/bàn giao, ghép GS",
      "Tạo, sửa & duyệt hồ sơ ứng tuyển",
      "Mở lớp & quản lý lịch",
      "Xem đơn giá lớp",
      "Chỉ xem danh mục môn",
    ],
  },
  {
    role: "Gia sư",
    mvpRole: "GIA_SU",
    perms: [
      "Phản hồi lời mời dạy",
      "Quản lý hồ sơ & lịch rảnh cá nhân",
      "Cập nhật buổi dạy của mình",
      "Đối soát thù lao cá nhân",
      "Chỉ xem danh mục môn",
    ],
  },
  {
    role: "Phụ huynh / Học viên ≥ 18 tuổi",
    mvpRole: "PHU_HUYNH",
    perms: [
      "Gửi, xem, chọn GS & hủy yêu cầu",
      "Xem & cập nhật con của mình",
      "Xác nhận buổi học & học liệu",
      "Xem phiếu học phí gia đình",
      "Chỉ xem danh mục môn",
    ],
  },
  {
    role: "Khách vãng lai",
    mvpRole: "Guest",
    perms: [
      "Gửi yêu cầu lần đầu (/requests/submit)",
      "Gửi hồ sơ ứng tuyển (/tutors/apply)",
      "Xem thông tin dịch vụ công khai",
      "Xem khung học phí tham khảo",
      "Đăng nhập / Đăng ký",
    ],
  },
];

function SettingsContent() {
  const saved = useCenterInfo();
  const [edits, setEdits] = useState<Partial<CenterInfo>>({});
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const form: CenterInfo = { ...saved, ...edits };
  const dirty = (Object.keys(edits) as (keyof CenterInfo)[]).some(
    (k) => edits[k] !== saved[k],
  );

  function update(patch: Partial<CenterInfo>) {
    setJustSaved(false);
    setEdits((e) => ({ ...e, ...patch }));
  }

  async function onSave() {
    setSaving(true);
    await saveCenterInfo(form);
    setSaving(false);
    setEdits({});
    setJustSaved(true);
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Cài đặt & phân quyền"
        description="Cấu hình thông tin liên hệ trung tâm và tra cứu ma trận phân quyền theo vai trò"
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Thông tin hiển thị trung tâm
            </h2>
            <Badge variant={dirty ? "warning" : justSaved ? "success" : "neutral"}>
              {dirty
                ? "Có thay đổi chưa lưu"
                : justSaved
                  ? "Đã lưu thay đổi"
                  : "Đồng bộ"}
            </Badge>
          </div>

          <Field
            label="Tên hiển thị trung tâm"
            value={form.displayName}
            onChange={(e) => update({ displayName: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Email hỗ trợ"
              type="email"
              value={form.supportEmail}
              onChange={(e) => update({ supportEmail: e.target.value })}
            />
            <Field
              label="Số điện thoại tổng đài"
              type="tel"
              value={form.phone}
              onChange={(e) => update({ phone: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button disabled={!dirty} isLoading={saving} onClick={onSave}>
              Lưu thông tin trung tâm
            </Button>
          </div>

          {justSaved && !dirty && (
            <Notice tone="success" small>
              Đã lưu thông tin hiển thị của trung tâm.
            </Notice>
          )}
        </section>

        <section className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#116f7c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#172b4d]">
              Nguyên tắc bảo vệ dữ liệu
            </h2>
          </div>
          <ul className="flex flex-col gap-3 text-sm leading-6 text-[#33465c]">
            <li>
              Chỉ chia sẻ số điện thoại và địa chỉ chi tiết của gia đình sau khi phụ huynh đã chọn và gia sư xác nhận nhận lớp.
            </li>
            <li>
              Ảnh CCCD và văn bằng của ứng viên chỉ hiển thị cho nhân sự điều phối có thẩm quyền xác minh.
            </li>
            <li>
              Mọi thao tác chuyển trạng thái, bàn giao phụ trách và hủy yêu cầu đều bắt buộc ghi nhật ký thay đổi.
            </li>
          </ul>
        </section>
      </div>

      <section
        id="ma-tran"
        className="flex scroll-mt-6 flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6"
      >
        <div>
          <h2 className="text-base font-semibold text-[#172b4d]">
            Ma trận phân quyền hệ thống (Đồng bộ RBAC Backend MVP)
          </h2>
          <p className="mt-0.5 text-xs text-[#52677d]">
            Trong phiên bản MVP, vai trò <strong>QUAN_LY</strong> đại diện cho Chủ trung tâm / Quản trị viên / Kế toán và giữ chế độ chỉ đọc đối với nghiệp vụ điều phối.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#dce4eb]">
          <table className="w-full min-w-[880px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#dce4eb] bg-[#f1f5f9]">
                {MATRIX_HEAD.map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="h-10 px-4 py-2.5 font-semibold text-[#52677d]"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e8f0]">
              {MATRIX.map((row) => (
                <tr key={row.mvpRole} className="hover:bg-[#f5f8fa]">
                  <th scope="row" className="px-4 py-3 font-semibold text-[#172b4d]">
                    <span className="block">{row.role}</span>
                    <span className="text-[11px] font-normal tabular-nums text-[#52677d]">
                      {row.mvpRole}
                    </span>
                  </th>
                  {row.perms.map((cell, i) => (
                    <td key={i} className="px-4 py-3 text-[#33465c]">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <RoleGuard allowedRoles={[VaiTro.QUAN_LY]}>
      <SettingsContent />
    </RoleGuard>
  );
}
