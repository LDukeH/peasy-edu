"use client";

/**
 * Gia sư · Tài khoản nhận thù lao (Figma "Gia sư · Tài khoản nhận thù lao").
 * - Chế độ API thật (`!isMockingEnabled`): đọc GET /api/tutors/me, lưu PATCH /api/tutors/:id.
 * - Chế độ mock (`isMockingEnabled`): lưu trong localStorage — xem `lib/tai-chinh/demo-store.ts`.
 */
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import {
  getProposalsFindMyInvitationsQueryKey,
  getTutorsFindMeQueryKey,
  getTutorsFindOneQueryKey,
  useTutorsFindMe,
  useTutorsUpdate,
} from "@/api/generated/peasyApi";
import type { TutorDetailDto } from "@/api/generated/model";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { isMockingEnabled } from "@/mocks/init";
import { Card } from "./ui";

function getSafeReturnTo(raw: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("/gia-su/") && !raw.startsWith("//")) return raw;
  return null;
}

export function TaiKhoanNhanThuLao() {
  const searchParams = useSearchParams();
  const returnTo = getSafeReturnTo(searchParams.get("returnTo"));

  if (isMockingEnabled) {
    return <MockTaiKhoanNhanThuLao returnTo={returnTo} />;
  }
  return <ApiTaiKhoanNhanThuLao returnTo={returnTo} />;
}

/* ============================================================================
 * 1. LUỒNG API THẬT (GET /api/tutors/me + PATCH /api/tutors/:id)
 * ========================================================================== */

