"use client";

import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, CheckCircle2, Info } from "lucide-react";
import {
  useSessionsRecordAttendance,
  useSessionsResolveDispute,
  useSessionsUpdateStatus,
} from "@/api/generated/peasyApi";
import {
  BenNghi,
  HuongXuLyPhanDoi,
  TrangThaiBuoiHoc,
  TrangThaiBuoiHocDieuChinh,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
  VaiTro,
} from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { TableFilterBar } from "@/components/common/table-filter-bar";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { cn } from "@/lib/utils";
import {
  formatIsoDateTimeVN,
  invalidateSessionRelatedQueries,
  useBuoiHocApiDetail,
  useBuoiHocApiList,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import {
  BEN_NGHI_LABEL,
  TRANG_THAI_BUOI_HOC_LABEL,
  TRANG_THAI_DIEM_DANH_LABEL,
  TRANG_THAI_XAC_NHAN_LABEL,
  type LichSuDoiChieuItem,
} from "@/lib/buoi-hoc/data";
import {
  dieuPhoiXacNhanDiemDanh,
  resetBuoiHocData,
  useLichSuDoiChieu,
} from "@/lib/buoi-hoc/store";

const DIEM_DANH_RADIOS: Array<{ value: TrangThaiDiemDanh; label: string }> = [
  { value: TrangThaiDiemDanh.CO_MAT, label: "Có mặt" },
  { value: TrangThaiDiemDanh.VANG_CO_PHEP, label: "Vắng có phép" },
  { value: TrangThaiDiemDanh.VANG_KHONG_PHEP, label: "Vắng không phép" },
];

interface DraftEditState {
  diemDanh: TrangThaiDiemDanh;
  noiDungDaDay: string;
  ghiChu: string;
  benNghi: BenNghi;
  lyDoNghi: string;
  thoiDiemBaoNghi: string;
  lyDoDieuChinh: string;
}

function buildInitialDraft(s: BuoiHocApiRecord): DraftEditState {
  return {
    diemDanh: s.diemDanh ?? TrangThaiDiemDanh.CO_MAT,
    noiDungDaDay: s.noiDungDaDay,
    ghiChu: s.ghiChuDiemDanh,
    benNghi: s.benNghi ?? BenNghi.HOC_VIEN,
    lyDoNghi: s.lyDoNghi ?? "",
    thoiDiemBaoNghi: s.thoiDiemBaoNghiText ?? `18:00 ngày ${s.ngayText}`,
    lyDoDieuChinh:
      s.lyDoDieuChinhDieuPhoi ?? "Đã đối chiếu thời gian học với gia sư.",
  };
}

export function DieuPhoiDiemDanhView() {
  const { user } = useAuthSession();
  const { sessions: allSessions, ready, error: listError } = useBuoiHocApiList();
  const mockLichSuDoiChieu = useLichSuDoiChieu();

  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const staffName = user?.hoTen ?? "Phạm Ngọc Linh";
  const defaultDateFilter = isMockingEnabled ? "24/11/2026" : "ALL";

  const [searchQ, setSearchQ] = useState("");
  const [dateFilter, setDateFilter] = useState(defaultDateFilter);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(
    isMockingEnabled ? 207 : null,
  );
  const [draftOverrides, setDraftOverrides] = useState<
    Record<number, Partial<DraftEditState>>
  >({});
  const [toastMsg, setToastMsg] = useState("");

  const availableDates = useMemo(() => {
    const set = new Set(allSessions.map((s) => s.ngayText));
    return Array.from(set);
  }, [allSessions]);

  const filteredSessions = useMemo(() => {
    return allSessions.filter((s) => {
      if (dateFilter !== "ALL" && s.ngayText !== dateFilter) return false;
      if (statusFilter === "PHAN_DOI") {
        if (s.trangThaiXacNhan !== TrangThaiXacNhanBuoiHoc.PHAN_DOI) return false;
      } else if (statusFilter !== "ALL" && s.trangThaiBuoi !== statusFilter) {
        return false;
      }
      if (searchQ.trim()) {
        const q = searchQ.trim().toLowerCase();
        const hay = `${s.lopMa} ${s.hocVienTen} ${s.giaSuTen} ${s.ma}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allSessions, dateFilter, statusFilter, searchQ]);

  const stats = useMemo(() => {
    const base =
      dateFilter === "ALL"
        ? allSessions
        : allSessions.filter((s) => s.ngayText === dateFilter);
    const daXacNhan = base.filter(
      (s) =>
        s.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN ||
        s.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN,
    ).length;
    const cho = base.filter(
      (s) =>
        s.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN ||
        s.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
    ).length;
    const phanDoi = base.filter(
      (s) => s.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI,
    ).length;
    const doiLich = base.filter(
      (s) =>
        s.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA && !!s.ghiChuDoiLichText,
    ).length;
    const vangCoPhep = base.filter(
      (s) => s.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP,
    ).length;
    const vangKhongPhep = base.filter(
      (s) => s.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
    ).length;

    return {
      tong: base.length,
      daXacNhan,
      cho,
      phanDoi,
      doiLich,
      vangCoPhep,
      vangKhongPhep,
    };
  }, [allSessions, dateFilter]);

  const selectedSummary = useMemo(() => {
    if (selectedId !== null) {
      const byFiltered = filteredSessions.find((s) => s.id === selectedId);
      if (byFiltered) return byFiltered;
      const byAll = allSessions.find((s) => s.id === selectedId);
      if (byAll) return byAll;
    }
    return filteredSessions[0] ?? allSessions[0] ?? null;
  }, [allSessions, filteredSessions, selectedId]);

  const { session: selectedSession, isLoading: isDetailLoading } =
    useBuoiHocApiDetail(selectedSummary);

  const lichSuDoiChieu = useMemo<LichSuDoiChieuItem[]>(() => {
    if (isMockingEnabled) return mockLichSuDoiChieu;
    if (!selectedSession) return [];
    const items: LichSuDoiChieuItem[] = [];
    for (const conf of selectedSession.confirmations) {
      if (conf.thoiDiemXuLy && conf.nhanVienXuLy) {
        items.push({
          id: `xl-${conf.id}`,
          tieuDe: `${conf.nhanVienXuLy.hoTen} xử lý phản hồi · ${selectedSession.lopMa}`,
          chiTiet: `${conf.lyDoXuLy ?? "Đã cập nhật"} · ${formatIsoDateTimeVN(conf.thoiDiemXuLy) ?? ""}`,
          loai: "dieu_chinh",
        });
      }
      if (conf.noiDungPhanDoi) {
        items.push({
          id: `pd-${conf.id}`,
          tieuDe: `${conf.nguoiThanhToan.hoTen} phản hồi sai sót`,
          chiTiet: `${conf.noiDungPhanDoi}${conf.thoiDiemPhanHoi ? ` · ${formatIsoDateTimeVN(conf.thoiDiemPhanHoi)}` : ""}`,
          loai: "phan_doi",
        });
      } else if (conf.thoiDiemPhanHoi) {
        items.push({
          id: `xn-${conf.id}`,
          tieuDe: `${conf.nguoiThanhToan.hoTen} · ${TRANG_THAI_XAC_NHAN_LABEL[conf.trangThai]}`,
          chiTiet: formatIsoDateTimeVN(conf.thoiDiemPhanHoi) ?? "",
          loai: "xac_nhan",
        });
      }
    }
    if (selectedSession.lyDoNghi && selectedSession.thoiDiemBaoNghiText) {
      items.push({
        id: `nghi-${selectedSession.id}`,
        tieuDe: `${selectedSession.benNghi ? BEN_NGHI_LABEL[selectedSession.benNghi] : "Báo"} nghỉ · ${selectedSession.lopMa}`,
        chiTiet: `${selectedSession.lyDoNghi} · ${selectedSession.thoiDiemBaoNghiText}`,
        loai: "bao_nghi",
      });
    }
    return items;
  }, [mockLichSuDoiChieu, selectedSession]);

  const activeDraft = useMemo<DraftEditState | null>(() => {
    if (!selectedSession) return null;
    return {
      ...buildInitialDraft(selectedSession),
      ...(draftOverrides[selectedSession.id] ?? {}),
    };
  }, [draftOverrides, selectedSession]);

  const patchSelectedDraft = (sessionId: number, patch: Partial<DraftEditState>) => {
    setDraftOverrides((prev) => ({
      ...prev,
      [sessionId]: {
        ...(prev[sessionId] ?? {}),
        ...patch,
      },
    }));
  };

  const clearSelectedDraft = (sessionId: number) => {
    setDraftOverrides((prev) => {
      if (!(sessionId in prev)) return prev;
      const next = { ...prev };
      delete next[sessionId];
      return next;
    });
  };

  const leaveFootnotes = useMemo(
    () =>
      filteredSessions.filter(
        (s) =>
          (s.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
            s.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP) &&
          s.benNghi &&
          s.lyDoNghi,
      ),
    [filteredSessions],
  );

  if (!ready) {
    return (
      <div className="mx-auto max-w-[1212px] space-y-4">
        <LoadingSkeleton variant="table-row" count={5} />
      </div>
    );
  }

  const activeFilterCount =
    (dateFilter !== defaultDateFilter ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0);

  return (
    <div className="mx-auto flex max-w-[1212px] flex-col gap-5">
      <PageHeader
        title="Điểm danh buổi học"
        actions={
          isMockingEnabled ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                resetBuoiHocData();
                setDraftOverrides({});
                setToastMsg("Đã đặt lại dữ liệu mẫu.");
              }}
            >
              Đặt lại mẫu
            </Button>
          ) : undefined
        }
      />

      {listError && (
        <Notice tone="error" title="Không tải được danh sách buổi học">
          {getApiErrorInfo(listError).message}
        </Notice>
      )}

      <TableFilterBar
        searchValue={searchQ}
        onSearchChange={setSearchQ}
        searchPlaceholder="Tìm lớp, học viên hoặc gia sư..."
        searchAriaLabel="Tìm lớp, học viên hoặc gia sư"
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearchQ("");
          setDateFilter(defaultDateFilter);
          setStatusFilter("ALL");
        }}
        filters={
          <>
            <select
              aria-label="Lọc theo ngày học"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            >
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value="ALL">Tất cả ngày</option>
            </select>

            <select
              aria-label="Lọc theo trạng thái buổi học"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value={TrangThaiBuoiHoc.DA_DIEN_RA}>Đã diễn ra</option>
              <option value={TrangThaiBuoiHoc.CHO_XAC_NHAN}>Chờ xác nhận</option>
              <option value="PHAN_DOI">Phản hồi sai sót</option>
              <option value={TrangThaiBuoiHoc.CHUA_DIEN_RA}>Chưa diễn ra</option>
              <option value={TrangThaiBuoiHoc.NGHI_CO_PHEP}>Nghỉ có phép</option>
              <option value={TrangThaiBuoiHoc.NGHI_KHONG_PHEP}>Nghỉ không phép</option>
            </select>
          </>
        }
      />

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[10px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Bố cục chính 2 cột */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Cột trái: Bảng Danh sách buổi học + Khung chi tiết buổi đang chọn */}
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#10213a]">Danh sách buổi học</h2>
              <p className="text-sm font-bold text-[#10213a]">
                {stats.tong} buổi · {stats.daXacNhan} đã xác nhận · {stats.cho} chờ ·{" "}
                {stats.doiLich} dời lịch · {stats.vangCoPhep} vắng có phép ·{" "}
                {stats.vangKhongPhep} vắng không phép
                {stats.phanDoi > 0 ? ` · ${stats.phanDoi} phản hồi sai sót` : ""}
              </p>
            </div>

            {filteredSessions.length === 0 ? (
              <p className="rounded-[8px] bg-[#f8fafc] px-4 py-6 text-center text-xs text-[#52677d]">
                Không tìm thấy buổi học nào khớp bộ lọc hiện tại.
              </p>
            ) : (
              <>
                <div className="divide-y divide-[#e3e8f0] rounded-[10px] border border-[#e5ecf2] md:hidden">
                  {filteredSessions.map((row) => {
                    const isSelected = selectedSession?.id === row.id;
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        className={cn(
                          "flex w-full flex-col gap-1.5 p-3.5 text-left transition-colors cursor-pointer",
                          isSelected ? "bg-[#eef8f9]" : "bg-white hover:bg-[#f8fbfc]",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#10213a]">
                            {row.lopMa} · {row.hocVienTenNgan}
                          </span>
                          <span className="text-xs font-medium tabular-nums text-[#52677d]">
                            {row.gioBatDau}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#33465c]">
                          <span>GS: {row.giaSuTenNgan}</span>
                          <span>{renderDiemDanhCell(row)}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52677d]">
                          <span>{TRANG_THAI_BUOI_HOC_LABEL[row.trangThaiBuoi]}</span>
                          <span>{renderGiaDinhCell(row)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="hidden overflow-x-auto rounded-[10px] border border-[#e5ecf2] md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e5ecf2] bg-[#f8fafc] text-[#52677d]">
                      <th className="py-2.5 px-3.5 font-semibold text-[#10213a]">Lớp / học viên</th>
                      <th className="py-2.5 px-3 font-semibold">Gia sư</th>
                      <th className="py-2.5 px-3 font-semibold">Giờ</th>
                      <th className="py-2.5 px-3 font-semibold">Điểm danh</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái buổi</th>
                      <th className="py-2.5 px-3 font-semibold">Bên nghỉ</th>
                      <th className="py-2.5 px-3.5 font-semibold">Gia đình</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredSessions.map((row) => {
                      const isSelected = selectedSession?.id === row.id;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedId(row.id)}
                          className={cn(
                            "cursor-pointer transition-colors",
                            isSelected ? "bg-[#eef8f9]" : "hover:bg-[#f8fbfc]",
                          )}
                        >
                          <td className="py-3 px-3.5 font-bold text-[#10213a]">
                            {row.lopMa} · {row.hocVienTenNgan}
                          </td>
                          <td className="py-3 px-3 text-[#33465c]">{row.giaSuTenNgan}</td>
                          <td className="py-3 px-3 tabular-nums text-[#33465c]">{row.gioBatDau}</td>
                          <td className="py-3 px-3">{renderDiemDanhCell(row)}</td>
                          <td className="py-3 px-3 text-[#33465c]">
                            {TRANG_THAI_BUOI_HOC_LABEL[row.trangThaiBuoi]}
                          </td>
                          <td className="py-3 px-3 text-[#33465c]">
                            {row.benNghi ? BEN_NGHI_LABEL[row.benNghi] : "—"}
                          </td>
                          <td className="py-3 px-3.5">{renderGiaDinhCell(row)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}

            {/* Chú thích buổi nghỉ dưới bảng đúng theo Figma */}
            <div className="flex flex-col gap-1 text-xs leading-5 text-[#33465c]">
              {leaveFootnotes.map((item) => (
                <p key={item.id}>
                  {item.lopMa} · {item.benNghi ? BEN_NGHI_LABEL[item.benNghi] : "Báo"} nghỉ:{" "}
                  {item.lyDoNghi}
                  {item.thoiDiemBaoNghiText ? ` · Báo lúc ${item.thoiDiemBaoNghiText}.` : "."}
                </p>
              ))}
              <p className="text-[#52677d]">
                Buổi nghỉ bắt buộc có bên nghỉ, lý do và thời điểm báo; thiếu thông tin thì không
                thể lưu.
              </p>
            </div>
          </section>

          {selectedSession && activeDraft && (
            <CoordinatorSessionEditor
              session={selectedSession}
              draft={activeDraft}
              isManagerReadOnly={isManagerReadOnly}
              onPatchDraft={(patch) => patchSelectedDraft(selectedSession.id, patch)}
            />
          )}
        </div>

        {/* Cột phải: Xác nhận thay đổi điểm danh + Lịch sử đối chiếu */}
        <aside className="flex flex-col gap-5">
          {selectedSession && activeDraft && (
            <CoordinatorSessionConfirmSidebar
              key={`confirm-${selectedSession.id}`}
              session={selectedSession}
              draft={activeDraft}
              staffName={staffName}
              isManagerReadOnly={isManagerReadOnly}
              isDetailLoading={isDetailLoading}
              onPatchDraft={(patch) => patchSelectedDraft(selectedSession.id, patch)}
              onResetDraft={() => clearSelectedDraft(selectedSession.id)}
              onSaved={(msg) => {
                clearSelectedDraft(selectedSession.id);
                setToastMsg(msg);
              }}
            />
          )}

          <section className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Lịch sử đối chiếu</h2>
            {lichSuDoiChieu.length === 0 ? (
              <p className="text-xs text-[#52677d]">Chưa có lịch sử đối chiếu cho buổi này.</p>
            ) : (
              <ul className="flex flex-col gap-3 text-xs">
                {lichSuDoiChieu.slice(0, 8).map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-0.5">
                    <p className="flex items-center gap-1.5 font-semibold text-[#33465c]">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#116f7c]" aria-hidden="true" />
                      <span>{entry.tieuDe}</span>
                    </p>
                    <p className="pl-5 text-[#52677d]">{entry.chiTiet}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ==================== Thành phần chỉnh sửa & xác nhận điểm danh ==================== */

function CoordinatorSessionEditor({
  session,
  draft,
  isManagerReadOnly,
  onPatchDraft,
}: {
  session: BuoiHocApiRecord;
  draft: DraftEditState;
  isManagerReadOnly: boolean;
  onPatchDraft: (patch: Partial<DraftEditState>) => void;
}) {
  const isLocked = isManagerReadOnly || session.daKhoaTaiChinh;
  const isLeave =
    draft.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP ||
    draft.diemDanh === TrangThaiDiemDanh.VANG_KHONG_PHEP;

  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
      <h2 className="text-base font-bold text-[#10213a]">
        Buổi {session.soBuoi} · {session.lopMa}
      </h2>

      {session.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI &&
        session.noiDungPhanDoi && (
          <div className="flex items-start gap-2.5 rounded-[10px] border border-[#c93b3b]/30 bg-[#fdeeee] px-4 py-3 text-xs leading-5 text-[#9f2424]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">
                Phản hồi thông tin buổi học từ gia đình {session.phuHuynhTen}
              </p>
              <p>“{session.noiDungPhanDoi}”</p>
            </div>
          </div>
        )}

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
        <div className="flex flex-col gap-0.5">
          <dt className="text-[#52677d]">Học viên</dt>
          <dd className="text-sm font-bold text-[#10213a]">{session.hocVienTen}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-[#52677d]">Thời gian thực tế</dt>
          <dd className="text-sm font-bold text-[#10213a]">
            {session.ngayText.slice(0, 5)} · {session.gioBatDau}–{session.gioKetThuc}
          </dd>
        </div>
      </dl>

      {/* Khối chọn Điểm danh + quy tắc tính học phí/thù lao đúng theo Figma */}
      <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4">
        <span className="text-xs font-medium text-[#52677d]">Điểm danh</span>
        <div className="flex flex-wrap items-center gap-5">
          {DIEM_DANH_RADIOS.map((opt) => (
            <label
              key={opt.value}
              className={cn(
                "inline-flex items-center gap-2 text-xs font-medium text-[#172b4d]",
                isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
            >
              <input
                type="radio"
                name={`coord-dd-${session.id}`}
                value={opt.value}
                checked={draft.diemDanh === opt.value}
                disabled={isLocked}
                onChange={() => onPatchDraft({ diemDanh: opt.value })}
                className="size-4 accent-[#116f7c]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <div className="space-y-0.5 text-xs leading-5 text-[#33465c]">
          <p>Nghỉ không phép — Học viên nghỉ: tính 50% học phí; gia sư nhận 50% thù lao.</p>
          <p>Gia sư nghỉ: học phí 0 ₫; thù lao 0 ₫; ghi 1 vi phạm.</p>
          <p>Có mặt: tính 100% · Nghỉ có phép: không tính học phí.</p>
        </div>
      </div>

      {isLeave ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`coord-ben-nghi-${session.id}`}
              className="text-xs font-medium text-[#52677d]"
            >
              Bên nghỉ *
            </label>
            <select
              id={`coord-ben-nghi-${session.id}`}
              value={draft.benNghi}
              disabled={isLocked}
              onChange={(e) => onPatchDraft({ benNghi: e.target.value as BenNghi })}
              className="h-[40px] rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
            >
              <option value={BenNghi.HOC_VIEN}>Học viên</option>
              <option value={BenNghi.GIA_SU}>Gia sư</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`coord-thoi-diem-nghi-${session.id}`}
              className="text-xs font-medium text-[#52677d]"
            >
              Thời điểm báo nghỉ *
            </label>
            <input
              id={`coord-thoi-diem-nghi-${session.id}`}
              type="text"
              value={draft.thoiDiemBaoNghi}
              disabled={isLocked}
              placeholder="VD: 17:30 ngày 23/11/2026"
              onChange={(e) => onPatchDraft({ thoiDiemBaoNghi: e.target.value })}
              className="h-[40px] rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor={`coord-ly-do-nghi-${session.id}`}
              className="text-xs font-medium text-[#52677d]"
            >
              Lý do nghỉ *
            </label>
            <input
              id={`coord-ly-do-nghi-${session.id}`}
              type="text"
              value={draft.lyDoNghi}
              disabled={isLocked}
              placeholder="Nhập lý do báo nghỉ..."
              onChange={(e) => onPatchDraft({ lyDoNghi: e.target.value })}
              className="h-[40px] rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`coord-noi-dung-${session.id}`}
            className="text-xs font-medium text-[#52677d]"
          >
            Nội dung đã dạy *
          </label>
          <textarea
            id={`coord-noi-dung-${session.id}`}
            rows={2}
            value={draft.noiDungDaDay}
            disabled={isLocked}
            placeholder="Nhập nội dung kiến thức đã dạy trong buổi..."
            onChange={(e) => onPatchDraft({ noiDungDaDay: e.target.value })}
            className="w-full rounded-[8px] border border-[#dce4eb] bg-white p-3 text-xs leading-5 text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`coord-ghi-chu-${session.id}`}
          className="text-xs font-medium text-[#52677d]"
        >
          Ghi chú
        </label>
        <textarea
          id={`coord-ghi-chu-${session.id}`}
          rows={2}
          value={draft.ghiChu}
          disabled={isLocked}
          placeholder="Ghi chú điểm danh / thái độ học tập..."
          onChange={(e) => onPatchDraft({ ghiChu: e.target.value })}
          className="w-full rounded-[8px] border border-[#dce4eb] bg-white p-3 text-xs leading-5 text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
        />
      </div>
    </section>
  );
}

function CoordinatorSessionConfirmSidebar({
  session,
  draft,
  staffName,
  isManagerReadOnly,
  isDetailLoading,
  onPatchDraft,
  onResetDraft,
  onSaved,
}: {
  session: BuoiHocApiRecord;
  draft: DraftEditState;
  staffName: string;
  isManagerReadOnly: boolean;
  isDetailLoading: boolean;
  onPatchDraft: (patch: Partial<DraftEditState>) => void;
  onResetDraft: () => void;
  onSaved: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState("");

  const recordAttendanceMutation = useSessionsRecordAttendance();
  const updateStatusMutation = useSessionsUpdateStatus();
  const resolveDisputeMutation = useSessionsResolveDispute();

  const isPending =
    recordAttendanceMutation.isPending ||
    updateStatusMutation.isPending ||
    resolveDisputeMutation.isPending;

  const isLocked = isManagerReadOnly || session.daKhoaTaiChinh;
  const isLeave =
    draft.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP ||
    draft.diemDanh === TrangThaiDiemDanh.VANG_KHONG_PHEP;

  const tutorRecordedClock = session.baoCaoGuiLucText
    ? session.baoCaoGuiLucText.split("·")[1]?.trim() ?? "—"
    : `${session.gioBatDau}–${session.gioKetThuc}`;

  const handleSave = async () => {
    setErrorMsg("");

    if (isLeave) {
      if (!draft.benNghi || !draft.lyDoNghi.trim() || !draft.thoiDiemBaoNghi.trim()) {
        setErrorMsg(
          "Buổi nghỉ bắt buộc có đầy đủ bên nghỉ, lý do nghỉ và thời điểm báo nghỉ.",
        );
        return;
      }
    } else if (!draft.noiDungDaDay.trim()) {
      setErrorMsg("Vui lòng nhập nội dung đã dạy trước khi xác nhận điểm danh.");
      return;
    }

    if (draft.lyDoDieuChinh.trim().length < 5) {
      setErrorMsg("Vui lòng nhập lý do điều chỉnh / đối chiếu (tối thiểu 5 ký tự).");
      return;
    }

    if (!isMockingEnabled) {
      if (isDetailLoading) {
        setErrorMsg("Đang tải chi tiết buổi học, vui lòng thử lại sau giây lát.");
        return;
      }

      try {
        if (session.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI) {
          const disputedConf = session.confirmations.find(
            (c) => c.trangThai === TrangThaiXacNhanBuoiHoc.PHAN_DOI,
          );
          const targetPayerId = disputedConf?.nguoiThanhToan.id ?? session.nguoiThanhToanId;
          if (!targetPayerId) {
            setErrorMsg("Không xác định được người thanh toán đang phản đối.");
            return;
          }
          const attendanceUnchanged =
            draft.diemDanh === session.diemDanh &&
            draft.ghiChu.trim() === session.ghiChuDiemDanh.trim();
          const payerStudents = session.students.filter(
            (st) => st.nguoiThanhToanId === targetPayerId,
          );
          await resolveDisputeMutation.mutateAsync({
            id: session.id,
            nguoiThanhToanId: targetPayerId,
            data: attendanceUnchanged
              ? {
                  // W4-C1: Khi GIU_NGUYEN không được gửi mảng diemDanh
                  huongXuLy: HuongXuLyPhanDoi.GIU_NGUYEN,
                  lyDoXuLy: draft.lyDoDieuChinh.trim(),
                }
              : {
                  huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
                  lyDoXuLy: draft.lyDoDieuChinh.trim(),
                  diemDanh: (payerStudents.length > 0 ? payerStudents : session.students).map(
                    (st, idx) => ({
                      hocVienId: st.hocVienId,
                      trangThai: idx === 0 ? draft.diemDanh : st.trangThai,
                      ghiChu: idx === 0 ? draft.ghiChu.trim() || null : st.ghiChu.trim() || null,
                    }),
                  ),
                },
          });
        } else if (isLeave) {
          await updateStatusMutation.mutateAsync({
            id: session.id,
            data: {
              trangThai:
                draft.diemDanh === TrangThaiDiemDanh.VANG_CO_PHEP
                  ? TrangThaiBuoiHocDieuChinh.NGHI_CO_PHEP
                  : TrangThaiBuoiHocDieuChinh.NGHI_KHONG_PHEP,
              benNghi: draft.benNghi,
              lyDo: `${draft.lyDoNghi.trim()} (${draft.lyDoDieuChinh.trim()})`.slice(0, 500),
            },
          });
        } else {
          if (session.students.length === 0) {
            setErrorMsg("Chưa tải được danh sách học viên ghi danh của lớp này.");
            return;
          }
          await recordAttendanceMutation.mutateAsync({
            id: session.id,
            data: {
              noiDungDaDay: draft.noiDungDaDay.trim(),
              baiTap: session.baiTapDuocGiao || null,
              nhanXet: session.tienBoHocVien || null,
              diemDanh: session.students.map((st, idx) => ({
                hocVienId: st.hocVienId,
                trangThai: idx === 0 ? draft.diemDanh : st.trangThai,
                ghiChu: idx === 0 ? draft.ghiChu.trim() || null : st.ghiChu.trim() || null,
              })),
            },
          });
        }

        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: session.id,
          classId: session.lopId,
        });
        onSaved(
          `Đã cập nhật điểm danh (${TRANG_THAI_DIEM_DANH_LABEL[draft.diemDanh]}) cho ${session.lopMa} · ${session.hocVienTen}.`,
        );
      } catch (err) {
        setErrorMsg(getApiErrorInfo(err).message);
      }
      return;
    }

    dieuPhoiXacNhanDiemDanh({
      buoiId: session.id,
      diemDanh: draft.diemDanh,
      noiDungDaDay: draft.noiDungDaDay,
      ghiChuDiemDanh: draft.ghiChu,
      lyDoDieuChinh: draft.lyDoDieuChinh,
      benNghi: isLeave ? draft.benNghi : null,
      lyDoNghi: isLeave ? draft.lyDoNghi : null,
      thoiDiemBaoNghiText: isLeave ? draft.thoiDiemBaoNghi : null,
      dieuPhoiTen: staffName,
    });

    onSaved(
      `Đã cập nhật điểm danh (${TRANG_THAI_DIEM_DANH_LABEL[draft.diemDanh]}) cho ${session.lopMa} · ${session.hocVienTen}.`,
    );
  };

  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
      <h2 className="text-base font-bold text-[#10213a]">Xác nhận thay đổi điểm danh</h2>

      <div className="rounded-[10px] bg-[#e6f5f8] p-3.5 text-xs leading-5 text-[#116f7c]">
        <p className="flex items-center gap-1.5 font-semibold">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Bạn muốn xác nhận {TRANG_THAI_DIEM_DANH_LABEL[draft.diemDanh].toLowerCase()}?
          </span>
        </p>
        <p className="mt-0.5">
          {session.lopMa} · {session.hocVienTen} · {session.ngayText}. Thao tác này sẽ gửi yêu cầu
          xác nhận cho gia đình.
        </p>
      </div>

      <div className="flex flex-col gap-0.5 text-xs">
        <span className="text-[#52677d]">Gia sư ghi nhận</span>
        <span className="font-medium text-[#172b4d]">
          {session.giaSuTen} · {tutorRecordedClock}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`ly-do-dieu-chinh-${session.id}`}
          className="text-xs font-medium text-[#52677d]"
        >
          Lý do điều chỉnh
        </label>
        <input
          id={`ly-do-dieu-chinh-${session.id}`}
          type="text"
          value={draft.lyDoDieuChinh}
          disabled={isLocked}
          onChange={(e) => {
            onPatchDraft({ lyDoDieuChinh: e.target.value });
            if (errorMsg) setErrorMsg("");
          }}
          className="h-[40px] w-full rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
        />
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-[#c93b3b]">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col items-start gap-2.5">
        <Button
          type="button"
          disabled={isLocked}
          isLoading={isPending}
          onClick={handleSave}
        >
          Xác nhận &amp; gửi gia đình
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={isLocked || isPending}
          onClick={() => {
            onResetDraft();
            setErrorMsg("");
          }}
        >
          Hủy thay đổi
        </Button>
      </div>

      <div className="space-y-1 text-xs leading-5 text-[#52677d]">
        <p>Không tính học phí trước khi gia đình xác nhận.</p>
        <p>Gia đình không phản hồi sau 48 giờ: hệ thống tự động xác nhận.</p>
      </div>
    </section>
  );
}

/* ==================== Helpers render ô bảng Danh sách buổi học ==================== */

function renderDiemDanhCell(row: BuoiHocApiRecord) {
  if (!row.diemDanh) {
    return <span className="text-[#52677d]">—</span>;
  }
  const dotColor =
    row.diemDanh === TrangThaiDiemDanh.CO_MAT
      ? "bg-[#116f7c]"
      : "bg-[#475569]";

  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-[#33465c]">
      <span className={cn("size-2 shrink-0 rounded-full", dotColor)} aria-hidden="true" />
      <span>{TRANG_THAI_DIEM_DANH_LABEL[row.diemDanh]}</span>
    </span>
  );
}

function renderGiaDinhCell(row: BuoiHocApiRecord) {
  if (row.ghiChuDoiLichText) {
    return <span className="text-[#52677d]">{row.ghiChuDoiLichText}</span>;
  }

  if (
    row.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
    (row.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP && row.benNghi === BenNghi.GIA_SU)
  ) {
    return <span className="text-[#52677d]">Không tính phí</span>;
  }

  if (
    row.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP &&
    row.benNghi === BenNghi.HOC_VIEN
  ) {
    return <span className="font-medium text-[#b2730d]">Tính 50% phí</span>;
  }

  if (
    row.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN ||
    row.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-[#33465c]">
        <span className="size-2 shrink-0 rounded-full bg-[#116f7c]" aria-hidden="true" />
        <span>Đã xác nhận</span>
      </span>
    );
  }

  if (row.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-[#c93b3b]">
        <span className="size-2 shrink-0 rounded-full bg-[#c93b3b]" aria-hidden="true" />
        <span>Phản hồi sai sót</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-[#33465c]">
      <span className="size-2 shrink-0 rounded-full bg-[#b2730d]" aria-hidden="true" />
      <span>Chờ xác nhận</span>
    </span>
  );
}
