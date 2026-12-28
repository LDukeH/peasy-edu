"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ban, CheckCircle2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { CapHoc, TrangThaiCapNhatYeuCau } from "@/api/generated/model";
import {
  getRequestsFindAllQueryKey,
  getRequestsFindOneQueryKey,
  useRequestsUpdateStatus,
} from "@/api/generated/peasyApi";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { RequestStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { useClassForRequest } from "@/lib/lop/api";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import {
  choPhepTacDongYeuCau,
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
  layChiTietYeuCau,
  tenDieuPhoiVien,
  type TrangThaiYeuCau,
} from "@/lib/yeu-cau/data";
import { useRequestDetailByMa, type YeuCauApiRecord } from "@/lib/yeu-cau/api";
import {
  TAI_KHOAN_GIA_DINH,
  fmtIsoDate,
  huyYeuCau,
  useStoreReady,
  type YeuCauForm,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-[#52677d]">{label}</dt>
      <dd className="text-sm font-semibold leading-5 text-[#172b4d]">{value}</dd>
    </div>
  );
}

function SectionCard({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6",
        className,
      )}
    >
      <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
        {title}
      </h2>
      {children}
    </section>
  );
}

const PARENT_NEXT_STEP_BY_STATUS: Record<TrangThaiYeuCau, string[]> = {
  MOI: [
    "Điều phối viên sẽ liên hệ xác nhận nhu cầu học tập trong vòng 24 giờ làm việc",
    "Trung tâm tuyển chọn và gửi tối đa 3 hồ sơ gia sư phù hợp",
    "Gia đình so sánh hồ sơ, chọn 1 gia sư và xếp lịch học thử",
  ],
  DA_TU_VAN: [
    "Điều phối viên đang hoàn tất xác nhận nhu cầu để bắt đầu lọc gia sư",
    "Gia đình sẽ nhận thông báo ngay khi có danh sách đề xuất gia sư",
  ],
  DANG_TIM_GS: [
    "Điều phối viên đang sàng lọc gia sư phù hợp với môn học và khung giờ đã chọn",
    "Tối đa 3 hồ sơ gia sư đã xác minh sẽ được gửi để gia đình lựa chọn",
  ],
  DA_DE_XUAT: [
    "Trung tâm đã gửi danh sách gia sư đề xuất cho yêu cầu này",
    "Gia đình xem hồ sơ, chọn 1 gia sư phù hợp để chuyển sang bước học thử",
  ],
  DANG_HOC_THU: [
    "Buổi học thử đang được triển khai theo lịch hẹn",
    "Sau buổi học thử, gia đình xác nhận kết quả để mở lớp chính thức hoặc đổi gia sư",
  ],
  THANH_CONG: [
    "Yêu cầu đã hoàn tất ghép gia sư và chuyển sang lớp học chính thức",
  ],
  HUY: ["Yêu cầu đã được hủy. Gia đình có thể tạo yêu cầu mới bất kỳ lúc nào"],
};

function snapshotForm(r: YeuCauRecord): YeuCauForm {
  if (r.form) return r.form;
  const d = layChiTietYeuCau(r);
  return {
    capHoc: r.lop <= 5 ? CapHoc.TIEU_HOC : r.lop <= 9 ? CapHoc.THCS : CapHoc.THPT,
    truong: r.truong,
    lop: `Lớp ${r.lop}`,
    mon: r.mon,
    mucTieu: d.mucTieu,
    mucHienTai: d.mucHienTai,
    tieuChiGiaSu: d.tieuChiGiaSu,
    khuVuc: r.khuVuc,
    hinhThuc: r.hinhThucHoc ?? "TAI_NHA",
    soBuoiMoiTuan: d.soBuoiMoiTuan,
    thoiLuongPhut: d.thoiLuongPhut,
    khungGioSlots: [],
    khungGio: [],
    batDau: r.ngayMuonBatDauIso ?? "",
    nganSachMoiBuoi: r.nganSachMoiBuoi,
    diaChi: r.diaChi,
  };
}

