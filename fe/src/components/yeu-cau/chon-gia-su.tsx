"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Circle, Phone, Mail } from "lucide-react";
import {
  getMatchingFindRequestProposalsQueryKey,
  getRequestsFindAllQueryKey,
  getRequestsFindOneQueryKey,
  useMatchingFindRequestProposals,
  useProposalsRespondAsParent,
  useRequestsFindAll,
  useRequestsFindOne,
} from "@/api/generated/peasyApi";
import {
  KetQuaPhanHoiPhuHuynh,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
  TrangThaiYeuCau as ApiTrangThaiYeuCau,
  type ProposalDto,
  type RequestDetailDto,
  type RequestDto,
} from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { Button, buttonClasses } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { cn, formatKhoiLop } from "@/lib/utils";
import {
  GIOI_TINH_MATCH_LABEL,
  HINH_THUC_HOC_LABEL,
  formatDateTimeVN,
  formatKhungGioList,
  formatShortDateVN,
  getApiErrorInfo,
  getInitials,
} from "@/lib/matching-helpers";
import { TRANG_THAI_YEU_CAU_LABEL, gopKhungGio } from "@/lib/yeu-cau/data";
import {
  TAI_KHOAN_GIA_DINH,
  fmtIsoDate,
  phanHoiDeXuatPhuHuynh,
  tuChoiTatCaDeXuatPhuHuynh,
  useStoreReady,
  useYeuCauList,
  type HoSoDeXuatMock,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";
import { DANH_SACH_GIA_SU, type GiaSuUngVien } from "@/lib/yeu-cau/tutors";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

function SafeAvatar({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className="size-12 shrink-0 rounded-full object-cover border border-[#dce4eb]"
      />
    );
  }
  return (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ddf2f4] text-sm font-semibold text-[#116f7c]">
      {getInitials(name)}
    </div>
  );
}

export function ChonGiaSuWorkspace({ ma }: { ma?: string } = {}) {
  const searchParams = useSearchParams();
  const maParam = ma ?? searchParams.get("ma") ?? "";

  if (isMockingEnabled) {
    return <MockFamilyCompareLoader maParam={maParam} />;
  }
  return <ApiFamilyCompareLoader maParam={maParam} />;
}

/* ============================================================================
 * 1. LUỒNG REAL API (W3-BE1)
 * ========================================================================== */

function ApiFamilyCompareLoader({ maParam }: { maParam: string }) {
  const { data: listData, isLoading } = useRequestsFindAll(
    { page: 1, pageSize: 50 },
    { query: { enabled: !isMockingEnabled } },
  );

  const candidateRequests = useMemo(() => {
    const all = listData?.items ?? [];
    return all.filter(
      (r) =>
        r.trangThai === ApiTrangThaiYeuCau.DA_DE_XUAT ||
        r.trangThai === ApiTrangThaiYeuCau.DANG_HOC_THU ||
        (maParam && r.ma.toUpperCase() === maParam.toUpperCase()),
    );
  }, [listData, maParam]);

  const activeRequest: RequestDto | undefined = useMemo(() => {
    if (maParam) {
      const found = listData?.items.find((r) => r.ma.toUpperCase() === maParam.toUpperCase());
      if (found) return found;
    }
    return candidateRequests[0];
  }, [candidateRequests, listData, maParam]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải danh sách đề xuất gia sư...
      </div>
    );
  }

  if (!activeRequest) {
    return (
      <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Chưa có đợt đề xuất gia sư nào</h1>
        <p className="text-sm text-[#52677d]">
          Khi điều phối viên gửi danh sách gia sư phù hợp cho yêu cầu của gia đình, bạn có thể so sánh và lựa chọn tại đây.
        </p>
        <Link href="/gia-dinh/yeu-cau" className={buttonClasses("default")}>
          Xem danh sách yêu cầu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {candidateRequests.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#52677d]">Chọn yêu cầu:</span>
          {candidateRequests.map((req) => (
            <Link
              key={req.id}
              href={`/gia-dinh/yeu-cau/${req.ma}/chon-gia-su`}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                req.id === activeRequest.id
                  ? "border-[#116f7c] bg-[#eef8f9] text-[#116f7c]"
                  : "border-[#dce4eb] bg-white text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {req.ma} · {formatKhoiLop(req.khoiLop)}
            </Link>
          ))}
        </div>
      )}

      <ApiFamilyCompareContent requestId={activeRequest.id} requestMa={activeRequest.ma} />
    </div>
  );
}

