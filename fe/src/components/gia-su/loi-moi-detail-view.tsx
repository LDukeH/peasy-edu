"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Circle, MapPin, Phone, User } from "lucide-react";
import {
  getProposalsFindInvitationQueryKey,
  getProposalsFindMyInvitationsQueryKey,
  useProposalsFindInvitation,
  useProposalsRespondAsTutor,
} from "@/api/generated/peasyApi";
import {
  HinhThucHoc,
  KetQuaPhanHoiGiaSu,
  PhanHoiDeXuatGiaSu,
  type TutorInvitationDto,
} from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { Button, buttonClasses } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";
import {
  CAP_HOC_LABEL,
  PHAN_HOI_GS_LABEL,
  formatDateTimeVN,
  formatKhungGioList,
  formatShortDateVN,
  getApiErrorInfo,
} from "@/lib/matching-helpers";
import { gopKhungGio } from "@/lib/yeu-cau/data";
import {
  fmtIsoDate,
  phanHoiLoiMoiGiaSu,
  useLoiMoiGiaSu,
  useLoiMoiGiaSuList,
  useStoreReady,
  type MockLoiMoiItem,
} from "@/lib/yeu-cau/store";
import { DANH_SACH_GIA_SU } from "@/lib/yeu-cau/tutors";

function useRemainingText(deadlineIso?: string | Date | null): string | null {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!deadlineIso) return;
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, [deadlineIso]);

  if (!deadlineIso || nowMs === null) return null;
  const target = typeof deadlineIso === "string" ? new Date(deadlineIso) : deadlineIso;
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - nowMs;
  if (diffMs <= 0) return "Đã quá hạn phản hồi";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `Còn ${hours} giờ ${mins} phút`;
}

export function LoiMoiDetailView() {
  const searchParams = useSearchParams();
  const idParam = Number(searchParams.get("id"));

  if (isMockingEnabled) {
    return <MockInvitationDetailLoader idParam={Number.isFinite(idParam) && idParam > 0 ? idParam : null} />;
  }
  return <ApiInvitationDetailLoader idParam={Number.isFinite(idParam) && idParam > 0 ? idParam : null} />;
}

/* ============================================================================
 * 1. LUỒNG REAL API (W3-BE1)
 * ========================================================================== */

function ApiInvitationDetailLoader({ idParam }: { idParam: number | null }) {
  const { data, isLoading, error } = useProposalsFindInvitation(idParam ?? 0, {
    query: { enabled: !isMockingEnabled && typeof idParam === "number" && idParam > 0 },
  });

  if (!idParam) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Chưa chọn lời mời</h1>
        <Link href="/gia-su/loi-moi" className={cn(buttonClasses("default"), "self-center")}>
          Về danh sách lời mời
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải chi tiết lời mời...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy lời mời</h1>
        {error && <p className="text-sm text-[#9f2424]">{getApiErrorInfo(error).message}</p>}
        <Link href="/gia-su/loi-moi" className={cn(buttonClasses("default"), "self-center")}>
          Về danh sách lời mời
        </Link>
      </div>
    );
  }

  return <ApiInvitationDetailContent invitation={data} />;
}

