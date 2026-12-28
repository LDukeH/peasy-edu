"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Check, ChevronDown, Info, Search, UserCheck } from "lucide-react";
import {
  getMatchingFindRequestProposalsQueryKey,
  getMatchingMatchTutorsQueryKey,
  getRequestsFindAllQueryKey,
  getRequestsFindOneQueryKey,
  useMatchingFindRequestProposals,
  useMatchingMatchTutors,
  useProposalsCreate,
  useRequestsFindAll,
  useRequestsFindOne,
} from "@/api/generated/peasyApi";
import {
  GioiTinh,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
  TrangThaiYeuCau as ApiTrangThaiYeuCau,
  VaiTro,
  type MatchTutorDto,
  type ProposalBatchDto,
  type RequestDetailDto,
} from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge, RequestStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn, formatKhoiLop } from "@/lib/utils";
import {
  CAP_HOC_LABEL,
  GIOI_TINH_MATCH_LABEL,
  HINH_THUC_DAY_MATCH_LABEL,
  HINH_THUC_HOC_LABEL,
  PHAN_HOI_GS_LABEL,
  PHAN_HOI_PH_LABEL,
  formatDateTimeVN,
  formatKhungGioList,
  getApiErrorInfo,
  getInitials,
} from "@/lib/matching-helpers";
import {
  TRANG_THAI_YEU_CAU_LABEL,
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
  gopKhungGio,
} from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  ghiNhanKhongTimDuoc,
  guiDeXuat,
  luuDeXuatNhap,
  useStoreReady,
  useYeuCau,
  type DotDeXuatMock,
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
  const mockRec = useYeuCau(ma);

  if (isMockingEnabled) {
    if (!ready) return <LoadingSkeleton variant="detail" />;
    if (!mockRec) {
      return (
        <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy yêu cầu {ma}</h1>
          <Link href="/dieu-phoi/yeu-cau" className={cn(buttonClasses("default"), "self-center")}>
            Về danh sách yêu cầu
          </Link>
        </div>
      );
    }
    return <MockMatchingView key={mockRec.ma} rec={mockRec} />;
  }

  return <ApiMatchingLoader ma={ma} />;
}

/* ============================================================================
 * 1. LUỒNG REAL API (W3-BE1)
 * ========================================================================== */

function ApiMatchingLoader({ ma }: { ma: string }) {
  const { data: listData, isLoading: listLoading } = useRequestsFindAll(
    { q: ma, pageSize: 20 },
    { query: { enabled: !isMockingEnabled } },
  );
  const matchedSummary = useMemo(
    () => listData?.items.find((item) => item.ma.toUpperCase() === ma.toUpperCase()),
    [listData, ma],
  );
  const reqId = matchedSummary?.id;

  const { data: detailData, isLoading: detailLoading } = useRequestsFindOne(reqId ?? 0, {
    query: { enabled: !isMockingEnabled && typeof reqId === "number" && reqId > 0 },
  });

  if (listLoading || (reqId && detailLoading)) {
    return (
      <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải dữ liệu yêu cầu và gợi ý gia sư...
      </div>
    );
  }

  if (!detailData) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy yêu cầu {ma}</h1>
        <Link href="/dieu-phoi/yeu-cau" className={cn(buttonClasses("default"), "self-center")}>
          Về danh sách yêu cầu
        </Link>
      </div>
    );
  }

  return <ApiMatchingView request={detailData} />;
}