function ApiFamilyCompareContent({
  requestId,
  requestMa,
}: {
  requestId: number;
  requestMa: string;
}) {
  const queryClient = useQueryClient();
  const { data: reqDetail } = useRequestsFindOne(requestId, {
    query: { enabled: !isMockingEnabled },
  });
  const { data: proposalsData, isLoading } = useMatchingFindRequestProposals(requestId, {
    query: { enabled: !isMockingEnabled },
  });
  const respondMutation = useProposalsRespondAsParent();

  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(null);
  const [profileModal, setProfileModal] = useState<ProposalDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ mode: "single"; item: ProposalDto } | { mode: "all" } | null>(null);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const latestBatch = proposalsData?.dotDeXuat?.[0];
  const proposals = latestBatch?.deXuat ?? [];
  const activeChosen = proposals.find(
    (p) =>
      p.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON &&
      (p.phanHoiGiaSu === PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI ||
        p.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN),
  );

  const selectableProposals = proposals.filter(
    (p) => p.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHUA_PHAN_HOI,
  );
  const effectiveSelectedId =
    selectedProposalId && selectableProposals.some((p) => p.id === selectedProposalId)
      ? selectedProposalId
      : (selectableProposals[0]?.id ?? null);
  const selectedItem = proposals.find((p) => p.id === effectiveSelectedId) ?? null;

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getMatchingFindRequestProposalsQueryKey(requestId) }),
      queryClient.invalidateQueries({ queryKey: getRequestsFindOneQueryKey(requestId) }),
      queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
    ]);
  };

  const handleConfirmChoice = async () => {
    if (!selectedItem) return;
    setErrorMsg(null);
    try {
      await respondMutation.mutateAsync({
        id: selectedItem.id,
        data: { phanHoi: KetQuaPhanHoiPhuHuynh.CHON },
      });
      await refreshAll();
    } catch (err) {
      const info = getApiErrorInfo(err);
      setErrorMsg(info.message);
      if (info.status === 409) await refreshAll();
    }
  };

  const handleSubmitReject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lyDo.trim();
    if (!trimmed) {
      setLyDoErr("Vui lòng nhập lý do để điều phối viên lọc lại phù hợp hơn.");
      return;
    }
    setErrorMsg(null);
    try {
      if (rejectTarget?.mode === "single") {
        await respondMutation.mutateAsync({
          id: rejectTarget.item.id,
          data: { phanHoi: KetQuaPhanHoiPhuHuynh.TU_CHOI, lyDo: trimmed },
        });
      } else if (rejectTarget?.mode === "all") {
        for (const item of selectableProposals) {
          await respondMutation.mutateAsync({
            id: item.id,
            data: { phanHoi: KetQuaPhanHoiPhuHuynh.TU_CHOI, lyDo: trimmed },
          });
        }
      }
      setRejectTarget(null);
      setLyDo("");
      setLyDoErr("");
      await refreshAll();
    } catch (err) {
      const info = getApiErrorInfo(err);
      setErrorMsg(info.message);
      setRejectTarget(null);
      if (info.status === 409) await refreshAll();
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải danh sách gia sư đề xuất...
      </div>
    );
  }

  if (!latestBatch || proposals.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Yêu cầu {requestMa} chưa có đề xuất gia sư</h1>
        <p className="text-sm text-[#52677d]">
          Điều phối viên đang tìm kiếm và sàng lọc các gia sư phù hợp nhất cho yêu cầu của bạn.
        </p>
        <Link href={`/gia-dinh/yeu-cau/${requestMa}`} className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về chi tiết yêu cầu
        </Link>
      </div>
    );
  }

  // Biến thể A03: Đã chọn gia sư (chờ gia sư hoặc gia sư đã nhận)
  if (activeChosen) {
    return (
      <ApiChosenTutorStateView
        item={activeChosen}
        requestMa={requestMa}
        requestDetail={reqDetail}
        sentAt={latestBatch.thoiDiemGui}
      />
    );
  }

  const declinedByTutor = proposals.filter(
    (p) =>
      p.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON &&
      (p.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI || p.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">
            Chọn người đồng hành phù hợp
          </h1>
          <p className="text-sm text-[#52677d]">
            Đợt {latestBatch.dot} · Yêu cầu {requestMa}
            {reqDetail ? ` · ${formatKhoiLop(reqDetail.khoiLop)} · ${HINH_THUC_HOC_LABEL[reqDetail.hinhThuc]}` : ""}
          </p>
        </div>
        <Link href={`/gia-dinh/yeu-cau/${requestMa}`} className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Chi tiết yêu cầu
        </Link>
      </div>

      {errorMsg && <Notice tone="error" title="Thông báo">{errorMsg}</Notice>}

      {declinedByTutor.length > 0 && (
        <Notice tone="warning" title="Gia sư trước đó chưa thể nhận lớp">
          Bạn có thể chọn một gia sư khác còn lại trong đợt đề xuất này hoặc đề nghị điều phối viên gửi đợt mới.
        </Notice>
      )}

      <QuyTrinhStepper step={2} />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {proposals.map((item) => {
          const g = item.giaSu;
          const isSelected = item.id === effectiveSelectedId;
          const isRejectedByPH = item.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.TU_CHOI;
          const isTutorUnavailable =
            item.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON &&
            (item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI ||
              item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN);
          const disabled = isRejectedByPH || isTutorUnavailable;

          return (
            <article
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-4 rounded-[12px] border bg-white p-5 transition-colors",
                isSelected && !disabled ? "border-[#116f7c] ring-1 ring-[#116f7c]" : "border-[#dce4eb]",
                disabled && "opacity-70 bg-[#f8fafc]",
              )}
            >
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
                  <Check className="h-3.5 w-3.5" aria-hidden /> Bằng cấp đã xác minh
                </p>

                <div className="flex items-center gap-3">
                  <SafeAvatar src={g.anhChanDungUrl} name={g.hoTen} />
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[#172b4d]">{g.hoTen}</h2>
                    <p className="text-xs text-[#52677d]">
                      {g.ma} · {GIOI_TINH_MATCH_LABEL[g.gioiTinh]}
                    </p>
                  </div>
                </div>

                <div className="text-xs leading-5 text-[#52677d]">
                  <p className="font-medium text-[#33465c]">{g.trinhDo} · {g.chuyenNganh}</p>
                  <p>{g.truongDaoTao}</p>
                </div>

                {reqDetail?.nganSachMoiBuoi && (
                  <p className="text-xl font-bold text-[#116f7c]">
                    ≤ {vnd(reqDetail.nganSachMoiBuoi)} <span className="text-sm font-normal text-[#52677d]">/ {reqDetail.thoiLuongPhut} phút</span>
                  </p>
                )}

                {reqDetail && (
                  <p className="text-xs text-[#52677d]">
                    Khung giờ: {formatKhungGioList(reqDetail.khungGioMongMuon)}
                  </p>
                )}

                <div
                  className={cn(
                    "rounded-[8px] px-3 py-2.5 text-xs leading-5 text-[#172b4d]",
                    isSelected && !disabled ? "bg-[#ddf2f4]" : "bg-[#f5f8fa]",
                  )}
                >
                  {g.gioiThieu || g.kinhNghiem || "Gia sư đáp ứng đầy đủ tiêu chí chuyên môn và lịch học."}
                </div>

                <button
                  type="button"
                  onClick={() => setProfileModal(item)}
                  className="self-start cursor-pointer text-xs font-semibold text-[#116f7c] hover:underline"
                >
                  Xem hồ sơ chi tiết
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eef2f6]">
                {isRejectedByPH ? (
                  <span className="text-xs font-medium text-[#9f2424]">
                    Đã từ chối{item.lyDoPhuHuynh ? ` · ${item.lyDoPhuHuynh}` : ""}
                  </span>
                ) : isTutorUnavailable ? (
                  <span className="text-xs font-medium text-[#80520b]">
                    {item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN
                      ? "Gia sư quá hạn phản hồi"
                      : "Gia sư không nhận lớp"}
                  </span>
                ) : (
                  <>
                    <Button
                      variant={isSelected ? "secondary" : "outline"}
                      onClick={() => setSelectedProposalId(item.id)}
                      className={cn(isSelected && "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]")}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Đang chọn
                        </>
                      ) : (
                        "Chọn gia sư"
                      )}
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setLyDo("");
                        setLyDoErr("");
                        setRejectTarget({ mode: "single", item });
                      }}
                      className="cursor-pointer text-xs text-[#52677d] hover:text-[#9f2424]"
                    >
                      Từ chối
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bảng so sánh chi tiết */}
      <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div>
          <h2 className="text-base font-semibold text-[#172b4d]">So sánh theo tiêu chí học tập</h2>
          <p className="text-xs text-[#52677d]">
            Hồ sơ gia sư đã được trung tâm kiểm duyệt · Liên hệ trực tiếp mở sau khi gia sư nhận lớp
          </p>
        </div>

        <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f1f5f9] text-[#172b4d]">
                <th className="py-3 px-4 font-semibold">Tiêu chí</th>
                {proposals.map((p) => (
                  <th key={p.id} className="py-3 px-4 font-semibold">{p.giaSu.hoTen}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6] text-[#33465c]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Trình độ</td>
                {proposals.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.giaSu.trinhDo} · {p.giaSu.truongDaoTao}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Chuyên ngành</td>
                {proposals.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.giaSu.chuyenNganh}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Kinh nghiệm</td>
                {proposals.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.giaSu.kinhNghiem || "Đã qua kiểm duyệt"}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Phương pháp / Giới thiệu</td>
                {proposals.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.giaSu.gioiThieu || "—"}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Tài liệu bằng cấp</td>
                {proposals.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-[#15803d] font-medium">Đã xác minh</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Khối xác nhận lựa chọn */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="flex flex-col justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-[#172b4d]">Lưu ý lựa chọn gia sư</h2>
            <p className="text-sm leading-6 text-[#33465c]">
              Sau khi bạn xác nhận chọn một gia sư, trung tâm sẽ gửi lời mời dạy học thử với thời hạn phản hồi 24 giờ.
            </p>
          </div>
          <p className="text-xs text-[#52677d]">
            Nếu gia sư bận đột xuất hoặc từ chối, gia đình có thể quay lại chọn hồ sơ khác trong đợt này.
          </p>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div>
            <h2 className="text-base font-semibold text-[#172b4d]">Lựa chọn của gia đình</h2>
            <p className="mt-1 text-sm text-[#33465c]">
              {selectedItem
                ? `Đang chọn: ${selectedItem.giaSu.hoTen} (${selectedItem.giaSu.trinhDo} · ${selectedItem.giaSu.chuyenNganh})`
                : "Không còn hồ sơ chờ lựa chọn trong đợt này."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={!selectedItem || respondMutation.isPending}
              onClick={handleConfirmChoice}
            >
              {respondMutation.isPending ? "Đang gửi..." : "Gửi lựa chọn học thử"}
            </Button>
            {selectableProposals.length > 0 && (
              <Button
                variant="outline"
                disabled={respondMutation.isPending}
                onClick={() => {
                  setLyDo("");
                  setLyDoErr("");
                  setRejectTarget({ mode: "all" });
                }}
              >
                Chưa phù hợp · Đề xuất đợt khác
              </Button>
            )}
          </div>
        </section>
      </div>

      {profileModal && (
        <Modal title={`Hồ sơ gia sư · ${profileModal.giaSu.hoTen}`} onClose={() => setProfileModal(null)}>
          <div className="flex flex-col gap-4 text-sm text-[#33465c]">
            <div className="flex items-center gap-3">
              <SafeAvatar src={profileModal.giaSu.anhChanDungUrl} name={profileModal.giaSu.hoTen} />
              <div>
                <p className="font-semibold text-[#172b4d]">{profileModal.giaSu.hoTen}</p>
                <p className="text-xs text-[#52677d]">
                  {profileModal.giaSu.ma} · {GIOI_TINH_MATCH_LABEL[profileModal.giaSu.gioiTinh]} · Bằng cấp đã xác minh
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-[#52677d]">Trình độ</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.giaSu.trinhDo}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Trường đào tạo</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.giaSu.truongDaoTao}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Chuyên ngành</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.giaSu.chuyenNganh}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Kinh nghiệm</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.giaSu.kinhNghiem || "Đã xác minh"}</dd>
              </div>
            </dl>
            <div>
              <p className="text-xs text-[#52677d]">Giới thiệu phương pháp</p>
              <p className="mt-1 leading-6">{profileModal.giaSu.gioiThieu || "Chưa có mô tả thêm."}</p>
            </div>
            <p className="rounded-[8px] bg-[#f5f8fa] px-3 py-2 text-xs text-[#52677d]">
              Thông tin liên hệ (SĐT, email) của gia sư sẽ được mở sau khi gia sư xác nhận đồng ý nhận lớp.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setProfileModal(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {rejectTarget && (
        <Modal
          title={
            rejectTarget.mode === "single"
              ? `Từ chối hồ sơ ${rejectTarget.item.giaSu.hoTen}`
              : "Đề nghị điều phối viên gửi đợt gia sư khác"
          }
          onClose={() => setRejectTarget(null)}
        >
          <form className="flex flex-col gap-4" onSubmit={handleSubmitReject}>
            <p className="text-sm text-[#52677d]">
              Vui lòng cho biết lý do chưa phù hợp để điều phối viên tìm gia sư sát với mong muốn của gia đình hơn.
            </p>
            <TextareaField
              variant="dialog"
              label="Lý do * (tối đa 500 ký tự)"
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
              <Button variant="outline" onClick={() => setRejectTarget(null)}>Hủy</Button>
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

function ApiChosenTutorStateView({
  item,
  requestMa,
  requestDetail,
  sentAt,
}: {
  item: ProposalDto;
  requestMa: string;
  requestDetail?: RequestDetailDto;
  sentAt: string;
}) {
  const accepted = item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN;
  const g = item.giaSu;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/gia-dinh/yeu-cau" className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh sách yêu cầu
        </Link>
        <h1 className="text-[28px] font-semibold leading-[40px] text-[#172b4d]">
          {accepted ? `Gia sư ${g.hoTen} đã nhận lớp` : `Đã chọn ${g.hoTen}`}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold",
              accepted ? "bg-[#ecfdf3] text-[#166534]" : "bg-[#fff7de] text-[#7a440a]",
            )}
          >
            {accepted ? "Gia sư đã đồng ý học thử" : "Chờ gia sư phản hồi"}
          </span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">
            {requestMa}
          </span>
        </div>
      </div>

      {accepted ? (
        <Notice tone="success" title="Gia sư đã đồng ý dạy học thử">
          Điều phối viên sẽ liên hệ chốt lịch buổi học thử. Bạn có thể liên hệ trực tiếp gia sư bên dưới nếu cần trao đổi thêm.
        </Notice>
      ) : (
        <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 md:grid-cols-3">
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">1. Trạng thái hiện tại</p>
            <p className="mt-1 text-[#33465c]">
              Đã chọn gia sư {g.hoTen}. Lời mời dạy học thử đã được gửi với hạn phản hồi{" "}
              {formatDateTimeVN(item.hanPhanHoiGiaSu)}.
            </p>
          </div>
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">2. Ai xử lý tiếp</p>
            <p className="mt-1 text-[#33465c]">
              Gia sư phản hồi lời mời, sau đó trung tâm xác nhận lịch học thử chính thức với gia đình.
            </p>
          </div>
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">3. Việc bạn có thể làm</p>
            <p className="mt-1 text-[#33465c]">
              Chờ thông báo xác nhận lịch học thử hoặc liên hệ điều phối viên nếu cần thay đổi khung giờ.
            </p>
          </div>
        </div>
      )}

      <QuyTrinhStepper step={accepted ? 3 : 2} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div className="flex items-center gap-3">
              <SafeAvatar src={g.anhChanDungUrl} name={g.hoTen} />
              <div>
                <h2 className="text-base font-semibold text-[#172b4d]">Gia sư gia đình đã chọn</h2>
                <p className="text-xs text-[#52677d]">
                  {g.hoTen} · {g.ma} · Đã xác minh
                </p>
              </div>
            </div>
            <p className="text-sm text-[#33465c]">
              {g.trinhDo} · {g.truongDaoTao} · {g.chuyenNganh}
            </p>
            {g.kinhNghiem && <p className="text-sm text-[#33465c]">{g.kinhNghiem}</p>}

            {accepted && item.lienHeGiaSu && (
              <div className="mt-2 rounded-[10px] border border-[#bbf7d0] bg-[#ecfdf3] p-4 text-xs text-[#166534]">
                <p className="font-semibold">Thông tin liên hệ gia sư</p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4" aria-hidden /> {item.lienHeGiaSu.soDienThoai}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-4 w-4" aria-hidden /> {item.lienHeGiaSu.email}
                  </span>
                </div>
              </div>
            )}
          </section>

          {requestDetail && (
            <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <h2 className="text-base font-semibold text-[#172b4d]">Thông tin buổi học dự kiến</h2>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <dt className="text-[#52677d]">Lịch học mong muốn</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                    {formatKhungGioList(requestDetail.khungGioMongMuon)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Thời lượng / tần suất</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                    {requestDetail.soBuoiMoiTuan} buổi/tuần · {requestDetail.thoiLuongPhut} phút
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Hình thức</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                    {HINH_THUC_HOC_LABEL[requestDetail.hinhThuc]}
                    {requestDetail.diaChi ? ` · ${requestDetail.diaChi}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Ngày muốn bắt đầu</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                    {formatShortDateVN(requestDetail.ngayMuonBatDau)}
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Theo dõi lựa chọn</h2>
            <p className={cn("flex items-center gap-2 text-xs font-semibold", accepted ? "text-[#166534]" : "text-[#80520b]")}>
              <span className={cn("size-2 rounded-full", accepted ? "bg-[#16a34a]" : "bg-[#d97706]")} />
              {accepted ? "Gia sư đã nhận lớp" : "Chờ gia sư phản hồi"}
            </p>
            <ul className="flex flex-col gap-2.5 text-xs text-[#33465c]">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden /> Đề xuất đã nhận · {formatDateTimeVN(sentAt)}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden /> Gia đình đã chọn gia sư
              </li>
              <li className="flex items-center gap-2">
                {accepted ? (
                  <Check className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-[#52677d]" aria-hidden />
                )}
                {accepted ? "Gia sư đã đồng ý học thử" : `Chờ gia sư phản hồi (hạn ${formatDateTimeVN(item.hanPhanHoiGiaSu)})`}
              </li>
              <li className="flex items-center gap-2">
                <Circle className="h-3.5 w-3.5 text-[#52677d]" aria-hidden /> Trung tâm mở lớp học thử
              </li>
            </ul>
          </section>

          <Link href={`/gia-dinh/yeu-cau/${requestMa}`} className={buttonClasses("default")}>
            Về yêu cầu {requestMa}
          </Link>
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. LUỒNG MOCK (NEXT_PUBLIC_API_MOCKING="true")
 * ========================================================================== */

function MockFamilyCompareLoader({ maParam }: { maParam: string }) {
  const ready = useStoreReady();
  const all = useYeuCauList();

  const familyRequests = useMemo(
    () =>
      all.filter(
        (r) =>
          r.phuHuynhMa === TAI_KHOAN_GIA_DINH.ma &&
          (r.dotDeXuat?.length ?? 0) > 0,
      ),
    [all],
  );

  const activeRec = useMemo(() => {
    if (maParam) {
      const match = all.find(
        (r) => r.phuHuynhMa === TAI_KHOAN_GIA_DINH.ma && r.ma.toUpperCase() === maParam.toUpperCase(),
      );
      if (match) return match;
    }
    return (
      familyRequests.find((r) => r.trangThai === "DA_DE_XUAT") ??
      familyRequests[0]
    );
  }, [all, familyRequests, maParam]);

  if (!ready) return null;

  if (!activeRec) {
    return (
      <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Chưa có đợt đề xuất gia sư nào</h1>
        <p className="text-sm text-[#52677d]">
          Khi điều phối viên gửi danh sách gia sư phù hợp cho yêu cầu của gia đình, bạn có thể so sánh và lựa chọn tại đây.
        </p>
        <div className="flex gap-3">
          <Link href="/gia-dinh/yeu-cau" className={buttonClasses("default")}>
            Xem danh sách yêu cầu
          </Link>
          <Link href="/dieu-phoi/yeu-cau/YC01024/ghep-gia-su" className={buttonClasses("outline")}>
            Thử ghép gia sư ở cổng Điều phối
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {familyRequests.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#52677d]">Yêu cầu có đề xuất:</span>
          {familyRequests.map((req) => (
            <Link
              key={req.ma}
              href={`/gia-dinh/yeu-cau/${req.ma}/chon-gia-su`}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                req.ma === activeRec.ma
                  ? "border-[#116f7c] bg-[#eef8f9] text-[#116f7c]"
                  : "border-[#dce4eb] bg-white text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {req.ma} · {req.mon} {req.lop} ({TRANG_THAI_YEU_CAU_LABEL[req.trangThai]})
            </Link>
          ))}
        </div>
      )}

      <MockFamilyCompareContent rec={activeRec} />
    </div>
  );
}

function MockFamilyCompareContent({ rec }: { rec: YeuCauRecord }) {
  const latestBatch = rec.dotDeXuat?.[0];
  const proposals = latestBatch?.deXuat ?? [];
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [profileModal, setProfileModal] = useState<{ item: HoSoDeXuatMock; tutor: GiaSuUngVien } | null>(null);
  const [rejectModal, setRejectModal] = useState<{ mode: "single"; item: HoSoDeXuatMock; tutor: GiaSuUngVien } | { mode: "all" } | null>(null);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");

  if (!latestBatch || proposals.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Yêu cầu {rec.ma} chưa có gia sư đề xuất</h1>
        <p className="text-sm text-[#52677d]">
          Điều phối viên đang tìm kiếm và xếp hạng các gia sư phù hợp nhất cho yêu cầu của bạn.
        </p>
        <Link href={`/gia-dinh/yeu-cau/${rec.ma}`} className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về chi tiết yêu cầu
        </Link>
      </div>
    );
  }

  const activeChosen = proposals.find(
    (p) =>
      p.phanHoiPhuHuynh === "CHON" &&
      (p.phanHoiGiaSu === "CHUA_PHAN_HOI" || p.phanHoiGiaSu === "NHAN"),
  );

  if (activeChosen) {
    const tutor = DANH_SACH_GIA_SU.find((t) => t.id === activeChosen.tutorId);
    if (tutor) {
      return (
        <MockChosenTutorView
          rec={rec}
          item={activeChosen}
          tutor={tutor}
          sentAt={latestBatch.thoiDiemGuiText}
        />
      );
    }
  }

  const cards = proposals
    .map((p) => ({
      item: p,
      tutor: DANH_SACH_GIA_SU.find((t) => t.id === p.tutorId),
    }))
    .filter((entry): entry is { item: HoSoDeXuatMock; tutor: GiaSuUngVien } => !!entry.tutor);

  const selectable = cards.filter((c) => c.item.phanHoiPhuHuynh === "CHUA_PHAN_HOI");
  const currentSelectedId =
    selectedId && selectable.some((c) => c.item.id === selectedId)
      ? selectedId
      : (selectable[0]?.item.id ?? null);
  const currentCard = cards.find((c) => c.item.id === currentSelectedId) ?? null;

  const shortStudent = rec.hocVien.split(" ").slice(-1)[0] || rec.hocVien;
  const scheduleLabel = rec.form?.khungGio?.length ? gopKhungGio(rec.form.khungGio) : "Thứ 3, 5 · 18:30–20:00";

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lyDo.trim();
    if (!trimmed) {
      setLyDoErr("Vui lòng nhập lý do để điều phối viên đề xuất gia sư phù hợp hơn.");
      return;
    }
    if (rejectModal?.mode === "single") {
      phanHoiDeXuatPhuHuynh(rec.ma, rejectModal.item.id, "TU_CHOI", trimmed);
    } else if (rejectModal?.mode === "all") {
      tuChoiTatCaDeXuatPhuHuynh(rec.ma, trimmed);
    }
    setRejectModal(null);
    setLyDo("");
    setLyDoErr("");
  };

  const declinedByTutor = cards.filter(
    (c) => c.item.phanHoiPhuHuynh === "CHON" && (c.item.phanHoiGiaSu === "TU_CHOI" || c.item.phanHoiGiaSu === "QUA_HAN"),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">
            Chọn người đồng hành cùng {shortStudent}
          </h1>
          <p className="text-xs text-[#52677d]">
            {rec.ma} · {rec.mon} lớp {rec.lop} · Đợt đề xuất {latestBatch.dot}
          </p>
        </div>
        <Link href={`/gia-dinh/yeu-cau/${rec.ma}`} className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Chi tiết yêu cầu
        </Link>
      </div>

      {declinedByTutor.length > 0 && (
        <Notice tone="warning" title="Gia sư trước đó chưa thể nhận lớp">
          Gia đình có thể chọn một gia sư khác còn lại trong đợt đề xuất này hoặc yêu cầu đề xuất đợt mới.
        </Notice>
      )}

      {rec.trangThai === "DANG_TIM_GS" && selectable.length === 0 && (
        <Notice tone="info" title="Đã ghi nhận phản hồi của gia đình">
          Toàn bộ hồ sơ trong đợt {latestBatch.dot} đã được đóng. Yêu cầu đã quay về trạng thái “Đang tìm gia sư” để điều phối viên gửi đợt mới.
        </Notice>
      )}

      <QuyTrinhStepper step={2} />

      {/* 3 thẻ so sánh gia sư */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {cards.map(({ item, tutor }) => {
          const isSelected = item.id === currentSelectedId;
          const isRejected = item.phanHoiPhuHuynh === "TU_CHOI";
          const isTutorUnavailable =
            item.phanHoiPhuHuynh === "CHON" &&
            (item.phanHoiGiaSu === "TU_CHOI" || item.phanHoiGiaSu === "QUA_HAN");
          const disabled = isRejected || isTutorUnavailable;

          return (
            <article
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-4 rounded-[12px] border bg-white p-5 transition-colors",
                isSelected && !disabled ? "border-[#116f7c] ring-1 ring-[#116f7c]" : "border-[#dce4eb]",
                disabled && "opacity-70 bg-[#f8fafc]",
              )}
            >
              <div className="flex flex-col gap-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
                  <Check className="h-3.5 w-3.5" aria-hidden /> Bằng cấp đã xác minh
                </p>

                <div className="flex items-center gap-3">
                  <SafeAvatar name={tutor.ten} />
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[#172b4d]">{tutor.ten}</h2>
                    <p className="text-xs text-[#b4690e] font-medium">
                      ★ {tutor.diemDanhGia.toString().replace(".", ",")} / 5 · {tutor.soDanhGia} đánh giá
                    </p>
                  </div>
                </div>

                <div className="text-xs leading-5 text-[#52677d]">
                  <p>{tutor.bangCap}</p>
                  <p>{tutor.truongDaoTao ?? "ĐH Sư phạm TP.HCM"}</p>
                  <p>{tutor.kinhNghiemNam} năm kinh nghiệm · {rec.mon} {rec.lop >= 6 ? "THCS" : ""}</p>
                </div>

                <p className="text-2xl font-bold text-[#116f7c]">
                  {vnd(tutor.hocPhi90)} <span className="text-base font-semibold">/ 90 phút</span>
                </p>

                <p className="text-xs text-[#52677d]">
                  Khung giờ: {scheduleLabel} · Học thử {tutor.lichHocThuDeXuat?.split(" · ")[0] ?? "sắp xếp sớm"}
                </p>

                <div
                  className={cn(
                    "rounded-[8px] px-3 py-2.5 text-xs leading-5 text-[#172b4d]",
                    isSelected && !disabled ? "bg-[#ddf2f4]" : "bg-[#f5f8fa]",
                  )}
                >
                  Lý do đề xuất: {tutor.lyDoDeXuat ?? tutor.gioiThieu ?? "Phù hợp mục tiêu học tập"}
                </div>

                <button
                  type="button"
                  onClick={() => setProfileModal({ item, tutor })}
                  className="self-start cursor-pointer text-xs font-semibold text-[#116f7c] hover:underline"
                >
                  Xem hồ sơ chi tiết
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eef2f6]">
                {isRejected ? (
                  <span className="text-xs font-medium text-[#9f2424]">
                    Đã từ chối{item.lyDoPhuHuynh ? ` · ${item.lyDoPhuHuynh}` : ""}
                  </span>
                ) : isTutorUnavailable ? (
                  <span className="text-xs font-medium text-[#80520b]">Gia sư chưa nhận được lớp</span>
                ) : (
                  <>
                    <Button
                      variant={isSelected ? "secondary" : "outline"}
                      onClick={() => setSelectedId(item.id)}
                      className={cn(isSelected && "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]")}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Đang chọn
                        </>
                      ) : (
                        "Chọn gia sư"
                      )}
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setLyDo("");
                        setLyDoErr("");
                        setRejectModal({ mode: "single", item, tutor });
                      }}
                      className="cursor-pointer text-xs text-[#52677d] hover:text-[#9f2424]"
                    >
                      Từ chối
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bảng so sánh theo mục tiêu */}
      <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div>
          <h2 className="text-base font-semibold text-[#172b4d]">So sánh theo mục tiêu của {shortStudent}</h2>
          <p className="text-xs text-[#52677d]">Cùng buổi học 90 phút · Gia đình thanh toán theo buổi đã xác nhận</p>
        </div>

        <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f1f5f9] text-[#172b4d]">
                <th className="py-3 px-4 font-semibold">Tiêu chí</th>
                {cards.map(({ tutor }) => (
                  <th key={tutor.id} className="py-3 px-4 font-semibold">{tutor.ten}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6] text-[#33465c]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Thế mạnh</td>
                {cards.map(({ tutor }) => (
                  <td key={tutor.id} className="py-3 px-4">{tutor.theManh ?? "Giảng dạy bài bản"}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Phù hợp mục tiêu</td>
                {cards.map(({ tutor }) => (
                  <td key={tutor.id} className="py-3 px-4">{tutor.phuHopMucTieu ?? "Phù hợp"}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Học phí / buổi</td>
                {cards.map(({ tutor }) => (
                  <td key={tutor.id} className="py-3 px-4 font-medium text-[#172b4d]">{vnd(tutor.hocPhi90)}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Lịch học thử có thể chọn</td>
                {cards.map(({ tutor }) => (
                  <td key={tutor.id} className="py-3 px-4">{tutor.lichHocThuDeXuat ?? "Linh hoạt theo tuần"}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#172b4d]">Tài liệu bằng cấp</td>
                {cards.map(({ tutor }) => (
                  <td key={tutor.id} className="py-3 px-4 text-[#15803d] font-medium">Đã xác minh</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Khối gợi ý & hành động xác nhận */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="flex flex-col justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-[#172b4d]">Gợi ý từ điều phối viên</h2>
            <p className="text-sm leading-6 text-[#33465c]">
              “{latestBatch.loiNhan || "Các gia sư đều đáp ứng tốt lịch học và mục tiêu học tập của học viên."}”
            </p>
          </div>
          <p className="text-xs text-[#52677d]">
            {latestBatch.nguoiGui} · Gợi ý chuyên môn, không phải lựa chọn bắt buộc.
          </p>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div>
            <h2 className="text-base font-semibold text-[#172b4d]">Lựa chọn của gia đình</h2>
            <p className="mt-1 text-sm text-[#33465c]">
              {currentCard
                ? `Đang chọn: ${currentCard.tutor.ten} · ${vnd(currentCard.tutor.hocPhi90)} / 90 phút`
                : "Chưa có gia sư nào khả dụng trong đợt này."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={!currentCard}
              onClick={() => {
                if (currentCard) {
                  phanHoiDeXuatPhuHuynh(rec.ma, currentCard.item.id, "CHON");
                }
              }}
            >
              Gửi lựa chọn học thử
            </Button>
            {selectable.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  setLyDo("");
                  setLyDoErr("");
                  setRejectModal({ mode: "all" });
                }}
              >
                Chưa phù hợp · Đề xuất đợt khác
              </Button>
            )}
          </div>
        </section>
      </div>

      {profileModal && (
        <Modal
          title={`Hồ sơ gia sư · ${profileModal.tutor.ten}`}
          onClose={() => setProfileModal(null)}
        >
          <div className="flex flex-col gap-4 text-sm text-[#33465c]">
            <div className="flex items-center gap-3">
              <SafeAvatar name={profileModal.tutor.ten} />
              <div>
                <p className="font-semibold text-[#172b4d]">{profileModal.tutor.ten}</p>
                <p className="text-xs text-[#52677d]">
                  {profileModal.tutor.maSo ?? profileModal.tutor.id} · ★ {profileModal.tutor.diemDanhGia} / 5 ({profileModal.tutor.soDanhGia} đánh giá)
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-[#52677d]">Bằng cấp</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.tutor.bangCap}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Trường đào tạo</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.tutor.truongDaoTao ?? "ĐH Sư phạm TP.HCM"}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Kinh nghiệm</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.tutor.kinhNghiemNam} năm</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Môn giảng dạy</dt>
                <dd className="font-semibold text-[#172b4d]">{profileModal.tutor.mon.join(", ")}</dd>
              </div>
            </dl>
            <div>
              <p className="text-xs text-[#52677d]">Phương pháp giảng dạy</p>
              <p className="mt-1 leading-6">{profileModal.tutor.gioiThieu ?? "Hướng dẫn từng bước, bám sát mục tiêu học viên."}</p>
            </div>
            <p className="rounded-[8px] bg-[#f5f8fa] px-3 py-2 text-xs text-[#52677d]">
              Số điện thoại và email của gia sư sẽ hiển thị sau khi gia sư xác nhận đồng ý nhận lớp.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setProfileModal(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {rejectModal && (
        <Modal
          title={
            rejectModal.mode === "single"
              ? `Từ chối hồ sơ ${rejectModal.tutor.ten}`
              : "Đề nghị điều phối viên gửi đợt gia sư khác"
          }
          onClose={() => setRejectModal(null)}
        >
          <form className="flex flex-col gap-4" onSubmit={handleRejectSubmit}>
            <p className="text-sm text-[#52677d]">
              Nhập lý do chưa phù hợp để trung tâm gửi lại danh sách gia sư sát nhu cầu hơn.
            </p>
            <TextareaField
              variant="dialog"
              label="Lý do * (tối đa 500 ký tự)"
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
              <Button variant="outline" onClick={() => setRejectModal(null)}>Hủy</Button>
              <Button type="submit" variant="danger">Xác nhận từ chối</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function MockChosenTutorView({
  rec,
  item,
  tutor,
  sentAt,
}: {
  rec: YeuCauRecord;
  item: HoSoDeXuatMock;
  tutor: GiaSuUngVien;
  sentAt: string;
}) {
  const accepted = item.phanHoiGiaSu === "NHAN";
  const scheduleLabel = rec.form?.khungGio?.length ? gopKhungGio(rec.form.khungGio) : "Thứ 3, 5 · 18:30–20:00";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/gia-dinh/yeu-cau" className={buttonClasses("outline")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh sách yêu cầu
        </Link>
        <h1 className="text-[28px] font-semibold leading-[40px] text-[#172b4d]">
          {accepted ? `Gia sư ${tutor.ten} đã nhận lớp` : `Đã chọn ${tutor.ten}`}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold",
              accepted ? "bg-[#ecfdf3] text-[#166534]" : "bg-[#fff7de] text-[#7a440a]",
            )}
          >
            {accepted ? "Đã đồng ý học thử" : "Chờ gia sư phản hồi"}
          </span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">
            {rec.ma}
          </span>
        </div>
      </div>

      {accepted ? (
        <Notice tone="success" title="Gia sư đã đồng ý dạy học thử">
          Bạn có thể liên hệ trực tiếp với gia sư bên dưới hoặc chờ điều phối viên xác nhận lịch buổi học thử.
        </Notice>
      ) : (
        <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 md:grid-cols-3">
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">1. Trạng thái hiện tại</p>
            <p className="mt-1 text-[#33465c]">
              Đã chọn {tutor.ten} ({item.chonLucText ?? "vừa xong"}). Lời mời đã gửi đến gia sư, hạn phản hồi{" "}
              {item.hanPhanHoiGiaSu ?? "24 giờ"}.
            </p>
          </div>
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">2. Ai xử lý tiếp</p>
            <p className="mt-1 text-[#33465c]">
              Gia sư phản hồi lời mời, sau đó trung tâm xác nhận lịch học thử chính thức với gia đình.
            </p>
          </div>
          <div className="rounded-[8px] bg-[#f5f8fa] p-3.5 text-xs leading-5">
            <p className="font-semibold text-[#172b4d]">3. Việc bạn có thể làm</p>
            <p className="mt-1 text-[#33465c]">
              Chờ thông báo chốt lịch hoặc chuyển sang Cổng Gia sư để phản hồi lời mời.
            </p>
          </div>
        </div>
      )}

      <QuyTrinhStepper step={accepted ? 3 : 2} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Gia sư gia đình đã chọn</h2>
            <p className="text-xs text-[#52677d]">
              {tutor.ten} · {tutor.maSo ?? tutor.id} · Đã xác minh
            </p>
            <p className="text-sm text-[#33465c]">
              {tutor.bangCap} · {tutor.truongDaoTao ?? "ĐH Sư phạm TP.HCM"} · {tutor.kinhNghiemNam} năm kinh nghiệm · ★{" "}
              {tutor.diemDanhGia.toString().replace(".", ",")} / 5 từ {tutor.soDanhGia} đánh giá
            </p>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-[#52677d]">Học viên / môn</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {rec.hocVien} · {rec.mon} lớp {rec.lop}
                </dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Học phí / 90 phút</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">{vnd(tutor.hocPhi90)}</dd>
              </div>
            </dl>

            {accepted && tutor.soDienThoai && (
              <div className="mt-2 rounded-[10px] border border-[#bbf7d0] bg-[#ecfdf3] p-4 text-xs text-[#166534]">
                <p className="font-semibold">Thông tin liên hệ gia sư (đã mở)</p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4" aria-hidden /> {tutor.soDienThoai}
                  </span>
                  {tutor.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-4 w-4" aria-hidden /> {tutor.email}
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold text-[#172b4d]">Lịch học thử được đề xuất</h2>
            <p className="text-xs text-[#52677d]">
              {accepted ? "Gia sư đã đồng ý lịch học thử" : "Chưa xác nhận · Chưa mở lớp"}
            </p>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-[#52677d]">Ngày dự kiến</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {fmtIsoDate(rec.form?.batDau ?? "")}
                </dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Lịch định kỳ dự kiến</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">{scheduleLabel}</dd>
              </div>
            </dl>
            <p className="text-xs text-[#52677d]">
              Địa điểm: {rec.form?.hinhThuc === "ONLINE" ? "Trực tuyến" : `Tại nhà gia đình · ${rec.diaChi}`}
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Theo dõi lựa chọn</h2>
            <p className={cn("flex items-center gap-2 text-xs font-semibold", accepted ? "text-[#166534]" : "text-[#80520b]")}>
              <span className={cn("size-2 rounded-full", accepted ? "bg-[#16a34a]" : "bg-[#d97706]")} />
              {accepted ? "Gia sư đã đồng ý học thử" : "Chờ gia sư phản hồi"}
            </p>
            <ul className="flex flex-col gap-2.5 text-xs text-[#33465c]">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden /> Đề xuất đã nhận · {sentAt}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden /> Gia đình đã chọn · {item.chonLucText ?? "vừa xong"}
              </li>
              <li className="flex items-center gap-2">
                {accepted ? (
                  <Check className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-[#52677d]" aria-hidden />
                )}
                {accepted ? `Gia sư đồng ý · ${item.phanHoiLucText ?? ""}` : "Gia sư phản hồi lời mời"}
              </li>
              <li className="flex items-center gap-2">
                <Circle className="h-3.5 w-3.5 text-[#52677d]" aria-hidden /> Trung tâm xác nhận lịch học thử
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <h2 className="text-base font-semibold text-[#172b4d]">Luôn có người hỗ trợ</h2>
            <div className="text-xs text-[#33465c]">
              <p className="text-[#52677d]">Điều phối viên</p>
              <p className="mt-0.5 font-semibold text-[#172b4d]">Phạm Ngọc Linh</p>
              <p className="mt-2 text-[#52677d]">Điện thoại trung tâm</p>
              <p className="mt-0.5 font-semibold text-[#172b4d]">028 3822 0123</p>
            </div>
          </section>

          <div className="flex flex-col gap-2">
            <Link href={`/gia-dinh/yeu-cau/${rec.ma}`} className={buttonClasses("default")}>
              Về yêu cầu {rec.ma}
            </Link>
            {!accepted && item.tutorId === "GS-001" && (
              <Link href={`/gia-su/loi-moi/chi-tiet?id=${item.id}`} className={buttonClasses("outline")}>
                Mở lời mời gia sư
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