function ApiInvitationDetailContent({ invitation }: { invitation: TutorInvitationDto }) {
  const queryClient = useQueryClient();
  const respondMutation = useProposalsRespondAsTutor();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsBankAccount, setNeedsBankAccount] = useState(false);

  const yc = invitation.yeuCau;
  const remaining = useRemainingText(invitation.hanPhanHoi);
  const isPending = invitation.phanHoiGiaSu === PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI;
  const isAccepted = invitation.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN;
  const isRejected = invitation.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI;
  const isExpired = invitation.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN;

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getProposalsFindInvitationQueryKey(invitation.id) }),
      queryClient.invalidateQueries({ queryKey: getProposalsFindMyInvitationsQueryKey() }),
    ]);
  };

  const handleAccept = async () => {
    setErrorMsg(null);
    setNeedsBankAccount(false);
    try {
      await respondMutation.mutateAsync({
        id: invitation.id,
        data: { phanHoi: KetQuaPhanHoiGiaSu.NHAN },
      });
      await refresh();
    } catch (err) {
      const info = getApiErrorInfo(err);
      setErrorMsg(info.message);
      if (info.status === 409) {
        if (info.message.toLowerCase().includes("ngân hàng") || info.message.toLowerCase().includes("thù lao")) {
          setNeedsBankAccount(true);
        }
        await refresh();
      }
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lyDo.trim();
    if (!trimmed) {
      setLyDoErr("Vui lòng nhập lý do từ chối lời mời.");
      return;
    }
    setErrorMsg(null);
    try {
      await respondMutation.mutateAsync({
        id: invitation.id,
        data: { phanHoi: KetQuaPhanHoiGiaSu.TU_CHOI, lyDo: trimmed },
      });
      setRejectOpen(false);
      setLyDo("");
      setLyDoErr("");
      await refresh();
    } catch (err) {
      const info = getApiErrorInfo(err);
      setErrorMsg(info.message);
      setRejectOpen(false);
      if (info.status === 409) await refresh();
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/gia-su/loi-moi" className={buttonClasses("outline")}>
          ← Danh sách lời mời
        </Link>
        <Link href="/gia-su" className="text-sm text-[#116f7c] hover:underline">
          Trở về tổng quan
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[32px] font-semibold leading-tight text-[#172b4d]">
          Lời mời dạy học thử · {yc.ma}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs font-semibold text-[#3d5266]">
            {invitation.ma}
          </span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">
            Hạn {formatDateTimeVN(invitation.hanPhanHoi)}
          </span>
        </div>
      </div>

      {errorMsg && (
        <Notice tone="error" title="Không thể thực hiện">
          <p>{errorMsg}</p>
          {needsBankAccount && (
            <div className="mt-2">
              <Link href="/gia-su/ho-so" className={buttonClasses("default")}>
                Cập nhật tài khoản nhận thù lao →
              </Link>
            </div>
          )}
        </Notice>
      )}

      {isAccepted && (
        <Notice tone="success" title="✓ Bạn đã đồng ý nhận lớp học thử">
          Thông tin liên hệ gia đình đã được mở bên dưới. Điều phối viên sẽ liên hệ thống nhất lịch buổi học thử chính thức.
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          {/* Card 1: Nhu cầu của học viên */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Nhu cầu của học viên</h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Môn học / khối lớp</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.tenMonHoc} · Lớp {yc.khoiLop} ({CAP_HOC_LABEL[yc.capHoc]}) · {yc.soHocVien} học viên
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Khu vực học</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.hinhThuc === HinhThucHoc.ONLINE ? "Trực tuyến" : yc.khuVucHoc ?? "Tại nhà"}
                </dd>
              </div>
            </dl>
            <p className="text-sm leading-6 text-[#33465c]">{yc.mucTieu}</p>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Mức hiện tại</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.hocLucHienTai || "Chưa cập nhật"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Yêu cầu riêng của phụ huynh</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.tieuChiGiaSu || "Không có yêu cầu đặc biệt"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Card 2: Lịch & thỏa thuận */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Lịch &amp; thỏa thuận</h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Lịch học mong muốn</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {formatKhungGioList(yc.khungGioMongMuon)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Tần suất &amp; thời lượng</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.soBuoiMoiTuan} buổi / tuần · {yc.thoiLuongPhut} phút / buổi
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Bắt đầu dự kiến</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {formatShortDateVN(yc.ngayMuonBatDau)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Địa điểm</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yc.hinhThuc === HinhThucHoc.ONLINE
                    ? "Trực tuyến"
                    : isAccepted && invitation.lienHePhuHuynh?.diaChiHoc
                      ? invitation.lienHePhuHuynh.diaChiHoc
                      : `Tại nhà gia đình (${yc.khuVucHoc ?? ""}) · Địa chỉ chi tiết mở sau khi nhận lớp`}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#52677d]">
              Thù lao tổng hợp từ buổi đã xác nhận; chốt ngày 03, chi chuyển khoản ngày 15 tháng tiếp theo.
            </p>
          </section>

          {/* Liên hệ phụ huynh khi đã nhận */}
          {isAccepted && invitation.lienHePhuHuynh && (
            <section className="flex flex-col gap-3 rounded-[12px] border border-[#bbf7d0] bg-[#ecfdf3] p-6">
              <h2 className="text-base font-semibold text-[#166534]">
                Thông tin liên hệ gia đình (đã mở khóa)
              </h2>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm text-[#166534]">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Người đại diện</dt>
                    <dd className="font-semibold">{invitation.lienHePhuHuynh.hoTen}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Số điện thoại</dt>
                    <dd className="font-semibold">{invitation.lienHePhuHuynh.soDienThoai || "—"}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Địa chỉ học</dt>
                    <dd className="font-semibold">{invitation.lienHePhuHuynh.diaChiHoc || "Trực tuyến"}</dd>
                  </div>
                </div>
              </dl>
            </section>
          )}

          {/* Card 3: Phản hồi lời mời */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              {isPending ? "Phản hồi lời mời dạy học thử" : "Phản hồi của bạn"}
            </h2>

            {isPending && (
              <>
                <p className="text-xs leading-5 text-[#52677d]">
                  Vui lòng kiểm tra kỹ lịch rảnh và điều kiện tài khoản nhận thù lao trước khi đồng ý. Nếu cần từ chối, hãy ghi rõ lý do để điều phối viên sắp xếp gia sư khác cho gia đình.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button disabled={respondMutation.isPending} onClick={handleAccept}>
                    {respondMutation.isPending ? "Đang xử lý..." : "Đồng ý học thử"}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={respondMutation.isPending}
                    onClick={() => {
                      setLyDo("");
                      setLyDoErr("");
                      setRejectOpen(true);
                    }}
                  >
                    Từ chối lời mời
                  </Button>
                </div>
              </>
            )}

            {isAccepted && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#ecfdf3] px-3.5 py-2 text-xs font-semibold text-[#166534]">
                  <Check className="h-4 w-4" aria-hidden /> Đã đồng ý học thử
                </span>
                <span className="text-xs text-[#52677d]">
                  Liên hệ điều phối nếu có phát sinh lịch đột xuất.
                </span>
              </div>
            )}

            {isRejected && (
              <div className="flex flex-col gap-2">
                <span className="self-start rounded-[8px] bg-[#fdeeee] px-3.5 py-2 text-xs font-semibold text-[#9f2424]">
                  Đã từ chối lời mời
                </span>
                {invitation.lyDoGiaSu && (
                  <p className="text-sm text-[#33465c]">Lý do: {invitation.lyDoGiaSu}</p>
                )}
              </div>
            )}

            {isExpired && (
              <span className="self-start rounded-[8px] bg-[#eef2f6] px-3.5 py-2 text-xs font-semibold text-[#52677d]">
                Lời mời đã quá hạn phản hồi (24 giờ)
              </span>
            )}
          </section>
        </div>

        {/* Right column */}
        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Tóm tắt lời mời học thử</h2>
            <p
              className={cn(
                "flex items-center gap-2 text-xs font-semibold",
                isAccepted
                  ? "text-[#166534]"
                  : isRejected
                    ? "text-[#9f2424]"
                    : isExpired
                      ? "text-[#52677d]"
                      : "text-[#80520b]",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  isAccepted
                    ? "bg-[#16a34a]"
                    : isRejected
                      ? "bg-[#dc2626]"
                      : isExpired
                        ? "bg-[#64748b]"
                        : "bg-[#d97706]",
                )}
              />
              {PHAN_HOI_GS_LABEL[invitation.phanHoiGiaSu]}
            </p>
            <dl className="flex flex-col gap-3 text-xs">
              <div>
                <dt className="text-[#52677d]">Người điều phối</dt>
                <dd className="mt-0.5 font-semibold text-[#172b4d]">Phạm Ngọc Linh · 028 3822 0123</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Hạn phản hồi</dt>
                <dd className="mt-0.5 font-semibold text-[#172b4d]">
                  {formatDateTimeVN(invitation.hanPhanHoi)}
                </dd>
                {isPending && remaining && (
                  <p className="mt-1 text-[11px] font-medium text-[#80520b]">{remaining}</p>
                )}
              </div>
            </dl>
          </section>

          <TutorNextStepsCard accepted={isAccepted} />
        </aside>
      </div>

      {rejectOpen && (
        <Modal title="Từ chối lời mời nhận lớp" onClose={() => setRejectOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={handleReject}>
            <p className="text-sm text-[#52677d]">
              Vui lòng ghi rõ lý do từ chối (ví dụ: trùng lịch thi, lịch dạy đột xuất) để trung tâm sắp xếp cho gia đình.
            </p>
            <TextareaField
              variant="dialog"
              label="Lý do từ chối * (tối đa 500 ký tự)"
              rows={3}
              maxLength={500}
              value={lyDo}
              error={lyDoErr}
              onChange={(e) => {
                setLyDo(e.target.value);
                setLyDoErr("");
              }}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Hủy</Button>
              <Button type="submit" variant="danger" disabled={respondMutation.isPending}>
                {respondMutation.isPending ? "Đang gửi..." : "Xác nhận từ chối"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. LUỒNG MOCK (NEXT_PUBLIC_API_MOCKING="true")
 * ========================================================================== */

function MockInvitationDetailLoader({ idParam }: { idParam: number | null }) {
  const ready = useStoreReady();
  const list = useLoiMoiGiaSuList("GS-001");
  const byId = useLoiMoiGiaSu(idParam ?? 0, "GS-001");
  const item = byId ?? (idParam ? undefined : list[0]);

  if (!ready) return null;

  if (!item) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy lời mời</h1>
        <Link href="/gia-su/loi-moi" className={cn(buttonClasses("default"), "self-center")}>
          Về danh sách lời mời
        </Link>
      </div>
    );
  }

  return <MockInvitationDetailContent item={item} />;
}

function MockInvitationDetailContent({ item }: { item: MockLoiMoiItem }) {
  const { proposal, batch, yeuCau } = item;
  const tutor = DANH_SACH_GIA_SU.find((t) => t.id === proposal.tutorId);
  const [note, setNote] = useState(proposal.loiNhanGiaSu ?? "");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");

  const isPending = proposal.phanHoiGiaSu === "CHUA_PHAN_HOI";
  const isAccepted = proposal.phanHoiGiaSu === "NHAN";
  const isRejected = proposal.phanHoiGiaSu === "TU_CHOI";

  const scheduleLabel = yeuCau.form?.khungGio?.length
    ? gopKhungGio(yeuCau.form.khungGio)
    : "Thứ 2, 6 · 18:30–20:00";
  const tutorFee = tutor?.hocPhi90 ?? 200000;

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lyDo.trim();
    if (!trimmed) {
      setLyDoErr("Vui lòng nhập lý do từ chối lời mời.");
      return;
    }
    phanHoiLoiMoiGiaSu(proposal.id, "TU_CHOI", trimmed);
    setRejectOpen(false);
    setLyDo("");
    setLyDoErr("");
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/gia-su/loi-moi" className={buttonClasses("outline")}>
            ← Danh sách lời mời
          </Link>
          <Link href="/gia-su" className="text-sm text-[#116f7c] hover:underline">
            Trở về tổng quan
          </Link>
        </div>
        {yeuCau.phuHuynhMa === "PH00042" && (
          <Link href={`/gia-dinh/chon-gia-su?ma=${yeuCau.ma}`} className={buttonClasses("outline")}>
            Xem lại phía Gia đình (A02) →
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[32px] font-semibold leading-tight text-[#172b4d]">
          Lời mời dạy học thử · {yeuCau.ma}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs font-semibold text-[#3d5266]">
            {proposal.ma}
          </span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">
            Gửi {batch.thoiDiemGuiText}
          </span>
        </div>
      </div>

      {isAccepted && (
        <Notice tone="success" title="✓ Đã đồng ý học thử">
          Thông tin liên hệ gia đình đã được mở khóa bên dưới để phối hợp lịch dạy học thử.
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          {/* Card 1: Nhu cầu của học viên */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Nhu cầu của học viên</h2>
            <div>
              <p className="text-xs text-[#52677d]">Môn học / khối lớp</p>
              <p className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                {isAccepted ? `${yeuCau.hocVien} · ` : "Học viên · "}
                Lớp {yeuCau.lop} · {yeuCau.mon}
              </p>
            </div>
            <p className="text-sm leading-6 text-[#33465c]">
              {yeuCau.form?.mucTieu ??
                "Cần củng cố nền tảng và rèn cách trình bày. Gia đình mong muốn gia sư kiên nhẫn, giải thích từng bước."}
            </p>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Mức hiện tại</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yeuCau.form?.mucHienTai || "6,5 / 10 · Cần củng cố nền tảng"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Khu vực</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">{yeuCau.diaChi}</dd>
              </div>
            </dl>
          </section>

          {/* Card 2: Lịch & thỏa thuận */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Lịch &amp; thỏa thuận</h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Lịch định kỳ dự kiến</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">{scheduleLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Thù lao đề nghị</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {tutorFee.toLocaleString("vi-VN")} ₫ / buổi 90 phút
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Bắt đầu dự kiến</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {fmtIsoDate(yeuCau.form?.batDau ?? "")} nếu học thử phù hợp
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Địa điểm</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {yeuCau.form?.hinhThuc === "ONLINE"
                    ? "Trực tuyến"
                    : isAccepted
                      ? yeuCau.form?.diaChi || yeuCau.diaChi
                      : "Tại nhà gia đình · Địa chỉ chi tiết sau xác nhận"}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#52677d]">
              Thù lao tổng hợp từ buổi đã xác nhận; chốt ngày 03, chi chuyển khoản ngày 15 tháng tiếp theo.
            </p>
          </section>

          {isAccepted && (
            <section className="flex flex-col gap-3 rounded-[12px] border border-[#bbf7d0] bg-[#ecfdf3] p-6">
              <h2 className="text-base font-semibold text-[#166534]">
                Thông tin liên hệ gia đình (đã mở khóa)
              </h2>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm text-[#166534]">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Phụ huynh</dt>
                    <dd className="font-semibold">{yeuCau.phuHuynh}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Số điện thoại</dt>
                    <dd className="font-semibold">{yeuCau.soDienThoai}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <dt className="text-xs opacity-80">Địa chỉ học</dt>
                    <dd className="font-semibold">{yeuCau.form?.diaChi || yeuCau.diaChi}</dd>
                  </div>
                </div>
              </dl>
            </section>
          )}

          {/* Card 3: Phản hồi lời mời */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">
              {isPending ? "Phản hồi lời mời dạy học thử" : "Phản hồi của bạn"}
            </h2>

            {isPending && (
              <>
                <TextareaField
                  variant="dialog"
                  label="Lời nhắn cho điều phối viên (tùy chọn)"
                  rows={3}
                  placeholder="Nhập ghi chú trước buổi học thử..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={() => phanHoiLoiMoiGiaSu(proposal.id, "NHAN", undefined, note)}>
                    Đồng ý học thử
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setLyDo("");
                      setLyDoErr("");
                      setRejectOpen(true);
                    }}
                  >
                    Từ chối lời mời
                  </Button>
                </div>
              </>
            )}

            {isAccepted && (
              <div className="flex flex-col gap-3">
                {proposal.loiNhanGiaSu && (
                  <div className="rounded-[8px] border border-[#dce4eb] bg-[#f8fbfc] px-4 py-3 text-sm text-[#33465c]">
                    <p className="text-xs text-[#52677d]">Lời nhắn đã gửi</p>
                    <p className="mt-1">“{proposal.loiNhanGiaSu}”</p>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#ecfdf3] px-3.5 py-2 text-xs font-semibold text-[#166534]">
                    <Check className="h-4 w-4" aria-hidden /> Đã đồng ý học thử
                  </span>
                  <span className="rounded-[8px] border border-[#dce4eb] px-3.5 py-2 text-xs text-[#52677d]">
                    Liên hệ điều phối nếu cần rút lại
                  </span>
                </div>
              </div>
            )}

            {isRejected && (
              <div className="flex flex-col gap-2">
                <span className="self-start rounded-[8px] bg-[#fdeeee] px-3.5 py-2 text-xs font-semibold text-[#9f2424]">
                  Đã từ chối lời mời
                </span>
                {proposal.lyDoGiaSu && (
                  <p className="text-sm text-[#33465c]">Lý do: {proposal.lyDoGiaSu}</p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Tóm tắt lời mời học thử</h2>
            <p
              className={cn(
                "flex items-center gap-2 text-xs font-semibold",
                isAccepted ? "text-[#166534]" : isRejected ? "text-[#9f2424]" : "text-[#80520b]",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  isAccepted ? "bg-[#16a34a]" : isRejected ? "bg-[#dc2626]" : "bg-[#d97706]",
                )}
              />
              {isAccepted
                ? `Đã đồng ý học thử · ${proposal.phanHoiLucText ?? "vừa xong"}`
                : PHAN_HOI_GS_LABEL[proposal.phanHoiGiaSu]}
            </p>
            <dl className="flex flex-col gap-3 text-xs">
              <div>
                <dt className="text-[#52677d]">Người điều phối</dt>
                <dd className="mt-0.5 font-semibold text-[#172b4d]">Phạm Ngọc Linh · 028 3822 0123</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Hạn phản hồi</dt>
                <dd className="mt-0.5 font-semibold text-[#172b4d]">
                  {proposal.hanPhanHoiGiaSu ?? "24 giờ kể từ lúc gửi"}
                </dd>
              </div>
            </dl>
          </section>

          <TutorNextStepsCard accepted={isAccepted} />
        </aside>
      </div>

      {rejectOpen && (
        <Modal title="Từ chối lời mời nhận lớp" onClose={() => setRejectOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={handleReject}>
            <p className="text-sm text-[#52677d]">
              Vui lòng ghi rõ lý do từ chối để điều phối viên báo lại với phụ huynh và sắp xếp lịch phù hợp.
            </p>
            <TextareaField
              variant="dialog"
              label="Lý do từ chối * (tối đa 500 ký tự)"
              rows={3}
              maxLength={500}
              value={lyDo}
              error={lyDoErr}
              onChange={(e) => {
                setLyDo(e.target.value);
                setLyDoErr("");
              }}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Hủy</Button>
              <Button type="submit" variant="danger">Xác nhận từ chối</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function TutorNextStepsCard({ accepted }: { accepted: boolean }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <h2 className="text-base font-semibold text-[#172b4d]">
        {accepted ? "Tiến độ sau khi đồng ý học thử" : "Các bước sau khi đồng ý học thử"}
      </h2>
      <ol className="flex flex-col gap-3 text-xs leading-5 text-[#33465c]">
        <li className="flex items-start gap-2.5">
          {accepted ? (
            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#116f7c] text-white">
              <Check className="h-2.5 w-2.5" aria-hidden />
            </span>
          ) : (
            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#52677d]" aria-hidden />
          )}
          <div>
            <p className="font-semibold text-[#172b4d]">
              1. Điều phối xác nhận lịch học thử với gia đình {accepted ? "(Đang xử lý)" : ""}
            </p>
            <p className="text-[#52677d]">Trung tâm gửi thông tin liên hệ và địa chỉ.</p>
          </div>
        </li>
        <li className="flex items-start gap-2.5">
          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#52677d]" aria-hidden />
          <div>
            <p className="font-semibold text-[#172b4d]">2. Thực hiện buổi học thử</p>
            <p className="text-[#52677d]">Đánh giá nền tảng và ghi nhận kết quả.</p>
          </div>
        </li>
        <li className="flex items-start gap-2.5">
          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#52677d]" aria-hidden />
          <div>
            <p className="font-semibold text-[#172b4d]">3. Mở lớp chính thức nếu học thử phù hợp</p>
            <p className="text-[#52677d]">Hai bên thống nhất lịch định kỳ.</p>
          </div>
        </li>
      </ol>
    </section>
  );
}
