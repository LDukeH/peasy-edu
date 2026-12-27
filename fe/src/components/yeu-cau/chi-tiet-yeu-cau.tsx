"use client";

import React, { useState } from "react";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ArrowRightLeft, Ban, CheckCircle2, UserCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  TrangThaiCapNhatYeuCau,
  VaiTro,
  type UserDto,
} from "@/api/generated/model";
import {
  getReportsGetDashboardQueryKey,
  getRequestsFindAllQueryKey,
  getRequestsFindOneQueryKey,
  useRequestsUpdate,
  useRequestsUpdateStatus,
} from "@/api/generated/peasyApi";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge, RequestStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { useClassForRequest } from "@/lib/lop/api";
import { cn } from "@/lib/utils";
import { useRequestDetailByMa, type YeuCauApiRecord } from "@/lib/yeu-cau/api";
import {
  BUOC_TIEP_THEO_THEO_TRANG_THAI,
  choPhepTacDongYeuCau,
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
  layChiTietYeuCau,
  tenDieuPhoiVien,
} from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  DIEU_PHOI_VIEN_LIST,
  banGiaoPhuTrach,
  fmtIsoDate,
  ghiNhanDaTuVan,
  huyYeuCau,
  khopNguoiPhuTrach,
  nhanPhuTrach,
  tenNganTuHoTen,
  useStoreReady,
  xacNhanNhuCau,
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

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
      <h2 className="text-base font-semibold leading-6 text-[#172b4d]">{title}</h2>
      {children}
    </section>
  );
}

function KhongTimThay({ ma }: { ma: string }) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">
        Không tìm thấy yêu cầu {ma}
      </h1>
      <p className="text-sm text-[#52677d]">
        Mã yêu cầu không tồn tại trong hệ thống.
      </p>
      <Link
        href="/dieu-phoi/yeu-cau"
        className={cn(buttonClasses("default"), "self-center")}
      >
        Về danh sách yêu cầu
      </Link>
    </div>
  );
}

function LoiTaiDuLieu({
  ma,
  message,
  onRetry,
}: {
  ma: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#f5c2c0] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">
        Không thể tải chi tiết yêu cầu {ma}
      </h1>
      <p className="text-sm text-[#52677d]">{message}</p>
      <div className="flex items-center justify-center gap-3">
        <Button onClick={onRetry}>Thử lại</Button>
        <Link
          href="/dieu-phoi/yeu-cau"
          className={cn(buttonClasses("outline"))}
        >
          Về danh sách yêu cầu
        </Link>
      </div>
    </div>
  );
}

