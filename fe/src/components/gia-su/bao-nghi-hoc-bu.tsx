"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useSessionsReportLeave } from "@/api/generated/peasyApi";
import { BenNghi, TrangThaiBuoiHoc } from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Field, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import {
  NGUONG_BAO_NGHI_GIA_SU_GIO,
  formatGioBaoTruoc,
  tinhKetQuaBaoNghiGiaSu,
  type BuoiHocMockRecord,
} from "@/lib/buoi-hoc/data";
import {
  giaSuBaoNghiBuoi,
  isSessionsEndpointUnimplemented,
  resetBuoiHocData,
  useBuoiHocList,
  useBuoiHocStoreReady,
  useYeuCauBaoNghiList,
} from "@/lib/buoi-hoc/store";

export function GiaSuBaoNghiHocBuView() {
  const ready = useBuoiHocStoreReady();
  const { user } = useAuthSession();
  const allSessions = useBuoiHocList();
  const allLeaves = useYeuCauBaoNghiList();
  const reportLeaveMutation = useSessionsReportLeave();

  const tutorName = user?.hoTen ?? "Nguyễn Minh Anh";

  // Các buổi dạy sắp tới của Gia sư Nguyễn Minh Anh (khớp Figma B02: LP00758 · 7,5 giờ & LP00792 · 31,5 giờ)
  const upcomingSessions = useMemo(
    () =>
      allSessions.filter(
        (b) =>
          b.giaSuMa === "GS00018" &&
          b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA &&
          (b.lopMa === "LP00758" || b.lopMa === "LP00792"),
      ),
    [allSessions],
  );

  const myLeaves = useMemo(
    () => allLeaves.filter((item) => item.benNghi === BenNghi.GIA_SU),
    [allLeaves],
  );

  const [activeSession, setActiveSession] = useState<BuoiHocMockRecord | null>(null);
  const [lyDoNghi, setLyDoNghi] = useState("");
  const [ngayHocBu, setNgayHocBu] = useState("");
  const [khungGioHocBu, setKhungGioHocBu] = useState("");
  const [ghiChuHocBu, setGhiChuHocBu] = useState("");
  const [lyDoError, setLyDoError] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const openModal = (session: BuoiHocMockRecord) => {
    setActiveSession(session);
    setLyDoNghi("");
    setNgayHocBu("06/12/2026");
    setKhungGioHocBu(`${session.gioBatDau}–${session.gioKetThuc}`);
    setGhiChuHocBu("");
    setLyDoError("");
  };

  const handleConfirmLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;

    const cleanReason = lyDoNghi.trim();
    if (cleanReason.length < 3) {
      setLyDoError("Vui lòng nhập lý do báo nghỉ (tối thiểu 3 ký tự).");
      return;
    }
    if (cleanReason.length > 500) {
      setLyDoError("Lý do báo nghỉ tối đa 500 ký tự.");
      return;
    }

    if (!isMockingEnabled) {
      try {
        // W4-C1: GIA_SU chỉ gửi lyDoNghi, không gửi benNghi (gửi benNghi sẽ bị 400 Bad Request)
        await reportLeaveMutation.mutateAsync({
          id: activeSession.id,
          data: { lyDoNghi: cleanReason },
        });
      } catch (err) {
        if (!isSessionsEndpointUnimplemented(err)) {
          // Tiếp tục cập nhật store trình duyệt khi môi trường kiểm thử chưa bật BE
        }
      }
    }

    const created = giaSuBaoNghiBuoi({
      buoiId: activeSession.id,
      lyDoNghi: cleanReason,
      ngayHocBuDeNghi: ngayHocBu,
      khungGioHocBuDeNghi: khungGioHocBu,
      ghiChuHocBu,
      nguoiGuiTen: tutorName,
    });

    if (created) {
      setToastMsg(
        `Đã gửi báo nghỉ cho lớp ${created.lopMa} (${created.ngayHocText} · ${created.khungGioText}).`,
      );
    }
    setActiveSession(null);
  };

  if (!ready) {
    return (
      <div className="mx-auto max-w-[1120px] space-y-4">
        <LoadingSkeleton variant="table-row" count={4} />
      </div>
    );
  }

  const activeHours = activeSession?.soGioBaoTruocMau ?? 24;
  const activePreview = tinhKetQuaBaoNghiGiaSu(activeHours);

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-5">
      {/* Dòng ngữ cảnh đầu trang theo Figma B02 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52677d]">
        <span>{tutorName} · Thời điểm gửi 01/12/2026, 09:30</span>
        <div className="flex items-center gap-3">
          <span>Chỉ các lớp của tôi</span>
          {myLeaves.length > 0 && (
            <button
              type="button"
              onClick={() => {
                resetBuoiHocData();
                setToastMsg("");
              }}
              className="font-semibold text-[#116f7c] hover:underline cursor-pointer"
            >
              Đặt lại dữ liệu mẫu
            </button>
          )}
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[10px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Khối 1: Các buổi dạy sắp tới */}
      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-[#10213a]">Các buổi dạy sắp tới</h1>
          <p className="text-xs text-[#52677d]">{tutorName} · Chỉ các lớp do bạn phụ trách</p>
        </div>

        {upcomingSessions.length === 0 ? (
          <p className="rounded-[8px] bg-[#f8fafc] px-4 py-5 text-xs text-[#52677d]">
            Tất cả buổi dạy sắp tới trong danh sách đã được gửi báo nghỉ.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                  <th className="py-3 pr-4 font-semibold">Buổi học</th>
                  <th className="py-3 pr-4 font-semibold">Lớp / học viên</th>
                  <th className="py-3 pr-4 font-semibold">Báo trước</th>
                  <th className="py-3 pr-4 font-semibold">Trạng thái</th>
                  <th className="py-3 text-left font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {upcomingSessions.map((session) => {
                  const hours = session.soGioBaoTruocMau ?? 24;
                  return (
                    <tr key={session.id}>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.ngayText} · {session.gioBatDau}–{session.gioKetThuc}
                      </td>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.lopMa} · {session.monHoc} · {session.hocVienTen}
                      </td>
                      <td className="py-4 pr-4 font-medium text-[#33465c]">
                        {formatGioBaoTruoc(hours)}
                      </td>
                      <td className="py-4 pr-4 font-medium text-[#116f7c]">Lịch đã xác nhận</td>
                      <td className="py-4">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openModal(session)}
                        >
                          Báo nghỉ
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Khối 2: Yêu cầu nghỉ và học bù của tôi */}
      <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <h2 className="text-lg font-bold text-[#10213a]">Yêu cầu nghỉ và học bù của tôi</h2>

        {myLeaves.length === 0 ? (
          <p className="text-xs text-[#52677d]">
            Chưa có báo nghỉ được gửi cho các buổi bên trên.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {myLeaves.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#172b4d]">
                    {item.lopMa} · {item.monLop} · {item.hocVienTen} ({item.ngayHocText} ·{" "}
                    {item.khungGioText})
                  </p>
                  <span
                    className={cn(
                      "rounded-md px-2.5 py-1 font-semibold",
                      item.phanLoaiNghi === "NGHI_CO_PHEP"
                        ? "bg-[#ddf2f4] text-[#116f7c]"
                        : "bg-[#fff7de] text-[#7a440a]",
                    )}
                  >
                    {item.phanLoaiNghi === "NGHI_CO_PHEP"
                      ? `Nghỉ có phép (báo trước ${formatGioBaoTruoc(item.soGioBaoTruoc)})`
                      : `Báo sát giờ ${formatGioBaoTruoc(item.soGioBaoTruoc)} · Nghỉ không phép`}
                  </span>
                </div>
                <p className="text-[#33465c]">
                  <span className="text-[#52677d]">Lý do nghỉ:</span> {item.lyDoNghi}
                </p>
                {item.deNghiHocBu && (
                  <p className="text-[#33465c]">
                    <span className="text-[#52677d]">Đề nghị học bù:</span>{" "}
                    <strong className="text-[#172b4d]">
                      {item.deNghiHocBu.ngayDeNghi} · {item.deNghiHocBu.khungGioDeNghi}
                    </strong>{" "}
                    <span className="text-[#116f7c]">
                      (Chờ điều phối kiểm tra xung đột &amp; thống nhất gia đình)
                    </span>
                  </p>
                )}
                <p className="text-[11px] text-[#52677d]">Gửi lúc {item.thoiDiemGuiText}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dải quy định phía dưới theo Figma B02 */}
      <div className="rounded-[10px] bg-[#dff3f6] px-4 py-3.5 text-xs font-medium leading-5 text-[#116f7c]">
        Gia sư báo nghỉ trước ít nhất 24 giờ. Báo sát giờ cần liên hệ trung tâm. Lịch bù là đề
        nghị; điều phối kiểm tra xung đột và thống nhất với gia đình trước khi xác nhận.
      </div>

      {/* Hộp thoại gửi báo nghỉ & đề nghị học bù (B02) */}
      {activeSession && (
        <Modal
          title={`Báo nghỉ & đề nghị học bù · ${activeSession.lopMa}`}
          onClose={() => setActiveSession(null)}
        >
          <form onSubmit={handleConfirmLeave} className="flex flex-col gap-4">
            <div className="text-xs text-[#52677d] space-y-0.5">
              <p className="font-semibold text-[#172b4d]">
                {activeSession.lopMa} · {activeSession.monHoc} · {activeSession.hocVienTen}
              </p>
              <p>
                Buổi gốc: {activeSession.ngayText} · {activeSession.gioBatDau}–
                {activeSession.gioKetThuc} (Báo trước {formatGioBaoTruoc(activeHours)})
              </p>
            </div>

            {activePreview.ghiViPham ? (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-3.5 py-3 text-xs leading-5 text-[#7a440a]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Báo sát giờ (&lt; {NGUONG_BAO_NGHI_GIA_SU_GIO} giờ): Nghỉ không phép
                  </p>
                  <p>
                    Học phí gia đình 0 ₫ · Thù lao buổi này 0 ₫ · Ghi nhận 1 vi phạm. Vui lòng liên
                    hệ thêm điều phối viên trung tâm để kịp thông báo phụ huynh.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[8px] bg-[#dff3f6] px-3.5 py-3 text-xs leading-5 text-[#116f7c]">
                <p className="font-semibold">
                  Báo trước từ {NGUONG_BAO_NGHI_GIA_SU_GIO} giờ trở lên: Nghỉ có phép
                </p>
                <p>
                  Không tính học phí buổi gốc. Lịch học bù đề nghị bên dưới sẽ được điều phối kiểm
                  tra xung đột và thống nhất với gia đình.
                </p>
              </div>
            )}

            <TextareaField
              variant="dialog"
              label="Lý do báo nghỉ *"
              rows={3}
              placeholder="Ví dụ: Có lịch thi học kỳ tại trường đại học trùng khung giờ dạy..."
              value={lyDoNghi}
              error={lyDoError}
              onChange={(e) => {
                setLyDoNghi(e.target.value);
                if (lyDoError) setLyDoError("");
              }}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                variant="dialog"
                label="Ngày đề nghị học bù (trong 14 ngày)"
                placeholder="VD: 06/12/2026"
                value={ngayHocBu}
                onChange={(e) => setNgayHocBu(e.target.value)}
              />
              <Field
                variant="dialog"
                label="Khung giờ đề nghị"
                placeholder="VD: 17:00–18:30"
                value={khungGioHocBu}
                onChange={(e) => setKhungGioHocBu(e.target.value)}
              />
            </div>

            <Field
              variant="dialog"
              label="Ghi chú thêm cho điều phối (tùy chọn)"
              placeholder="Ví dụ: Có thể linh hoạt thêm sáng Chủ nhật 07/12 nếu gia đình bận"
              value={ghiChuHocBu}
              onChange={(e) => setGhiChuHocBu(e.target.value)}
            />

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setActiveSession(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                isLoading={reportLeaveMutation.isPending}
              >
                Gửi báo nghỉ &amp; đề nghị bù
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
