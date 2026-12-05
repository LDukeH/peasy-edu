"use client";

import React from "react";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useHocThu } from "@/lib/lop/store";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import {
  TRANG_THAI_YEU_CAU_LABEL,
  buocHienTai,
  formatBudgetRange,
  gopKhungGio,
} from "@/lib/yeu-cau/data";
import { fmtIsoDate, TAI_KHOAN_GIA_DINH, useStoreReady, useYeuCau, type YeuCauForm, type YeuCauRecord } from "@/lib/yeu-cau/store";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-[#52677d]">{label}</dt>
      <dd className="text-sm font-semibold leading-5 text-[#172b4d]">{value}</dd>
    </div>
  );
}

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6", className)}>
      <h2 className="text-base font-semibold leading-6 text-[#172b4d]">{title}</h2>
      {children}
    </section>
  );
}

/** Suy ra snapshot form từ dòng bảng khi bản ghi không có `form` (chỉ xảy ra với dữ liệu mẫu cũ). */
function formCuaRecord(r: YeuCauRecord): YeuCauForm {
  return (
    r.form ?? {
      truong: r.truong,
      lop: `Lớp ${r.lop}`,
      mon: r.mon,
      mucTieu: r.detail?.mucTieuNgan ?? "",
      mucHienTai: r.detail?.mucHienTai ?? "",
      khuVuc: r.diaChi,
      hinhThuc: "TAI_NHA",
      hinhThucLop: "1_KEM_1",
      khungGio: [],
      batDau: "",
      soBuoi: r.detail?.buoiHoc ?? "",
      nganSachMin: r.nganSachMin,
      nganSachMax: r.nganSachMax,
      diaChi: "",
    }
  );
}

const NEXT_STEPS = [
  "1. Điều phối liên hệ xác nhận nhu cầu.",
  "2. Trung tâm đề xuất tối đa 3 gia sư phù hợp.",
  "3. Gia đình chọn gia sư và thống nhất lịch học thử.",
];