export function ChiTietYeuCau({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const {
    record: row,
    staffList,
    isLoading,
    isError,
    error,
    isNotFound,
    refetch,
  } = useRequestDetailByMa(ma, { isStaff: true });
  if (isMockingEnabled ? !ready : isLoading) {
    return <LoadingSkeleton variant="detail" />;
  }
  if (!isMockingEnabled && isError && !isNotFound) {
    return (
      <LoiTaiDuLieu
        ma={ma}
        message={
          extractApiError(
            error,
            "Hệ thống đang gặp sự cố kết nối. Vui lòng thử tải lại.",
          ).message
        }
        onRetry={refetch}
      />
    );
  }
  if (!row) return <KhongTimThay ma={ma} />;
  return <NoiDung key={`${row.ma}-${row.trangThai}-${row.phuTrach}`} row={row} staffList={staffList} />;
}

type ActiveDialog = null | "ban-giao" | "huy";

function NoiDung({
  row,
  staffList,
}: {
  row: YeuCauApiRecord;
  staffList: UserDto[];
}) {
  const queryClient = useQueryClient();
  const updateRequest = useRequestsUpdate();
  const updateStatus = useRequestsUpdateStatus();
  const { user } = useAuthSession();
  const d = layChiTietYeuCau(row);
  const { lop: lopDaTao } = useClassForRequest(row.ma, row.apiId);

  // OQ-01: QUAN_LY giữ chỉ đọc ở MVP
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const currentStaffFull = user?.hoTen ?? DIEU_PHOI_HIEN_TAI.ten;
  const currentStaffShort = tenNganTuHoTen(user?.hoTen);

  const inMutableWindow = choPhepTacDongYeuCau(row.trangThai);
  const isUnassigned = !isMockingEnabled
    ? row.nhanVienPhuTrachId == null && !row.phuTrach
    : !row.phuTrach;
  const isCurrentOwner =
    !isMockingEnabled && row.nhanVienPhuTrachId != null && user?.id != null
      ? row.nhanVienPhuTrachId === user.id
      : khopNguoiPhuTrach(user?.hoTen, row.phuTrach);

  const candidateStaffApi = staffList.filter((u) => u.id !== row.nhanVienPhuTrachId);

  // OQ-01: Chưa có người phụ trách -> bất kỳ DIEU_PHOI nào cũng được nhận; đã có -> chỉ đúng người đang phụ trách được bàn giao
  const canClaim = !isManagerReadOnly && inMutableWindow && isUnassigned;
  const canHandOff =
    !isManagerReadOnly &&
    inMutableWindow &&
    !isUnassigned &&
    isCurrentOwner;
  const canCancel = !isManagerReadOnly && inMutableWindow;

  // ISS-046: Chỉ hiện "Đã xác nhận nhu cầu" khi thực sự đã qua bước xác nhận (DANG_TIM_GS trở đi, không hiện ở MOI / DA_TU_VAN / HUY)
  const needsConfirmed =
    row.trangThai === "DANG_TIM_GS" ||
    row.trangThai === "DA_DE_XUAT" ||
    row.trangThai === "DANG_HOC_THU" ||
    row.trangThai === "THANH_CONG";

  const candidateCoordinators = DIEU_PHOI_VIEN_LIST.filter(
    (c) => c.short !== row.phuTrach,
  );
  const defaultTargetCoord = !isMockingEnabled
    ? candidateStaffApi.length > 0
      ? String(candidateStaffApi[0].id)
      : ""
    : (candidateCoordinators[0]?.short ?? DIEU_PHOI_VIEN_LIST[0].short);

  const [actionErr, setActionErr] = useState("");
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const [targetCoord, setTargetCoord] = useState<string>(defaultTargetCoord);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");

  const invalidateRequest = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getReportsGetDashboardQueryKey() }),
      row.apiId
        ? queryClient.invalidateQueries({ queryKey: getRequestsFindOneQueryKey(row.apiId) })
        : Promise.resolve(),
    ]);
  };

  const handleStatusChange = async (
    trangThai: TrangThaiCapNhatYeuCau,
    lyDoHuy?: string,
  ): Promise<boolean> => {
    setActionErr("");
    if (!isMockingEnabled && row.apiId) {
      try {
        await updateStatus.mutateAsync({
          id: row.apiId,
          data:
            trangThai === TrangThaiCapNhatYeuCau.HUY
              ? { trangThai, lyDoHuy }
              : { trangThai },
        });
        await invalidateRequest();
        return true;
      } catch (error) {
        const apiErr = extractApiError(error, "Không cập nhật được trạng thái yêu cầu.");
        if (isAxiosError(error) && error.response?.status === 409) {
          void invalidateRequest();
        }
        if (trangThai === TrangThaiCapNhatYeuCau.HUY) {
          setLyDoErr(apiErr.message);
        } else {
          setActionErr(apiErr.message);
        }
        return false;
      }
    }
    if (trangThai === TrangThaiCapNhatYeuCau.DA_TU_VAN) {
      ghiNhanDaTuVan(row.ma, currentStaffFull);
    } else if (trangThai === TrangThaiCapNhatYeuCau.DANG_TIM_GS) {
      xacNhanNhuCau(row.ma, currentStaffFull);
    } else if (trangThai === TrangThaiCapNhatYeuCau.HUY) {
      huyYeuCau(row.ma, lyDoHuy ?? "", currentStaffFull);
    }
    return true;
  };

  const handleClaim = async () => {
    setActionErr("");
    if (!isMockingEnabled && row.apiId && user?.id) {
      try {
        await updateRequest.mutateAsync({
          id: row.apiId,
          data: { nhanVienPhuTrachId: user.id },
        });
        await invalidateRequest();
      } catch (error) {
        setActionErr(extractApiError(error, "Không thể nhận phụ trách yêu cầu.").message);
      }
      return;
    }
    nhanPhuTrach(row.ma, currentStaffShort, currentStaffFull);
  };

  const closeDialog = () => {
    setDialog(null);
    setLyDo("");
    setLyDoErr("");
  };

  const online =
    row.form?.hinhThuc === "ONLINE" || row.hinhThucHoc === "ONLINE";
  const scheduleDisplay =
    row.form?.khungGioSlots?.length || row.form?.khungGio?.length
      ? formatKhungGioFromSlotsOrStrings(row.form.khungGioSlots, row.form.khungGio)
      : d.lichMongMuon;

  const soBuoi = row.form?.soBuoiMoiTuan ?? d.soBuoiMoiTuan;
  const thoiLuong = row.form?.thoiLuongPhut ?? d.thoiLuongPhut;
  const ngayBatDau = row.form?.batDau ? fmtIsoDate(row.form.batDau) : d.ngayBatDau;

  const handleConfirmHandOff = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const clean = lyDo.trim();
    if (!clean) {
      setLyDoErr("Bắt buộc nhập lý do bàn giao người phụ trách");
      return;
    }
    if (!isMockingEnabled && row.apiId) {
      const targetId = Number(targetCoord.trim());
      if (!Number.isInteger(targetId) || targetId < 1) {
        setLyDoErr("Nhập ID điều phối viên nhận bàn giao hợp lệ (số nguyên dương)");
        return;
      }
      if (row.nhanVienPhuTrachId != null && targetId === row.nhanVienPhuTrachId) {
        setLyDoErr("Chọn điều phối viên khác với người đang phụ trách");
        return;
      }
      try {
        await updateRequest.mutateAsync({
          id: row.apiId,
          data: { nhanVienPhuTrachId: targetId, lyDo: clean },
        });
        await invalidateRequest();
        closeDialog();
      } catch (error) {
        setLyDoErr(extractApiError(error, "Không bàn giao được người phụ trách.").message);
      }
      return;
    }
    banGiaoPhuTrach(row.ma, targetCoord, clean, currentStaffFull);
    closeDialog();
  };

  const handleConfirmCancel = async () => {
    const clean = lyDo.trim();
    if (!clean) {
      setLyDoErr("Bắt buộc nhập lý do hủy yêu cầu");
      return;
    }
    const ok = await handleStatusChange(TrangThaiCapNhatYeuCau.HUY, clean);
    if (ok) closeDialog();
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title={`Yêu cầu ${row.ma}`}
        badge={<RequestStatusBadge status={row.trangThai} />}
        description={`${row.hocVien} — ${row.mon} lớp ${row.lop} — Tiếp nhận ngày ${row.ngayTiepNhan}`}
        actions={
          !isManagerReadOnly ? (
            <>
              {row.trangThai === "MOI" && (
                <Button
                  isLoading={updateStatus.isPending}
                  onClick={() => void handleStatusChange(TrangThaiCapNhatYeuCau.DA_TU_VAN)}
                >
                  Ghi nhận đã tư vấn
                </Button>
              )}
              {row.trangThai === "DA_TU_VAN" && (
                <Button
                  isLoading={updateStatus.isPending}
                  onClick={() => void handleStatusChange(TrangThaiCapNhatYeuCau.DANG_TIM_GS)}
                >
                  Xác nhận nhu cầu
                </Button>
              )}
              {row.trangThai === "DANG_TIM_GS" && (
                <Link
                  href={`/dieu-phoi/yeu-cau/${row.ma}/ghep-gia-su`}
                  className={buttonClasses("default")}
                >
                  Ghép gia sư
                </Link>
              )}
              {row.trangThai === "DA_DE_XUAT" && (
                <Link
                  href={`/dieu-phoi/yeu-cau/${row.ma}/ghep-gia-su`}
                  className={buttonClasses("secondary")}
                >
                  Xem đề xuất đã gửi
                </Link>
              )}
              {row.trangThai === "DANG_HOC_THU" && (
                <Link
                  href={`/dieu-phoi/yeu-cau/${row.ma}/hoc-thu`}
                  className={buttonClasses("default")}
                >
                  Xem học thử · Tạo lớp
                </Link>
              )}
              {row.trangThai === "THANH_CONG" && lopDaTao && (
                <Link
                  href={`/dieu-phoi/lop/${lopDaTao.ma}`}
                  className={buttonClasses("default")}
                >
                  Xem lớp {lopDaTao.ma}
                </Link>
              )}
            </>
          ) : undefined
        }
      />

      <QuyTrinhStepper status={row.trangThai} lyDoHuy={row.lyDoHuy} />

      {actionErr && (
        <p
          role="alert"
          className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-4 py-3 text-xs font-medium text-[#9f2424]"
        >
          {actionErr}
        </p>
      )}

      {/* Cột trái gồm ĐÚNG 2 thẻ thông tin gộp gọn (OQ-03: Bỏ hoàn toàn Ghi chú nội bộ) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          <Card title="Thông tin học viên & nhu cầu học">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Fact
                label="Học viên"
                value={
                  row.hocVienMa
                    ? `${row.hocVien} (${row.hocVienMa})`
                    : row.hocVien
                }
              />
              <Fact label="Môn & khối lớp" value={`${row.mon} — Lớp ${row.lop}`} />
              <Fact label="Trường đang học" value={row.truong || "Chưa cập nhật"} />
              <Fact
                label="Học lực hiện tại"
                value={row.form?.mucHienTai || d.mucHienTai}
              />
            </dl>

            <div className="flex flex-col gap-1 border-t border-[#e3e8f0] pt-4">
              <span className="text-xs text-[#52677d]">Mục tiêu học tập</span>
              <p className="text-sm leading-6 text-[#172b4d]">
                {row.form?.mucTieu || d.mucTieu}
              </p>
            </div>

            <div className="flex flex-col gap-1 border-t border-[#e3e8f0] pt-4">
              <span className="text-xs text-[#52677d]">Yêu cầu về gia sư</span>
              <p className="text-sm leading-6 text-[#33465c]">
                {row.form?.tieuChiGiaSu || d.tieuChiGiaSu}
              </p>
            </div>
          </Card>

          <Card title="Lịch học, hình thức & ngân sách">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Fact
                label="Hình thức học"
                value={online ? "Học trực tuyến (1 kèm 1)" : "Học tại nhà (1 kèm 1)"}
              />
              <Fact
                label="Khu vực / Địa chỉ"
                value={
                  online
                    ? "Không giới hạn khu vực"
                    : row.form?.diaChi || row.diaChi || row.khuVuc
                }
              />
              <Fact
                label="Tần suất & thời lượng"
                value={`${soBuoi} buổi/tuần, ${thoiLuong} phút/buổi`}
              />
              <Fact label="Ngày bắt đầu dự kiến" value={ngayBatDau} />
              <Fact label="Lịch học mong muốn" value={scheduleDisplay} />
              <Fact
                label="Ngân sách dự kiến / buổi"
                value={formatBudgetPerSession(row.nganSachMoiBuoi)}
              />
              <Fact label="Kênh tiếp nhận" value={d.kenhTiepNhan} />
            </dl>
            {!online && (
              <p className="border-t border-[#e3e8f0] pt-3 text-xs text-[#52677d]">
                Lưu ý bảo mật: Địa chỉ chi tiết chỉ chia sẻ cho gia sư sau khi phụ huynh đã chọn và gia sư xác nhận nhận lớp.
              </p>
            )}
          </Card>
        </div>

        {/* Cột phải: Phụ huynh, Phụ trách, Lịch sử & Vùng thao tác hủy */}
        <aside className="flex flex-col gap-5">
          <Card title="Thông tin phụ huynh">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <Link
                  href={`/dieu-phoi/ho-so/${row.phuHuynhMa}`}
                  className="text-sm font-semibold text-[#116f7c] hover:underline"
                >
                  {row.phuHuynh}
                </Link>
                <span className="text-xs tabular-nums text-[#52677d]">
                  Mã hồ sơ: {row.phuHuynhMa}
                </span>
              </div>
              {needsConfirmed && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã xác nhận nhu cầu
                </Badge>
              )}
            </div>

            <dl className="flex flex-col gap-2.5 border-t border-[#e3e8f0] pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#52677d]">Số điện thoại</dt>
                <dd>
                  <a
                    href={`tel:${row.soDienThoai.replace(/\s+/g, "")}`}
                    className="font-semibold tabular-nums text-[#172b4d] hover:text-[#116f7c]"
                  >
                    {row.soDienThoai}
                  </a>
                </dd>
              </div>
              {row.email && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#52677d]">Email</dt>
                  <dd>
                    <a
                      href={`mailto:${row.email}`}
                      className="font-medium text-[#172b4d] hover:text-[#116f7c]"
                    >
                      {row.email}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <Card title="Phụ trách & tiến độ">
            <dl className="flex flex-col gap-3">
              <Fact
                label="Điều phối viên phụ trách"
                value={
                  row.phuTrach ? (
                    tenDieuPhoiVien(row.phuTrach)
                  ) : (
                    <Badge variant="warning">Chưa có người phụ trách</Badge>
                  )
                }
              />
              <Fact label="Bước cần làm tiếp" value={BUOC_TIEP_THEO_THEO_TRANG_THAI[row.trangThai]} />
            </dl>

            {canClaim && (
              <Button
                variant="secondary"
                isLoading={updateRequest.isPending}
                onClick={() => void handleClaim()}
                className="w-full border-[#116f7c] text-[#116f7c] hover:bg-[#eef8f9]"
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Nhận phụ trách yêu cầu này
              </Button>
            )}

            {canHandOff && (
              <Button
                variant="secondary"
                onClick={() => {
                  setTargetCoord(defaultTargetCoord);
                  setLyDo("");
                  setLyDoErr("");
                  setDialog("ban-giao");
                }}
                className="w-full"
              >
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                Bàn giao phụ trách
              </Button>
            )}

            {!isManagerReadOnly &&
              inMutableWindow &&
              !isUnassigned &&
              !isCurrentOwner && (
                <p className="rounded-[8px] bg-[#f5f8fa] px-3 py-2 text-xs text-[#52677d]">
                  Chỉ điều phối viên đang phụ trách ({tenDieuPhoiVien(row.phuTrach)}) mới được bàn giao yêu cầu này.
                </p>
              )}
          </Card>

          <Card title="Lịch sử xử lý">
            <ol className="relative ml-2 flex flex-col gap-3.5 border-l border-[#dce4eb] pl-4">
              {d.lichSu.map((h, idx) => (
                <li key={idx} className="relative flex flex-col gap-0.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-white",
                      idx === 0 ? "bg-[#116f7c]" : "bg-[#8594a8]",
                    )}
                  />
                  <p className="text-xs font-semibold text-[#172b4d]">{h.title}</p>
                  <p className="text-xs leading-[18px] text-[#52677d]">{h.note}</p>
                </li>
              ))}
            </ol>
          </Card>

          {/* ISS-007: Nút hủy yêu cầu rõ ràng với phân cấp destructive-outline + chỉ hiện ở 3 trạng thái đầu */}
          {canCancel && (
            <section className="flex flex-col gap-3 rounded-[12px] border border-[#c93b3b]/25 bg-white p-5">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-semibold text-[#172b4d]">
                  Đóng yêu cầu
                </h2>
                <p className="text-xs text-[#52677d]">
                  Chỉ hủy khi phụ huynh rút yêu cầu hoặc thông tin không hợp lệ. Yêu cầu đã hủy không thể mở lại.
                </p>
              </div>
              <Button
                variant="destructive-outline"
                onClick={() => {
                  setLyDo("");
                  setLyDoErr("");
                  setDialog("huy");
                }}
                className="w-full"
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                Hủy yêu cầu
              </Button>
            </section>
          )}
        </aside>
      </div>

      {/* Hộp thoại Bàn giao người phụ trách (OQ-01: bắt buộc nhập lyDo) */}
      {dialog === "ban-giao" && (
        <Modal title={`Bàn giao phụ trách ${row.ma}`} onClose={closeDialog}>
          <form className="flex flex-col gap-4" onSubmit={handleConfirmHandOff} noValidate>
            <p className="text-sm leading-6 text-[#52677d]">
              Chuyển quyền phụ trách yêu cầu từ{" "}
              <strong className="text-[#172b4d]">
                {tenDieuPhoiVien(row.phuTrach)}
              </strong>{" "}
              sang điều phối viên khác và lưu nhật ký bàn giao.
            </p>

            {!isMockingEnabled && candidateStaffApi.length === 0 ? (
              <Field
                label="ID điều phối viên nhận bàn giao *"
                inputMode="numeric"
                placeholder="Ví dụ: 2"
                hint="Tài khoản Điều phối không có quyền đọc danh sách /users — nhập trực tiếp ID điều phối viên nhận bàn giao."
                value={targetCoord}
                onChange={(e) => {
                  setTargetCoord(e.target.value.replace(/[^\d]/g, ""));
                  if (lyDoErr) setLyDoErr("");
                }}
              />
            ) : (
              <SelectField
                variant="dialog"
                label="Điều phối viên nhận bàn giao *"
                value={targetCoord}
                onChange={(e) => setTargetCoord(e.target.value)}
              >
                {!isMockingEnabled && candidateStaffApi.length > 0
                  ? candidateStaffApi.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.hoTen}
                      </option>
                    ))
                  : candidateCoordinators.map((c) => (
                      <option key={c.short} value={c.short}>
                        {c.fullName}
                      </option>
                    ))}
              </SelectField>
            )}

            <div className="flex flex-col gap-1">
              <TextareaField
                variant="dialog"
                label="Lý do bàn giao *"
                rows={3}
                maxLength={500}
                placeholder="Ví dụ: Bàn giao ca trực chiều để liên hệ phụ huynh đúng khung giờ hẹn"
                value={lyDo}
                onChange={(e) => {
                  setLyDo(e.target.value);
                  if (lyDoErr) setLyDoErr("");
                }}
                error={lyDoErr}
              />
              <p className="self-end text-xs tabular-nums text-[#52677d]">
                {lyDo.length}/500 ký tự
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <Button variant="secondary" onClick={closeDialog}>
                Hủy
              </Button>
              <Button type="submit" isLoading={updateRequest.isPending}>
                Xác nhận bàn giao
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Hộp thoại Xác nhận hủy yêu cầu */}
      {dialog === "huy" && (
        <ConfirmDialog
          title={`Xác nhận hủy yêu cầu ${row.ma}`}
          description="Yêu cầu sẽ chuyển sang trạng thái Đã hủy và không thể mở lại. Vui lòng ghi rõ lý do để lưu vào lịch sử xử lý."
          confirmLabel="Xác nhận hủy yêu cầu"
          cancelLabel="Giữ yêu cầu"
          tone="destructive"
          reasonField={{
            label: "Lý do hủy yêu cầu *",
            placeholder: "Ví dụ: Phụ huynh thông báo đã sắp xếp được lịch học khác",
            value: lyDo,
            onChange: (val) => {
              setLyDo(val);
              if (lyDoErr) setLyDoErr("");
            },
            error: lyDoErr,
            maxLength: 500,
          }}
          onConfirm={() => void handleConfirmCancel()}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