export function DaGuiYeuCau({ record }: { record: YeuCauApiRecord }) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const updateStatus = useRequestsUpdateStatus();
  const { user } = useAuthSession();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [lyDoHuy, setLyDoHuy] = useState("");
  const [lyDoError, setLyDoError] = useState("");

  const justSubmitted = searchParams.get("submitted") === "1" && !bannerDismissed;
  const y = snapshotForm(record);
  const d = layChiTietYeuCau(record);
  const taiNha = y.hinhThuc === "TAI_NHA";
  const canCancel = choPhepTacDongYeuCau(record.trangThai);
  const { hocThu } = useClassForRequest(record.ma, record.apiId);
  const guiLuc = record.guiLucText ?? record.ngayTiepNhan;
  const scheduleDisplay =
    y.khungGioSlots.length > 0 || y.khungGio.length > 0
      ? formatKhungGioFromSlotsOrStrings(y.khungGioSlots, y.khungGio)
      : d.lichMongMuon;

  const handleConfirmCancel = async () => {
    const clean = lyDoHuy.trim();
    if (!clean) {
      setLyDoError("Vui lòng nhập lý do hủy yêu cầu");
      return;
    }
    if (!isMockingEnabled && record.apiId) {
      try {
        await updateStatus.mutateAsync({
          id: record.apiId,
          data: { trangThai: TrangThaiCapNhatYeuCau.HUY, lyDoHuy: clean },
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getRequestsFindOneQueryKey(record.apiId) }),
        ]);
        setCancelOpen(false);
        setLyDoHuy("");
        setLyDoError("");
      } catch (error) {
        setLyDoError(extractApiError(error, "Không hủy được yêu cầu. Vui lòng thử lại.").message);
      }
      return;
    }
    huyYeuCau(record.ma, clean, user?.hoTen ?? record.phuHuynh);
    setCancelOpen(false);
    setLyDoHuy("");
    setLyDoError("");
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {/* Dải xác nhận gửi thành công — CHỈ hiển thị 1 lần ngay sau khi gửi (?submitted=1) */}
      {justSubmitted && record.trangThai !== "HUY" && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[8px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-sm text-[#166534]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="font-semibold">
                Đã tiếp nhận yêu cầu {record.ma}.
              </strong>{" "}
              Điều phối viên sẽ liên hệ xác nhận nhu cầu trong vòng 24 giờ làm việc.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Đóng thông báo xác nhận"
            className="rounded p-1 text-[#166534]/80 hover:bg-[#166534]/10 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <PageHeader
        title={`Yêu cầu ${record.ma}`}
        badge={<RequestStatusBadge status={record.trangThai} />}
        description={`${y.mon} — ${y.lop} — Học viên: ${record.hocVien}`}
        actions={
          <>
            {hocThu && (
              <Link
                href={`/gia-dinh/yeu-cau/${record.ma}/hoc-thu`}
                className={buttonClasses("default")}
              >
                {!isMockingEnabled || hocThu.giaDinhXacNhanLuc
                  ? "Xem lịch học thử"
                  : "Xác nhận lịch học thử"}
              </Link>
            )}
            {(record.trangThai === "DA_DE_XUAT" || record.trangThai === "DANG_HOC_THU") && (
              <Link
                href={`/gia-dinh/yeu-cau/${record.ma}/chon-gia-su`}
                className={buttonClasses(hocThu ? "secondary" : "default")}
              >
                {record.trangThai === "DA_DE_XUAT" ? "So sánh & chọn gia sư" : "Xem gia sư đã chọn"}
              </Link>
            )}
            {canCancel && (
              <Button
                variant="destructive-outline"
                onClick={() => {
                  setLyDoError("");
                  setCancelOpen(true);
                }}
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                Hủy yêu cầu
              </Button>
            )}
            <Link
              href="/gia-dinh/yeu-cau/tao"
              className={buttonClasses("secondary")}
            >
              Tạo yêu cầu mới
            </Link>
          </>
        }
      />

      <QuyTrinhStepper status={record.trangThai} lyDoHuy={record.lyDoHuy} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          <SectionCard title="Thông tin yêu cầu">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Fact
                label="Học viên"
                value={
                  record.hocVienMa
                    ? `${record.hocVien} (${record.hocVienMa})`
                    : record.hocVien
                }
              />
              <Fact label="Môn & khối lớp" value={`${y.mon} — ${y.lop}`} />
              <Fact label="Trường đang học" value={y.truong || "Chưa cập nhật"} />
              <Fact
                label="Học lực hiện tại"
                value={y.mucHienTai || "Chưa cập nhật"}
              />
            </dl>

            <div className="flex flex-col gap-1 border-t border-[#e3e8f0] pt-4">
              <span className="text-xs text-[#52677d]">Mục tiêu học tập</span>
              <p className="text-sm leading-6 text-[#172b4d]">
                {y.mucTieu || "Chưa cập nhật"}
              </p>
            </div>

            {y.tieuChiGiaSu && y.tieuChiGiaSu !== "Chưa có yêu cầu riêng" && (
              <div className="flex flex-col gap-1 border-t border-[#e3e8f0] pt-4">
                <span className="text-xs text-[#52677d]">Yêu cầu về gia sư</span>
                <p className="text-sm leading-6 text-[#172b4d]">
                  {y.tieuChiGiaSu}
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Lịch học, hình thức & ngân sách">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Fact
                label="Hình thức học"
                value={taiNha ? "Học tại nhà (1 kèm 1)" : "Học trực tuyến (1 kèm 1)"}
              />
              <Fact
                label="Khu vực học"
                value={taiNha ? y.khuVuc || record.khuVuc : "Không giới hạn khu vực"}
              />
              <Fact
                label="Tần suất & thời lượng"
                value={`${y.soBuoiMoiTuan} buổi/tuần, ${y.thoiLuongPhut} phút/buổi`}
              />
              <Fact
                label="Ngày bắt đầu dự kiến"
                value={y.batDau ? fmtIsoDate(y.batDau) : d.ngayBatDau}
              />
              <Fact label="Lịch học mong muốn" value={scheduleDisplay} />
              <Fact
                label="Ngân sách dự kiến / buổi"
                value={formatBudgetPerSession(y.nganSachMoiBuoi)}
              />
            </dl>
            {taiNha && (
              <p className="border-t border-[#e3e8f0] pt-3 text-xs text-[#52677d]">
                Địa chỉ chi tiết của gia đình được bảo mật và chỉ chia sẻ với gia sư sau khi gia đình đồng ý chọn.
              </p>
            )}
          </SectionCard>
        </div>

        <aside className="flex flex-col gap-5">
          <SectionCard title="Thông tin tiếp nhận">
            <dl className="flex flex-col gap-3.5">
              <Fact
                label="Người gửi"
                value={`${record.phuHuynh} (${record.phuHuynhMa})`}
              />
              <Fact label="Số điện thoại" value={record.soDienThoai} />
              {record.email && <Fact label="Email" value={record.email} />}
              <Fact label="Thời điểm gửi" value={guiLuc} />
              <Fact
                label="Điều phối viên phụ trách"
                value={tenDieuPhoiVien(record.phuTrach)}
              />
            </dl>
          </SectionCard>

          <SectionCard title="Bước tiếp theo">
            <ol className="flex flex-col gap-2.5 text-xs leading-5 text-[#33465c]">
              {PARENT_NEXT_STEP_BY_STATUS[record.trangThai].map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#eaf7fa] text-[11px] font-semibold text-[#155e75]">
                    {idx + 1}
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </aside>
      </div>

      {cancelOpen && (
        <ConfirmDialog
          title={`Hủy yêu cầu ${record.ma}`}
          description="Sau khi hủy, yêu cầu sẽ đóng lại và không thể mở lại. Gia đình vẫn có thể tạo yêu cầu mới khi có nhu cầu."
          confirmLabel="Xác nhận hủy yêu cầu"
          cancelLabel="Giữ yêu cầu"
          tone="destructive"
          reasonField={{
            label: "Lý do hủy yêu cầu *",
            placeholder: "Ví dụ: Gia đình thay đổi kế hoạch học tập học kỳ này",
            value: lyDoHuy,
            onChange: (val) => {
              setLyDoHuy(val);
              if (lyDoError) setLyDoError("");
            },
            error: lyDoError,
            maxLength: 500,
          }}
          onConfirm={() => void handleConfirmCancel()}
          onClose={() => setCancelOpen(false)}
        />
      )}
    </div>
  );
}

function KhongTimThay({ ma }: { ma: string }) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">
        Không tìm thấy yêu cầu {ma}
      </h1>
      <p className="text-sm text-[#52677d]">
        Yêu cầu không tồn tại hoặc không thuộc tài khoản gia đình của bạn.
      </p>
      <Link
        href="/gia-dinh/yeu-cau"
        className={cn(buttonClasses("default"), "self-center")}
      >
        Về danh sách yêu cầu
      </Link>
    </div>
  );
}

export function DaGuiYeuCauTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const { user } = useAuthSession();
  const { record, isLoading } = useRequestDetailByMa(ma, { isStaff: false });
  const parentCode = user?.maDoiTuong ?? TAI_KHOAN_GIA_DINH.ma;

  if (isMockingEnabled ? !ready : isLoading) {
    return <LoadingSkeleton variant="detail" />;
  }
  if (!record || (isMockingEnabled && record.phuHuynhMa !== parentCode)) {
    return <KhongTimThay ma={ma} />;
  }
  return <DaGuiYeuCau record={record} />;
}
