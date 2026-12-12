"use client";

/**
 * Gia sư · Tài khoản nhận thù lao (Figma "Gia sư · Tài khoản nhận thù lao").
 * DEMO: lưu trong localStorage trình duyệt (chưa có API) — xem `lib/tai-chinh/demo-store.ts`.
 */
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { Card } from "./ui";

export function TaiKhoanNhanThuLao() {
  const daGanKet = useDaGanKet();
  const taiKhoan = useDemoStore((s) => s.taiKhoan);
  // daLuu nằm ở đây: Form bị khởi tạo lại (đổi key) ngay khi lưu nên không thể giữ state này.
  const [daLuu, setDaLuu] = useState(false);
  if (!daGanKet) return null;
  // key buộc form khởi tạo lại từ dữ liệu đã lưu.
  return <Form key={taiKhoan?.at ?? "moi"} daLuu={daLuu} onSaved={() => setDaLuu(true)} />;
}

function Form({ daLuu, onSaved }: { daLuu: boolean; onSaved: () => void }) {
  const { user } = useAuthSession();
  const luu = useDemoStore((s) => s.luuTaiKhoan);
  const taiKhoan = useDemoStore((s) => s.taiKhoan);
  const [nganHang, setNganHang] = useState(taiKhoan?.nganHang ?? "");
  const [soTk, setSoTk] = useState(taiKhoan?.soTaiKhoan ?? "");
  const [chuTk, setChuTk] = useState(taiKhoan?.chuTaiKhoan ?? user?.hoTen.toUpperCase() ?? "");
  const [loi, setLoi] = useState<Partial<Record<"nganHang" | "soTk" | "chuTk", string>>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof loi = {};
    if (!nganHang.trim()) next.nganHang = "Nhập tên ngân hàng.";
    if (!/^\d{6,20}$/.test(soTk.replace(/\s/g, ""))) next.soTk = "Số tài khoản gồm 6–20 chữ số.";
    if (!chuTk.trim()) next.chuTk = "Nhập tên chủ tài khoản.";
    setLoi(next);
    if (Object.keys(next).length) return;
    luu({ nganHang: nganHang.trim(), soTaiKhoan: soTk.replace(/\s/g, ""), chuTaiKhoan: chuTk.trim() });
    onSaved();
  };

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <PageHeader
        title="Tài khoản nhận thù lao"
        description="Thù lao được chuyển khoản vào tài khoản này sau khi bảng kê được chốt"
      />
      <Notice tone="warning" small>
        Bản demo: thông tin lưu trong trình duyệt này, chưa gửi lên hệ thống.
      </Notice>
      {daLuu && (
        <Notice tone="success" title="Đã lưu tài khoản nhận thù lao">
          Kế toán sẽ chuyển thù lao vào tài khoản này.
        </Notice>
      )}
      <Card title="Thông tin ngân hàng">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field variant="dialog" label="Ngân hàng" value={nganHang} error={loi.nganHang}
            onChange={(e) => setNganHang(e.target.value)} placeholder="Ví dụ: Vietcombank" />
          <Field variant="dialog" label="Số tài khoản" inputMode="numeric" value={soTk} error={loi.soTk}
            onChange={(e) => setSoTk(e.target.value)} />
          <Field variant="dialog" label="Chủ tài khoản" value={chuTk} error={loi.chuTk}
            onChange={(e) => setChuTk(e.target.value)} hint="Nhập đúng tên như trên tài khoản ngân hàng." />
          {taiKhoan && (
            <p className="text-xs text-[#52677d]">Cập nhật lần cuối {formatGioNgay(taiKhoan.at)}.</p>
          )}
          <Button type="submit" className="self-start">Lưu tài khoản</Button>
        </form>
      </Card>
    </div>
  );
}