function ApiTaiKhoanNhanThuLao({ returnTo }: { returnTo: string | null }) {
  const tutorQuery = useTutorsFindMe({ query: { enabled: !isMockingEnabled } });
  const [daLuu, setDaLuu] = useState(false);

  if (tutorQuery.isLoading) {
    return (
      <div className="mx-auto max-w-[720px]">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  if (tutorQuery.error || !tutorQuery.data) {
    return (
      <div className="mx-auto flex max-w-[720px] flex-col gap-6">
        <PageHeader title="Tài khoản nhận thù lao" />
        <Notice tone="error" title="Không tải được hồ sơ gia sư">
          {tutorQuery.error
            ? getApiErrorInfo(tutorQuery.error).message
            : "Tài khoản hiện tại chưa liên kết hồ sơ gia sư."}
        </Notice>
      </div>
    );
  }

  const tutor = tutorQuery.data;
  const formKey = `${tutor.id}-${tutor.taiKhoanNganHang?.nganHang ?? ""}-${tutor.taiKhoanNganHang?.soTaiKhoanDaChe ?? ""}-${tutor.taiKhoanNganHang?.chuTaiKhoan ?? ""}`;

  return (
    <ApiBankForm
      key={formKey}
      tutor={tutor}
      returnTo={returnTo}
      daLuu={daLuu}
      onSaved={() => setDaLuu(true)}
    />
  );
}

function ApiBankForm({
  tutor,
  returnTo,
  daLuu,
  onSaved,
}: {
  tutor: TutorDetailDto;
  returnTo: string | null;
  daLuu: boolean;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const updateMutation = useTutorsUpdate();
  const existing = tutor.taiKhoanNganHang;

  const [nganHang, setNganHang] = useState(existing?.nganHang ?? "");
  const [soTk, setSoTk] = useState("");
  const [chuTk, setChuTk] = useState(existing?.chuTaiKhoan ?? tutor.hoTen.toUpperCase());
  const [loi, setLoi] = useState<Partial<Record<"nganHang" | "soTk" | "chuTk", string>>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const next: typeof loi = {};
    const cleanSoTk = soTk.replace(/\s/g, "");
    if (!nganHang.trim()) next.nganHang = "Nhập tên ngân hàng.";
    if (!/^\d{6,20}$/.test(cleanSoTk)) next.soTk = "Số tài khoản gồm 6–20 chữ số.";
    if (!chuTk.trim()) next.chuTk = "Nhập tên chủ tài khoản.";
    setLoi(next);
    if (Object.keys(next).length) return;

    try {
      await updateMutation.mutateAsync({
        id: tutor.id,
        data: {
          taiKhoanNganHang: {
            nganHang: nganHang.trim(),
            soTaiKhoan: cleanSoTk,
            chuTaiKhoan: chuTk.trim(),
          },
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getTutorsFindMeQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getTutorsFindOneQueryKey(tutor.id) }),
        queryClient.invalidateQueries({ queryKey: getProposalsFindMyInvitationsQueryKey() }),
      ]);
      onSaved();
    } catch (err) {
      setApiError(getApiErrorInfo(err).message);
    }
  };

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      {returnTo && (
        <div>
          <Link href={returnTo} className={buttonClasses("outline")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại lời mời
          </Link>
        </div>
      )}

      <PageHeader title="Tài khoản nhận thù lao" />

      {daLuu && (
        <Notice tone="success" title="Đã lưu tài khoản nhận thù lao">
          <p>Kế toán sẽ chuyển thù lao vào tài khoản này.</p>
          {returnTo && (
            <div className="mt-2">
              <Link href={returnTo} className={buttonClasses("default")}>
                Quay lại lời mời để đồng ý học thử
              </Link>
            </div>
          )}
        </Notice>
      )}

      {apiError && (
        <Notice tone="error" title="Không thể lưu tài khoản">
          {apiError}
        </Notice>
      )}

      {existing && (
        <Card title="Tài khoản đang áp dụng">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[#52677d]">Ngân hàng</dt>
              <dd className="mt-0.5 font-semibold text-[#172b4d]">{existing.nganHang}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#52677d]">Số tài khoản</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-[#172b4d]">
                {existing.soTaiKhoanDaChe}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#52677d]">Chủ tài khoản</dt>
              <dd className="mt-0.5 font-semibold text-[#172b4d]">{existing.chuTaiKhoan}</dd>
            </div>
          </dl>
        </Card>
      )}

      <Card title={existing ? "Cập nhật thông tin ngân hàng" : "Thông tin ngân hàng"}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field
            variant="dialog"
            label="Ngân hàng"
            value={nganHang}
            error={loi.nganHang}
            disabled={updateMutation.isPending}
            onChange={(e) => setNganHang(e.target.value)}
            placeholder="Ví dụ: Vietcombank"
          />
          <Field
            variant="dialog"
            label="Số tài khoản"
            inputMode="numeric"
            value={soTk}
            error={loi.soTk}
            disabled={updateMutation.isPending}
            onChange={(e) => setSoTk(e.target.value)}
            placeholder={
              existing
                ? "Nhập đầy đủ số tài khoản (6–20 chữ số) để thay đổi"
                : "Ví dụ: 0123456789"
            }
            hint={existing ? "Số tài khoản cũ được che để bảo mật." : undefined}
          />
          <Field
            variant="dialog"
            label="Chủ tài khoản"
            value={chuTk}
            error={loi.chuTk}
            disabled={updateMutation.isPending}
            onChange={(e) => setChuTk(e.target.value)}
            hint="Nhập đúng tên như trên tài khoản ngân hàng."
          />
          <Button type="submit" isLoading={updateMutation.isPending} className="self-start">
            Lưu tài khoản
          </Button>
        </form>
      </Card>
    </div>
  );
}

/* ============================================================================
 * 2. LUỒNG MOCK (NEXT_PUBLIC_API_MOCKING="true")
 * ========================================================================== */

function MockTaiKhoanNhanThuLao({ returnTo }: { returnTo: string | null }) {
  const daGanKet = useDaGanKet();
  const taiKhoan = useDemoStore((s) => s.taiKhoan);
  // daLuu nằm ở đây: Form bị khởi tạo lại (đổi key) ngay khi lưu nên không thể giữ state này.
  const [daLuu, setDaLuu] = useState(false);
  if (!daGanKet) return null;
  // key buộc form khởi tạo lại từ dữ liệu đã lưu.
  return (
    <MockForm
      key={taiKhoan?.at ?? "moi"}
      returnTo={returnTo}
      daLuu={daLuu}
      onSaved={() => setDaLuu(true)}
    />
  );
}

function MockForm({
  returnTo,
  daLuu,
  onSaved,
}: {
  returnTo: string | null;
  daLuu: boolean;
  onSaved: () => void;
}) {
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
    luu({
      nganHang: nganHang.trim(),
      soTaiKhoan: soTk.replace(/\s/g, ""),
      chuTaiKhoan: chuTk.trim(),
    });
    onSaved();
  };

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      {returnTo && (
        <div>
          <Link href={returnTo} className={buttonClasses("outline")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại lời mời
          </Link>
        </div>
      )}
      <PageHeader title="Tài khoản nhận thù lao" />
      <Notice tone="warning" small>
        Bản demo: thông tin lưu trong trình duyệt này, chưa gửi lên hệ thống.
      </Notice>
      {daLuu && (
        <Notice tone="success" title="Đã lưu tài khoản nhận thù lao">
          <p>Kế toán sẽ chuyển thù lao vào tài khoản này.</p>
          {returnTo && (
            <div className="mt-2">
              <Link href={returnTo} className={buttonClasses("default")}>
                Quay lại lời mời để đồng ý học thử
              </Link>
            </div>
          )}
        </Notice>
      )}
      <Card title="Thông tin ngân hàng">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field
            variant="dialog"
            label="Ngân hàng"
            value={nganHang}
            error={loi.nganHang}
            onChange={(e) => setNganHang(e.target.value)}
            placeholder="Ví dụ: Vietcombank"
          />
          <Field
            variant="dialog"
            label="Số tài khoản"
            inputMode="numeric"
            value={soTk}
            error={loi.soTk}
            onChange={(e) => setSoTk(e.target.value)}
          />
          <Field
            variant="dialog"
            label="Chủ tài khoản"
            value={chuTk}
            error={loi.chuTk}
            onChange={(e) => setChuTk(e.target.value)}
            hint="Nhập đúng tên như trên tài khoản ngân hàng."
          />
          {taiKhoan && (
            <p className="text-xs text-[#52677d]">Cập nhật lần cuối {formatGioNgay(taiKhoan.at)}.</p>
          )}
          <Button type="submit" className="self-start">
            Lưu tài khoản
          </Button>
        </form>
      </Card>
    </div>
  );
}