/** A01 · Gia đình · Đã gửi yêu cầu — xem lại yêu cầu đã gửi (mở được bất kỳ lúc nào qua /gia-dinh/yeu-cau/[ma]). */
export function DaGuiYeuCau({ record }: { record: YeuCauRecord }) {
  const y = formCuaRecord(record);
  const taiNha = y.hinhThuc === "TAI_NHA";
  const kem = y.hinhThucLop === "1_KEM_1" ? "1:1" : "nhóm";
  const budget =
    y.nganSachMin !== null && y.nganSachMax !== null
      ? formatBudgetRange(y.nganSachMin, y.nganSachMax)
      : y.nganSachMax !== null
        ? `${y.nganSachMax.toLocaleString("vi-VN")} ₫`
        : "—";
  const hocThu = useHocThu(record.ma);
  const dangCho = record.trangThai === "MOI" || record.trangThai === "DA_TU_VAN";
  const guiLuc = record.guiLucText ?? record.ngayTiepNhan;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/gia-dinh/yeu-cau" className={buttonClasses("outline")}>← Danh sách yêu cầu</Link>
        <h1 className="text-[28px] font-semibold leading-[40px] text-[#172b4d]">Đã gửi yêu cầu tìm gia sư</h1>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs font-semibold text-[#3d5266]">{record.ma}</span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">{guiLuc}</span>
        </div>
      </div>

      {record.trangThai === "HUY" ? (
        <div role="status" className="rounded-[8px] bg-[#fdeeee] px-4 py-3 text-xs leading-[18px] text-[#9f2424]">
          <p className="font-semibold">Yêu cầu {record.ma} đã được hủy</p>
          {record.lyDoHuy && <p>Lý do: {record.lyDoHuy}</p>}
        </div>
      ) : (
        <div role="status" className="flex flex-col gap-1 rounded-[8px] bg-[#ecfdf3] px-4 py-3 text-xs leading-[18px] text-[#166534]">
          <p className="flex items-center gap-1.5 font-semibold"><Check className="h-3.5 w-3.5" aria-hidden /> Trung tâm đã nhận yêu cầu {record.ma}</p>
          <p>
            {dangCho
              ? "Yêu cầu đang chờ điều phối viên tiếp nhận và xác nhận nhu cầu. Gia đình chưa cần chọn gia sư ở bước này."
              : `Trạng thái hiện tại: ${TRANG_THAI_YEU_CAU_LABEL[record.trangThai]}. Điều phối viên ${record.phuTrach} đang phụ trách yêu cầu này.`}
          </p>
        </div>
      )}

      <QuyTrinhStepper step={buocHienTai(record.trangThai)} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          <Card title="Nhu cầu đã gửi">
            <p className="-mt-3 text-xs text-[#52677d]">
              {record.hocVien}{record.hocVienMa ? ` · ${record.hocVienMa}` : ""} · {y.mon} {y.lop.toLowerCase()}
            </p>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Trường" value={y.truong || "—"} />
              <Fact label="Mức hiện tại" value={y.mucHienTai || "—"} />
            </dl>
            <p className="text-sm leading-6 text-[#33465c]">{y.mucTieu || "—"}</p>
          </Card>

          <Card title="Lịch học & ngân sách">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Lịch mong muốn" value={y.khungGio.length ? gopKhungGio(y.khungGio) : "—"} />
              <Fact label="Bắt đầu dự kiến" value={fmtIsoDate(y.batDau)} />
              <Fact label="Thời lượng" value={y.soBuoi || "—"} />
              <Fact label="Ngân sách / buổi" value={budget} />
            </dl>
            <div className="text-sm leading-6 text-[#33465c]">
              <p>Gia sư {kem} {taiNha ? "tại nhà" : "trực tuyến"} · {y.khuVuc}.</p>
              {taiNha && <p>Địa chỉ chi tiết đã được cung cấp riêng, không hiển thị tại đây.</p>}
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Thông tin tiếp nhận">
            <dl className="flex flex-col gap-4">
              <Fact label="Người gửi" value={`${record.phuHuynh} · ${record.phuHuynhMa}`} />
              <div className="text-sm leading-5 text-[#33465c]">
                <p>{record.soDienThoai}</p>
                <p>{record.email}</p>
              </div>
              <Fact label="Thời điểm gửi" value={guiLuc} />
            </dl>
            <p className={cn("flex items-center gap-2 text-sm", dangCho ? "text-[#92400e]" : "text-[#116f7c]")}>
              {dangCho ? <Circle className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
              {dangCho ? "Chờ điều phối tiếp nhận" : TRANG_THAI_YEU_CAU_LABEL[record.trangThai]}
            </p>
          </Card>

          <Card title="Bước tiếp theo">
            <ol className="flex flex-col gap-4 text-sm leading-6 text-[#33465c]">
              {NEXT_STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </Card>
        </aside>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {hocThu && (
          <Link href={`/gia-dinh/yeu-cau/${record.ma}/hoc-thu`} className={buttonClasses("default")}>
            {hocThu.giaDinhXacNhanLuc ? "Xem lịch học thử" : "Xác nhận lịch học thử"}
          </Link>
        )}
        {(record.trangThai === "DA_DE_XUAT" || record.trangThai === "DANG_HOC_THU") && (
          <Link
            href={`/gia-dinh/chon-gia-su?ma=${record.ma}`}
            className={buttonClasses(hocThu ? "outline" : "default")}
          >
            {record.trangThai === "DA_DE_XUAT" ? "So sánh & chọn gia sư →" : "Xem gia sư đã chọn →"}
          </Link>
        )}
        <Link
          href="/gia-dinh/yeu-cau"
          className={buttonClasses(
            hocThu || record.trangThai === "DA_DE_XUAT" || record.trangThai === "DANG_HOC_THU"
              ? "outline"
              : "default",
          )}
        >
          Xem tất cả yêu cầu
        </Link>
        <Link href="/gia-dinh/yeu-cau/tao" className="text-sm text-[#116f7c] hover:underline">Tạo yêu cầu khác</Link>
      </div>
    </div>
  );
}

function KhongTimThay({ ma }: { ma: string }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy yêu cầu {ma}</h1>
      <p className="text-sm text-[#52677d]">Yêu cầu không tồn tại hoặc không thuộc tài khoản của bạn.</p>
      <Link href="/gia-dinh/yeu-cau" className={cn(buttonClasses("default"), "self-center")}>Về danh sách yêu cầu</Link>
    </div>
  );
}

/** Gắn với route /gia-dinh/yeu-cau/[ma]: đọc yêu cầu theo mã, chỉ cho xem yêu cầu của chính phụ huynh. */
export function DaGuiYeuCauTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const record = useYeuCau(ma);
  if (!ready) return null;
  if (!record || record.phuHuynhMa !== TAI_KHOAN_GIA_DINH.ma) return <KhongTimThay ma={ma} />;
  return <DaGuiYeuCau record={record} />;
}
