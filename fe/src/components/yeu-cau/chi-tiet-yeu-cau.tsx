"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useLopTheoYeuCau } from "@/lib/lop/store";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import {
  BUOC_TIEP_THEO,
  TRANG_THAI_YEU_CAU_LABEL,
  buocHienTai,
  formatBudgetRange,
  layChiTietYeuCau,
  tenDieuPhoiVien,
} from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  DIEU_PHOI_VIEN_LIST,
  doiPhuTrach,
  ghiNhanDaTuVan,
  huyYeuCau,
  luuGhiChu,
  useStoreReady,
  useYeuCau,
  xacNhanNhuCau,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-[#52677d]">{label}</dt>
      <dd className="text-sm font-semibold leading-5 text-[#172b4d]">{value}</dd>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
      <h2 className="text-base font-semibold leading-6 text-[#172b4d]">{title}</h2>
      {children}
    </section>
  );
}

function KhongTimThay({ ma }: { ma: string }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">Không tìm thấy yêu cầu {ma}</h1>
      <Link href="/dieu-phoi/yeu-cau" className={buttonClasses("default") + " self-center"}>Về danh sách yêu cầu</Link>
    </div>
  );
}

export function ChiTietYeuCau({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const row = useYeuCau(ma);
  if (!ready) return null;
  if (!row) return <KhongTimThay ma={ma} />;
  return <NoiDung key={row.ma} row={row} />;
}

type Dialog = null | "doi-phu-trach" | "huy";

function NoiDung({ row }: { row: YeuCauRecord }) {
  const d = layChiTietYeuCau(row);
  const step = buocHienTai(row.trangThai);
  const by = DIEU_PHOI_HIEN_TAI.ten;
  const lopDaTao = useLopTheoYeuCau(row.ma);
  const [note, setNote] = useState(d.ghiChu);
  const [noteSaved, setNoteSaved] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [phuTrachMoi, setPhuTrachMoi] = useState<string>(
    DIEU_PHOI_VIEN_LIST.find((n) => n !== row.phuTrach) ?? row.phuTrach,
  );
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");

  const dongDialog = () => {
    setDialog(null);
    setLyDo("");
    setLyDoErr("");
  };

  // Chỉ ghép gia sư khi đã qua MOI → DA_TU_VAN → DANG_TIM_GS (state machine W2-C2).
  const choPhepDeXuat = row.trangThai === "DANG_TIM_GS";
  const ketThuc = row.trangThai === "THANH_CONG" || row.trangThai === "HUY";
  const noteChanged = note !== d.ghiChu;
  const online = row.form?.hinhThuc === "ONLINE";

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">{row.ma} · {row.hocVien}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-[#eaf0f5] px-2.5 py-1.5 text-xs text-[#3d5266]">PH: {row.phuHuynh}</span>
          <span className="rounded-md bg-[#ddf2f4] px-2.5 py-1.5 text-xs text-[#1e4b56]">Tiếp nhận {row.ngayTiepNhan}</span>
          <span className="rounded-md bg-[#fff7de] px-2.5 py-1.5 text-xs text-[#7a440a]">{TRANG_THAI_YEU_CAU_LABEL[row.trangThai]}</span>
          {choPhepDeXuat && (
            <Link href={`/dieu-phoi/yeu-cau/${row.ma}/ghep-gia-su`} className={buttonClasses("default")}>+ Đề xuất gia sư</Link>
          )}
          {row.trangThai === "DA_DE_XUAT" && (
            <Link href={`/dieu-phoi/yeu-cau/${row.ma}/ghep-gia-su`} className={buttonClasses("outline")}>Xem / sửa đề xuất</Link>
          )}
        </div>
      </div>

      <QuyTrinhStepper step={step} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex flex-col gap-5">
          <Card title={`${row.ma} · ${row.mon} lớp ${row.lop}`}>
            <p className="-mt-3 text-xs text-[#52677d]">{row.phuHuynh} → {row.hocVien}</p>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Khu vực học" value={`${online ? "Trực tuyến" : "Tại nhà"} · ${row.diaChi}`} />
              <Fact label="Ngân sách / buổi" value={formatBudgetRange(row.nganSachMin, row.nganSachMax)} />
              <Fact label="Lịch mong muốn" value={d.lichMongMuon} />
              <Fact label="Mục tiêu" value={d.mucTieuNgan} />
            </dl>
          </Card>

          <Card title="Nhu cầu và mục tiêu học tập">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Học viên" value={`${row.hocVien} · Lớp ${row.lop} · ${row.truong || "—"}`} />
              <Fact label="Mức độ hiện tại" value={d.mucHienTai} />
            </dl>
            <div className="flex flex-col gap-4 text-sm leading-6 text-[#33465c]">
              {d.moTa.map((m, i) => (
                <p key={i}>
                  {m.tieuDe && (
                    <>
                      {m.tieuDe}
                      <br />
                    </>
                  )}
                  {m.noiDung}
                </p>
              ))}
            </div>
          </Card>

          <Card title="Thời gian & địa điểm">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Buổi học" value={d.buoiHoc} />
              <Fact label="Ngày bắt đầu dự kiến" value={d.ngayBatDau} />
              <Fact label="Lịch khả dụng" value={d.lichMongMuon} />
              <Fact label="Hình thức" value={d.hinhThuc} />
              <Fact label="Kênh tiếp nhận" value={d.kenhTiepNhan} />
              <Fact label="Hình thức lớp" value={d.hinhThucLop} />
            </dl>
            <p className="text-sm leading-6 text-[#33465c]">Khu vực: {row.diaChi}. Địa chỉ chi tiết chỉ chia sẻ sau khi phụ huynh chọn gia sư.</p>
          </Card>

          <Card title="Ghi chú điều phối">
            <TextareaField
              variant="dialog"
              label="Ghi chú nội bộ"
              rows={4}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setNoteSaved(false);
              }}
            />
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                disabled={!noteChanged}
                onClick={() => {
                  // → BE: PATCH /requests/:id { ghiChuNoiBo }
                  luuGhiChu(row.ma, note);
                  setNoteSaved(true);
                }}
              >
                Lưu ghi chú
              </Button>
              {noteSaved && <span role="status" className="flex items-center gap-1 text-xs text-[#166534]"><Check className="h-3.5 w-3.5" aria-hidden /> Đã lưu ghi chú</span>}
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Thông tin phụ huynh">
            <dl className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-[#52677d]">Người liên hệ</dt>
                <dd className="text-sm font-semibold text-[#172b4d]">
                  {row.phuHuynh} ·{" "}
                  <Link href={`/dieu-phoi/ho-so/${row.phuHuynhMa}`} className="text-[#116f7c] hover:underline">{row.phuHuynhMa}</Link>
                </dd>
              </div>
              <Fact label="Điện thoại" value={row.soDienThoai} />
              <Fact label="Email" value={row.email || "—"} />
            </dl>
            {row.trangThai !== "MOI" && (
              <p className="flex items-center gap-2 text-xs font-semibold text-[#116f7c]">
                <span className="size-2 rounded-full bg-[#116f7c]" /> Đã xác nhận nhu cầu
              </p>
            )}
          </Card>

          <Card title="Người phụ trách">
            <dl className="flex flex-col gap-4">
              <Fact label="Điều phối viên" value={tenDieuPhoiVien(row.phuTrach)} />
              <Fact label="Hạn đề xuất" value={d.hanDeXuat} />
            </dl>
            <Button variant="outline" className="self-start" disabled={ketThuc} onClick={() => setDialog("doi-phu-trach")}>
              Đổi người phụ trách
            </Button>
          </Card>

          <Card title="Lịch sử yêu cầu">
            <ul className="flex flex-col gap-3">
              {d.lichSu.map((h, i) => (
                <li key={`${h.title}-${i}`} className="flex gap-2 text-xs leading-[18px]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#52677d]" aria-hidden />
                  <div>
                    <p className="text-[#33465c]">{h.title}</p>
                    <p className="text-[#52677d]">{h.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <section className="flex flex-col gap-3 rounded-[8px] bg-[#eaf7fa] px-4 py-3 text-xs leading-[18px] text-[#155e75]">
            <div>
              <p className="font-semibold">Bước tiếp theo</p>
              <p>
                {row.trangThai === "THANH_CONG"
                  ? "Yêu cầu đã hoàn tất, lớp học đã được mở."
                  : row.trangThai === "HUY"
                    ? `Yêu cầu đã hủy${row.lyDoHuy ? `: ${row.lyDoHuy}` : "."}`
                    : row.trangThai === "MOI"
                      ? "Liên hệ phụ huynh để tư vấn, rồi ghi nhận đã tư vấn."
                      : row.trangThai === "DA_TU_VAN"
                        ? "Xác nhận nhu cầu với phụ huynh để bắt đầu tìm gia sư."
                        : BUOC_TIEP_THEO[step]}
              </p>
            </div>
            {row.trangThai === "MOI" && (
              <Button size="sm" className="self-start" onClick={() => ghiNhanDaTuVan(row.ma, by)}>Ghi nhận đã tư vấn</Button>
            )}
            {row.trangThai === "DA_TU_VAN" && (
              <Button size="sm" className="self-start" onClick={() => xacNhanNhuCau(row.ma, by)}>Xác nhận nhu cầu</Button>
            )}
            {/* Học thử & mở lớp có màn riêng (task W3-FE classes): lịch học thử → kết quả đạt → tạo lớp chính thức. */}
            {row.trangThai === "DA_DE_XUAT" && (
              <Link href={`/dieu-phoi/yeu-cau/${row.ma}/hoc-thu`} className={buttonClasses("default", false, "sm") + " self-start"}>
                Phụ huynh đã chọn · Lên lịch học thử
              </Link>
            )}
            {row.trangThai === "DANG_HOC_THU" && (
              <Link href={`/dieu-phoi/yeu-cau/${row.ma}/hoc-thu`} className={buttonClasses("default", false, "sm") + " self-start"}>
                Xem học thử · Tạo lớp
              </Link>
            )}
            {row.trangThai === "THANH_CONG" && lopDaTao && (
              <Link href={`/dieu-phoi/lop/${lopDaTao.ma}`} className={buttonClasses("default", false, "sm") + " self-start"}>
                Xem lớp {lopDaTao.ma}
              </Link>
            )}
            {!ketThuc && (
              <Button size="sm" variant="outline" className="self-start" onClick={() => setDialog("huy")}>Hủy yêu cầu</Button>
            )}
          </section>
        </aside>
      </div>

      {dialog === "doi-phu-trach" && (
        <Modal title="Đổi người phụ trách" onClose={dongDialog}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              // → BE: PATCH /requests/:id { phuTrach }
              doiPhuTrach(row.ma, phuTrachMoi, lyDo, by);
              dongDialog();
            }}
          >
            <SelectField variant="dialog" label="Điều phối viên mới" value={phuTrachMoi} onChange={(e) => setPhuTrachMoi(e.target.value)}>
              {DIEU_PHOI_VIEN_LIST.map((n) => (
                <option key={n} value={n}>{tenDieuPhoiVien(n)}{n === row.phuTrach ? " (hiện tại)" : ""}</option>
              ))}
            </SelectField>
            <TextareaField variant="dialog" label="Lý do (không bắt buộc)" rows={3} value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={dongDialog}>Hủy</Button>
              <Button type="submit" disabled={phuTrachMoi === row.phuTrach}>Xác nhận đổi</Button>
            </div>
          </form>
        </Modal>
      )}

      {dialog === "huy" && (
        <Modal title={`Hủy yêu cầu ${row.ma}`} onClose={dongDialog}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!lyDo.trim()) {
                setLyDoErr("Nhập lý do hủy.");
                return;
              }
              // → BE: PATCH /requests/:id/status { trangThai: "HUY", lyDoHuy } (1–500 ký tự)
              huyYeuCau(row.ma, lyDo, by);
              dongDialog();
            }}
          >
            <TextareaField variant="dialog" label="Lý do hủy * (tối đa 500 ký tự)" rows={3} maxLength={500} value={lyDo} error={lyDoErr} onChange={(e) => { setLyDo(e.target.value); setLyDoErr(""); }} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={dongDialog}>Giữ yêu cầu</Button>
              <Button type="submit" variant="danger">Hủy yêu cầu</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