function ApiMatchingView({ request }: { request: RequestDetailDto }) {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const [searchInput, setSearchInput] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [genderInput, setGenderInput] = useState<"" | GioiTinh>("");
  const [appliedGender, setAppliedGender] = useState<"" | GioiTinh>("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [xemThem, setXemThem] = useState(false);
  const [quickTutor, setQuickTutor] = useState<MatchTutorDto | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { data: proposalsData } = useMatchingFindRequestProposals(request.id, {
    query: { enabled: !isMockingEnabled },
  });
  const effectiveStatus = proposalsData?.trangThaiYeuCau ?? request.trangThai;
  const canMatch =
    effectiveStatus === ApiTrangThaiYeuCau.MOI ||
    effectiveStatus === ApiTrangThaiYeuCau.DA_TU_VAN ||
    effectiveStatus === ApiTrangThaiYeuCau.DANG_TIM_GS ||
    effectiveStatus === ApiTrangThaiYeuCau.DA_DE_XUAT;
  const canSendBatch =
    user?.vaiTro === VaiTro.DIEU_PHOI &&
    effectiveStatus === ApiTrangThaiYeuCau.DANG_TIM_GS;

  const {
    data: matchData,
    isLoading: matchLoading,
    error: matchError,
  } = useMatchingMatchTutors(
    request.id,
    {
      q: appliedQ.trim() || undefined,
      gioiTinh: appliedGender || undefined,
      page: 1,
      pageSize: 50,
    },
    { query: { enabled: !isMockingEnabled && canMatch } },
  );

  const createProposalsMutation = useProposalsCreate();

  const items = useMemo(() => matchData?.items ?? [], [matchData]);
  const hienThi = xemThem ? items : items.slice(0, TOP_HIEN_THI);
  const conLai = Math.max(0, items.length - TOP_HIEN_THI);
  const daDu = selectedIds.length >= MAX_DE_XUAT;

  const selectedTutors = useMemo(
    () =>
      selectedIds
        .map((id) => items.find((g) => g.id === id))
        .filter((g): g is MatchTutorDto => !!g),
    [selectedIds, items],
  );

  const toggle = (id: number) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_DE_XUAT ? prev : [...prev, id],
    );
  };

  const applyFilters = () => {
    setAppliedQ(searchInput);
    setAppliedGender(genderInput);
    setXemThem(false);
  };

  const resetFilters = () => {
    setSearchInput("");
    setGenderInput("");
    setAppliedQ("");
    setAppliedGender("");
  };

  const handleSendProposals = async () => {
    if (!canSendBatch || selectedIds.length === 0) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await createProposalsMutation.mutateAsync({
        data: { yeuCauId: request.id, giaSuIds: selectedIds },
      });
      setSelectedIds([]);
      setSuccessMsg(`Đã gửi ${selectedIds.length} hồ sơ gia sư cho phụ huynh.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getMatchingMatchTutorsQueryKey(request.id) }),
        queryClient.invalidateQueries({ queryKey: getMatchingFindRequestProposalsQueryKey(request.id) }),
        queryClient.invalidateQueries({ queryKey: getRequestsFindOneQueryKey(request.id) }),
        queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
      ]);
    } catch (err) {
      const info = getApiErrorInfo(err);
      setErrorMsg(info.message);
      if (info.status === 409) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getMatchingMatchTutorsQueryKey(request.id) }),
          queryClient.invalidateQueries({ queryKey: getMatchingFindRequestProposalsQueryKey(request.id) }),
        ]);
      }
    }
  };

  const latestBatches = proposalsData?.dotDeXuat ?? [];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/dieu-phoi/yeu-cau/${request.ma}`} className={buttonClasses("outline")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Về chi tiết yêu cầu
          </Link>
          <h1 className="text-[28px] font-semibold leading-[38px] text-[#172b4d]">
            Ghép gia sư · {request.ma}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs font-semibold text-[#155e75]">
            {CAP_HOC_LABEL[request.capHoc]} · {formatKhoiLop(request.khoiLop)}
          </span>
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs text-[#3d5266]">
            {HINH_THUC_HOC_LABEL[request.hinhThuc]}
            {request.diaChi ? ` · ${request.diaChi}` : ""}
          </span>
          <span className="rounded-md bg-[#fff7de] px-2.5 py-1.5 text-xs font-medium text-[#7a440a]">
            {TRANG_THAI_YEU_CAU_LABEL[effectiveStatus] ?? effectiveStatus}
          </span>
        </div>
      </div>

      {!canSendBatch && (
        <Notice tone="warning">
          {effectiveStatus === ApiTrangThaiYeuCau.MOI || effectiveStatus === ApiTrangThaiYeuCau.DA_TU_VAN
            ? "Cần ghi nhận đã tư vấn và xác nhận nhu cầu (chuyển sang “Đang tìm gia sư”) trước khi gửi đợt đề xuất."
            : effectiveStatus === ApiTrangThaiYeuCau.DA_DE_XUAT
              ? "Yêu cầu đang chờ phụ huynh chọn và gia sư phản hồi ở đợt đề xuất hiện tại."
              : "Yêu cầu đang ở trạng thái không thể gửi thêm đề xuất mới."}
        </Notice>
      )}

      {errorMsg && <Notice tone="error" title="Không thể thực hiện">{errorMsg}</Notice>}
      {successMsg && <Notice tone="success" title="Thành công">{successMsg}</Notice>}
      {matchError && <Notice tone="error">{getApiErrorInfo(matchError).message}</Notice>}

      <QuyTrinhStepper status={effectiveStatus} />

      {latestBatches.length > 0 && <ApiSentBatchesCard batches={latestBatches} />}

      {canMatch && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[330px_1fr]">
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
              <h2 className="text-base font-semibold text-[#172b4d]">Tiêu chí bắt buộc (Hệ thống tự lọc)</h2>
              <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
                <p className="text-xs text-[#52677d]">Cấp học &amp; khối lớp</p>
                <p className="text-sm font-medium text-[#172b4d]">
                  {CAP_HOC_LABEL[request.capHoc]} · {formatKhoiLop(request.khoiLop)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
                <p className="text-xs text-[#52677d]">Hình thức &amp; địa điểm</p>
                <p className="text-sm font-medium text-[#172b4d]">
                  {HINH_THUC_HOC_LABEL[request.hinhThuc]}
                  {request.diaChi ? ` · ${request.diaChi}` : ""}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
                <p className="text-xs text-[#52677d]">Lịch học mong muốn ({request.soBuoiMoiTuan} buổi/tuần)</p>
                <p className="text-sm text-[#172b4d]">{formatKhungGioList(request.khungGioMongMuon)}</p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] px-3 py-2">
                <p className="text-xs text-[#52677d]">Ngân sách tối đa / buổi</p>
                <p className="text-sm text-[#172b4d]">
                  {request.nganSachMoiBuoi ? `${vnd(request.nganSachMoiBuoi)} / ${request.thoiLuongPhut} phút` : "Chưa khai báo"}
                </p>
                {matchData?.tranThuLaoMoiBuoi != null && (
                  <p className="mt-1 text-[11px] text-[#52677d]">
                    Trần thù lao GS (sau phí {matchData.phiDichVuPhanTram}%):{" "}
                    <span className="font-medium text-[#172b4d]">
                      {vnd(matchData.tranThuLaoMoiBuoi)}
                    </span>
                  </p>
                )}
              </div>

              <div className="border-t border-[#e5ecf2] pt-3 flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#33465c]">
                  Tìm theo mã GS hoặc họ tên
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#52677d]" aria-hidden />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          applyFilters();
                        }
                      }}
                      placeholder="VD: GS00016 hoặc Ngọc Hân"
                      className="h-9 w-full rounded-[8px] border border-[#dce4eb] bg-white pl-9 pr-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
                    />
                  </div>
                </label>

                <SelectField
                  variant="auth"
                  label="Giới tính gia sư"
                  value={genderInput}
                  onChange={(e) => setGenderInput(e.target.value as "" | GioiTinh)}
                >
                  <option value="">Tất cả giới tính</option>
                  <option value={GioiTinh.NAM}>Nam</option>
                  <option value={GioiTinh.NU}>Nữ</option>
                </SelectField>

                <div className="flex items-center gap-2">
                  <Button onClick={applyFilters}>Áp dụng bộ lọc</Button>
                  {(appliedQ || appliedGender) && (
                    <Button variant="outline" onClick={resetFilters}>Đặt lại</Button>
                  )}
                </div>
              </div>

              {matchData && (
                <p className="text-sm text-[#52677d]">
                  {matchData.total} / {matchData.soGiaSuDaXet} hồ sơ đủ điều kiện
                </p>
              )}
            </section>

            <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
              <h2 className="text-base font-semibold text-[#172b4d]">Cách tính điểm phù hợp</h2>
              <ul className="flex flex-col gap-2 text-xs text-[#33465c]">
                <li className="flex items-center justify-between">
                  <span>Kinh nghiệm cùng môn, cùng cấp</span>
                  <span className="font-semibold text-[#116f7c]">50%</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Mức thù lao so với ngân sách</span>
                  <span className="font-semibold text-[#116f7c]">30%</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Mức độ còn trống lớp</span>
                  <span className="font-semibold text-[#116f7c]">20%</span>
                </li>
              </ul>
              <p className="text-xs leading-5 text-[#52677d]">
                Chỉ xếp hạng các gia sư đã đạt 100% tiêu chí cứng (đúng môn, đúng cấp, khớp lịch rảnh, không trùng ca, đủ đệm di chuyển 30 phút).
              </p>
            </section>
          </div>

          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
              <div>
                <h2 className="text-base font-semibold text-[#172b4d]">Kết quả xếp hạng</h2>
                <p className="text-xs text-[#52677d]">
                  {matchLoading
                    ? "Đang tìm gia sư phù hợp..."
                    : `${items.length} gia sư phù hợp · Sắp xếp theo điểm phù hợp giảm dần`}
                </p>
              </div>

              {!matchLoading && items.length === 0 && (
                <div className="flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-[#dce4eb] bg-[#f8fbfc] px-5 py-8 text-center">
                  <p className="text-base font-semibold text-[#172b4d]">Không có gia sư phù hợp với bộ lọc hiện tại</p>
                  <p className="max-w-md text-xs leading-5 text-[#52677d]">
                    Nếu không có gợi ý, hãy kiểm tra lại khung giờ mong muốn (cần ≥ {request.soBuoiMoiTuan} ngày khác nhau) hoặc địa chỉ của yêu cầu.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(appliedQ || appliedGender) && (
                      <Button variant="outline" onClick={resetFilters}>Xóa bộ lọc tìm kiếm</Button>
                    )}
                    <Link href={`/dieu-phoi/yeu-cau/${request.ma}`} className={buttonClasses("default")}>
                      Rà soát yêu cầu
                    </Link>
                  </div>
                </div>
              )}

              {hienThi.map((g) => {
                const dangChon = selectedIds.includes(g.id);
                const khoa = !dangChon && daDu;
                return (
                  <article
                    key={g.id}
                    className={cn(
                      "flex flex-col gap-3 rounded-[10px] border p-4 transition-colors",
                      dangChon ? "border-[#116f7c] bg-[#f4fbfc]" : "border-[#dce4eb] bg-white",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label
                        className={cn(
                          "flex items-start gap-3",
                          khoa || !canSendBatch ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={dangChon}
                          disabled={khoa || !canSendBatch}
                          onChange={() => toggle(g.id)}
                          aria-label={`Chọn ${g.hoTen}`}
                          className="mt-1 h-4 w-4 accent-[#116f7c]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#172b4d]">
                              {g.hoTen} · {g.ma}
                            </span>
                            {g.vuotNganSach && (
                              <span
                                title={
                                  matchData?.tranThuLaoMoiBuoi != null
                                    ? `Thù lao mong muốn vượt trần thù lao ${vnd(matchData.tranThuLaoMoiBuoi)} (ngân sách PH sau phí dịch vụ ${matchData.phiDichVuPhanTram}%)`
                                    : "Thù lao mong muốn vượt trần thù lao từ ngân sách phụ huynh"
                                }
                                className="inline-flex items-center gap-1 rounded bg-[#fff7de] px-2 py-0.5 text-[11px] font-medium text-[#7a440a]"
                              >
                                <AlertTriangle className="h-3 w-3" aria-hidden /> Vượt trần thù lao
                              </span>
                            )}
                          </div>
                          <span className="block text-xs text-[#52677d]">
                            {g.trinhDo} · {g.truongDaoTao} · {GIOI_TINH_MATCH_LABEL[g.gioiTinh]}
                          </span>
                        </div>
                      </label>
                      <div className="text-right shrink-0">
                        <p className="text-3xl font-semibold leading-8 text-[#116f7c]">
                          {Math.round(g.diemPhuHop)}
                        </p>
                        <p className="text-xs text-[#52677d]">/ 100 điểm</p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div>
                        <dt className="text-[#52677d]">Thù lao mong muốn</dt>
                        <dd className="text-sm font-semibold text-[#172b4d]">
                          {g.thuLaoMongMuon ? vnd(g.thuLaoMongMuon) : "Chưa khai báo"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#52677d]">Lịch trùng khớp</dt>
                        <dd className="text-sm font-semibold text-[#172b4d]">
                          {g.khungGioKhop.length} khung giờ
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#52677d]">Số lớp đang dạy</dt>
                        <dd className="text-sm font-semibold text-[#172b4d]">
                          {g.soLopDangDay} / {g.soLopToiDa} lớp
                        </dd>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() => setQuickTutor(g)}
                          className="cursor-pointer text-xs font-semibold text-[#116f7c] hover:underline"
                        >
                          Xem hồ sơ
                        </button>
                      </div>
                    </dl>

                    <p className="text-xs text-[#52677d]">
                      Khớp lịch: {formatKhungGioList(g.khungGioKhop)} · Khu vực: {g.khuVucNhanDay.join(", ") || "Online"}
                    </p>
                  </article>
                );
              })}

              {!xemThem && conLai > 0 && (
                <button
                  type="button"
                  onClick={() => setXemThem(true)}
                  className="flex cursor-pointer items-center gap-1 self-start text-sm font-medium text-[#33465c] hover:text-[#116f7c]"
                >
                  {conLai} hồ sơ khác đủ điều kiện · Xem thêm <ChevronDown className="h-4 w-4" aria-hidden />
                </button>
              )}
            </section>

            <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
              <div>
                <h2 className="text-base font-semibold text-[#172b4d]">
                  Danh sách đề xuất · {selectedIds.length} / {MAX_DE_XUAT}
                </h2>
                <p className="text-xs text-[#52677d]">
                  {selectedTutors.length
                    ? `Thứ tự ưu tiên: ${selectedTutors.map((g, i) => `${i + 1}. ${g.hoTen}`).join(" · ")}`
                    : "Chưa chọn gia sư nào. Tick tối đa 3 hồ sơ ở trên để gửi cho phụ huynh."}
                </p>
              </div>
              {daDu && (
                <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-3 py-3 text-xs leading-[18px] text-[#155e75]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <p className="font-semibold">Đã đạt tối đa {MAX_DE_XUAT} gia sư</p>
                    <p>Bỏ chọn một hồ sơ trước khi thêm gia sư khác.</p>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  disabled={!canSendBatch || selectedIds.length === 0 || createProposalsMutation.isPending}
                  onClick={handleSendProposals}
                >
                  {createProposalsMutation.isPending
                    ? "Đang gửi đề xuất..."
                    : `Gửi ${selectedIds.length || ""} đề xuất cho phụ huynh`.replace("  ", " ")}
                </Button>
              </div>
            </section>
          </div>
        </div>
      )}

      {quickTutor && (
        <Modal title={`${quickTutor.hoTen} · ${quickTutor.ma}`} onClose={() => setQuickTutor(null)}>
          <div className="flex flex-col gap-4 text-sm text-[#33465c]">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#52677d]">Trình độ &amp; trường</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {quickTutor.trinhDo} · {quickTutor.truongDaoTao}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Chuyên ngành</dt>
                <dd className="font-semibold text-[#172b4d]">{quickTutor.chuyenNganh}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Hình thức nhận dạy</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {HINH_THUC_DAY_MATCH_LABEL[quickTutor.hinhThucDay]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Khu vực nhận dạy</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {quickTutor.khuVucNhanDay.join(", ") || "Toàn quốc (Trực tuyến)"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Thù lao mong muốn</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {quickTutor.thuLaoMongMuon ? `${vnd(quickTutor.thuLaoMongMuon)} / buổi` : "Chưa khai báo"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52677d]">Lớp đang phụ trách</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {quickTutor.soLopDangDay} / {quickTutor.soLopToiDa} lớp
                </dd>
              </div>
            </dl>
            <div>
              <p className="text-xs text-[#52677d]">Kinh nghiệm giảng dạy</p>
              <p className="mt-1 leading-6">{quickTutor.kinhNghiem || "Chưa có mô tả chi tiết."}</p>
            </div>
            <div>
              <p className="text-xs text-[#52677d]">Khung giờ khớp với yêu cầu</p>
              <p className="mt-1 font-medium text-[#172b4d]">{formatKhungGioList(quickTutor.khungGioKhop)}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setQuickTutor(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ApiSentBatchesCard({ batches }: { batches: ProposalBatchDto[] }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#172b4d]">
            Các đợt đề xuất đã gửi ({batches.length})
          </h2>
          <p className="text-xs text-[#52677d]">
            Đợt mới nhất hiển thị trên cùng · Theo dõi lựa chọn của phụ huynh và phản hồi gia sư
          </p>
        </div>
      </div>

      {batches.map((batch) => (
        <div key={batch.dot} className="flex flex-col gap-3 rounded-[10px] border border-[#dce4eb] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#172b4d]">
              Đợt {batch.dot} · {batch.deXuat.length} gia sư
            </span>
            <span className="text-[#52677d]">Gửi lúc {formatDateTimeVN(batch.thoiDiemGui)}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5ecf2] text-[#52677d]">
                  <th className="py-2 pr-3 font-semibold text-[#172b4d]">Gia sư</th>
                  <th className="py-2 pr-3 font-semibold">Trình độ / Trường</th>
                  <th className="py-2 pr-3 font-semibold">Điểm phù hợp</th>
                  <th className="py-2 pr-3 font-semibold">Phụ huynh</th>
                  <th className="py-2 font-semibold">Gia sư</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {batch.deXuat.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#172b4d]">
                      {item.giaSu.hoTen} · {item.giaSu.ma}
                    </td>
                    <td className="py-2.5 pr-3 text-[#33465c]">
                      {item.giaSu.trinhDo} · {item.giaSu.truongDaoTao}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#116f7c]">
                      {item.diemPhuHop !== null ? `${Math.round(item.diemPhuHop)} / 100` : "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-[#33465c]">
                      <span>{PHAN_HOI_PH_LABEL[item.phanHoiPhuHuynh]}</span>
                      {item.lyDoPhuHuynh && (
                        <p className="text-[11px] text-[#52677d]">Lý do: {item.lyDoPhuHuynh}</p>
                      )}
                    </td>
                    <td className="py-2.5 text-[#33465c]">
                      {item.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON ? (
                        <div>
                          <span
                            className={cn(
                              "font-medium",
                              item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN
                                ? "text-[#166534]"
                                : item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI ||
                                    item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN
                                  ? "text-[#9f2424]"
                                  : "text-[#80520b]",
                            )}
                          >
                            {PHAN_HOI_GS_LABEL[item.phanHoiGiaSu]}
                          </span>
                          {item.lienHeGiaSu && (
                            <p className="text-[11px] text-[#116f7c]">
                              {item.lienHeGiaSu.soDienThoai} · {item.lienHeGiaSu.email}
                            </p>
                          )}
                          {item.lyDoGiaSu && (
                            <p className="text-[11px] text-[#52677d]">Lý do: {item.lyDoGiaSu}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#52677d]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ============================================================================
 * 2. LUỒNG MOCK (NEXT_PUBLIC_API_MOCKING="true")
 * ========================================================================== */

function MockMatchingView({ rec }: { rec: YeuCauRecord }) {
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
  const [searchQ, setSearchQ] = useState("");
  const [genderFilter, setGenderFilter] = useState<"" | "NAM" | "NU">("");
  const [chon, setChon] = useState<string[]>(rec.deXuat?.tutorIds ?? []);
  const [loiNhan, setLoiNhan] = useState(rec.deXuat?.loiNhan ?? "");
  const [xemThem, setXemThem] = useState(false);
  const [luu, setLuu] = useState(false);
  const [khongTim, setKhongTim] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [quickTutor, setQuickTutor] = useState<GiaSuUngVien | null>(null);

  const choPhep = !isManagerReadOnly && rec.trangThai === "DANG_TIM_GS";
  const coTheXem = rec.trangThai === "DANG_TIM_GS" || rec.trangThai === "DA_DE_XUAT";

  const ketQua = useMemo(
    () =>
      DANH_SACH_GIA_SU.filter((g) => duDieuKien(g, req, applied))
        .filter((g) => {
          if (genderFilter && g.gioiTinh !== genderFilter) return false;
          if (searchQ.trim()) {
            const q = searchQ.trim().toLowerCase();
            return (
              g.ten.toLowerCase().includes(q) ||
              (g.maSo ?? g.id).toLowerCase().includes(q)
            );
          }
          return true;
        })
        .map((g) => ({ g, diem: tongDiem(g) }))
        .sort((a, b) => b.diem - a.diem),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applied, rec.ma, searchQ, genderFilter],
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
    router.refresh();
  };

  const latestBatch: DotDeXuatMock | undefined = rec.dotDeXuat?.[0];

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
            {rec.trangThai === "DA_DE_XUAT" && rec.phuHuynhMa === "PH00042" && (
              <Link href={`/gia-dinh/yeu-cau/${rec.ma}/chon-gia-su`} className={buttonClasses("secondary")}>
                Xem góc nhìn gia đình
              </Link>
            )}
            <Link href={`/dieu-phoi/yeu-cau/${rec.ma}`} className={buttonClasses("secondary")}>
              Về chi tiết yêu cầu
            </Link>
          </>
        }
      />

      {rec.trangThai === "DA_DE_XUAT" && latestBatch && (
        <Notice tone="success" title={`Đã gửi ${latestBatch.deXuat.length} gia sư cho gia đình`}>
          Người nhận: {rec.phuHuynh} · {rec.phuHuynhMa} · Cổng gia đình. Yêu cầu đang ở bước phụ huynh lựa chọn.
        </Notice>
      )}

      {!coTheXem && (
        <div role="status" className="rounded-[8px] bg-[#fff7de] px-4 py-3 text-sm text-[#7a440a]">
          {rec.trangThai === "MOI" || rec.trangThai === "DA_TU_VAN"
            ? "Cần ghi nhận đã tư vấn và xác nhận nhu cầu (chuyển sang Đang tìm gia sư) trước khi gửi đề xuất."
            : "Yêu cầu đang ở trạng thái không còn nhận đề xuất mới nên chỉ xem được danh sách."}
        </div>
      )}

      <QuyTrinhStepper status={rec.trangThai} lyDoHuy={rec.lyDoHuy} />

      {rec.dotDeXuat && rec.dotDeXuat.length > 0 && (
        <MockSentBatchesCard batches={rec.dotDeXuat} />
      )}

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
                <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm text-[#33465c]">
                  <input
                    type="checkbox"
                    checked={draft[c.key]}
                    onChange={(e) => setDraft({ ...draft, [c.key]: e.target.checked })}
                    className="accent-[#116f7c]"
                  />
                  {c.key === "hinhThuc" ? (online ? "Hình thức: Trực tuyến" : "Hình thức: Tại nhà") : c.label}
                </label>
              ))}
            </div>
            <div className="border-t border-[#e5ecf2] pt-3 flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-xs font-medium text-[#33465c]">
                Tìm theo tên / mã gia sư
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="VD: Minh Anh, GS00018"
                  className="h-9 rounded-[8px] border border-[#dce4eb] px-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
                />
              </label>
              <SelectField
                variant="auth"
                label="Giới tính"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as "" | "NAM" | "NU")}
              >
                <option value="">Tất cả</option>
                <option value="NAM">Nam</option>
                <option value="NU">Nữ</option>
              </SelectField>
            </div>
            <Button className="self-start" onClick={() => setApplied(draft)}>
              Áp dụng bộ lọc
            </Button>
            <p className="text-sm text-[#52677d]">
              {ketQua.length} / {DANH_SACH_GIA_SU.length} hồ sơ đủ điều kiện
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
              <div className="flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-[#dce4eb] bg-[#f8fbfc] px-4 py-8 text-center">
                <p className="text-base font-semibold text-[#172b4d]">Không có gia sư phù hợp với bộ lọc hiện tại</p>
                <p className="text-xs text-[#52677d]">
                  Không tự động nới lỏng điều kiện bắt buộc. Rà soát nhu cầu với gia đình trước khi chỉnh sửa bộ lọc.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      setDraft(macDinh);
                      setApplied(macDinh);
                      setSearchQ("");
                      setGenderFilter("");
                    }}
                  >
                    Đặt lại bộ lọc
                  </Button>
                  {choPhep && (
                    <Button variant="secondary" onClick={() => setKhongTim(true)}>
                      Không tìm được gia sư phù hợp
                    </Button>
                  )}
                </div>
              </div>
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
                        aria-label={`Chọn ${g.ten}`}
                        className="mt-1 h-4 w-4 accent-[#116f7c]"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-[#172b4d]">
                          {g.ten} {g.maSo ? `· ${g.maSo}` : ""}
                        </span>
                        <span className="block text-xs text-[#52677d]">
                          {g.bangCap} · {g.kinhNghiemNam} năm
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
                      <dd className="text-sm font-semibold text-[#172b4d]">
                        {g.diemDanhGia.toString().replace(".", ",")} / 5 · {g.soDanhGia} đánh giá
                      </dd>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => setQuickTutor(g)}
                        className="cursor-pointer text-xs font-semibold text-[#116f7c] hover:underline"
                      >
                        Xem hồ sơ
                      </button>
                    </div>
                  </dl>
                  <p className="text-xs text-[#52677d]">
                    {TRONG_SO.map((t) => `${t.short} ${g.diem[t.key]}`).join(" · ")}
                  </p>
                  {warn && (
                    <p role="alert" className="rounded-[8px] bg-[#fff7de] px-3 py-2.5 text-xs leading-[18px] text-[#7a440a]">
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

      {quickTutor && (
        <Modal title={`${quickTutor.ten} · ${quickTutor.maSo ?? quickTutor.id}`} onClose={() => setQuickTutor(null)}>
          <div className="flex flex-col gap-4 text-sm text-[#33465c]">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-full bg-[#ddf2f4] text-sm font-semibold text-[#116f7c]">
                {getInitials(quickTutor.ten)}
              </div>
              <div>
                <p className="font-semibold text-[#172b4d]">{quickTutor.bangCap}</p>
                <p className="text-xs text-[#52677d]">
                  {quickTutor.truongDaoTao ?? "ĐH Sư phạm"} · {quickTutor.kinhNghiemNam} năm kinh nghiệm
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#52677d]">Môn dạy</dt>
                <dd className="font-semibold text-[#172b4d]">{quickTutor.mon.join(", ")}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Khu vực nhận dạy</dt>
                <dd className="font-semibold text-[#172b4d]">{quickTutor.khuVuc.join(", ")}</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Học phí tham khảo</dt>
                <dd className="font-semibold text-[#172b4d]">{vnd(quickTutor.hocPhi90)} / 90 phút</dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Đánh giá</dt>
                <dd className="font-semibold text-[#172b4d]">
                  {quickTutor.diemDanhGia} / 5 ({quickTutor.soDanhGia} đánh giá)
                </dd>
              </div>
            </dl>
            {quickTutor.gioiThieu && (
              <div>
                <p className="text-xs text-[#52677d]">Phương pháp giảng dạy</p>
                <p className="mt-1 leading-6">{quickTutor.gioiThieu}</p>
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setQuickTutor(null)}>Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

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

function MockSentBatchesCard({ batches }: { batches: DotDeXuatMock[] }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <h2 className="text-base font-semibold text-[#172b4d]">
        Danh sách đã gửi ({batches.length} đợt)
      </h2>
      {batches.map((batch) => (
        <div key={batch.dot} className="flex flex-col gap-3 rounded-[10px] border border-[#dce4eb] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#172b4d]">
              Đợt {batch.dot} · {batch.deXuat.length} / 3 gia sư
            </span>
            <span className="text-[#52677d]">
              {batch.nguoiGui} · Gửi lúc {batch.thoiDiemGuiText}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5ecf2] text-[#52677d]">
                  <th className="py-2 pr-3 font-semibold text-[#172b4d]">Gia sư</th>
                  <th className="py-2 pr-3 font-semibold">Chuyên môn / kinh nghiệm</th>
                  <th className="py-2 pr-3 font-semibold">Học phí / 90 phút</th>
                  <th className="py-2 pr-3 font-semibold">Điểm phù hợp</th>
                  <th className="py-2 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {batch.deXuat.map((item) => {
                  const g = DANH_SACH_GIA_SU.find((t) => t.id === item.tutorId);
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#172b4d]">
                        {g?.ten ?? item.tutorId} {g?.maSo ? `· ${g.maSo}` : ""}
                      </td>
                      <td className="py-2.5 pr-3 text-[#33465c]">
                        {g ? `${g.bangCap} · ${g.kinhNghiemNam} năm` : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-[#33465c]">{g ? vnd(g.hocPhi90) : "—"}</td>
                      <td className="py-2.5 pr-3 font-semibold text-[#116f7c]">{item.diemPhuHop} / 100</td>
                      <td className="py-2.5">
                        {item.phanHoiPhuHuynh === "CHON" ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 font-medium text-[#116f7c]">
                              <UserCheck className="h-3.5 w-3.5" aria-hidden />
                              {item.phanHoiGiaSu === "CHUA_PHAN_HOI"
                                ? "Phụ huynh đã chọn · Chờ gia sư"
                                : PHAN_HOI_GS_LABEL[item.phanHoiGiaSu]}
                            </span>
                            {item.phanHoiGiaSu === "NHAN" && g?.soDienThoai && (
                              <span className="text-[11px] text-[#166534]">
                                {g.soDienThoai} · {g.email}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#52677d]">{PHAN_HOI_PH_LABEL[item.phanHoiPhuHuynh]}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {batch.loiNhan && (
            <p className="rounded-[8px] bg-[#f5f8fa] px-3 py-2 text-xs text-[#33465c]">
              Lời nhắn đã gửi: “{batch.loiNhan}”
            </p>
          )}
        </div>
      ))}
    </section>
  );
}
