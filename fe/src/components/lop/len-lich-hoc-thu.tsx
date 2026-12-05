"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { Card, Chip, ChuThich, Dong, Fact, KhongTimThay } from "@/components/lop/ui";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { DANH_SACH_GIA_SU, type GiaSuUngVien } from "@/lib/yeu-cau/tutors";
import { TRANG_THAI_YEU_CAU_LABEL, buocHienTai } from "@/lib/yeu-cau/data";
import { DIEU_PHOI_HIEN_TAI, useStoreReady, useYeuCau, type YeuCauRecord } from "@/lib/yeu-cau/store";
import {
  formatTien,
  goiYTrong,
  khungGio,
  laNgayHopLe,
  maGiaSu,
  ngayVN,
  phutTuGio,
  thuNgayVN,
  timXungDot,
  type BuoiDeXuat,
  type HocThuRecord,
} from "@/lib/lop/data";
import {
  ghiNhanGiaSuNhanLich,
  ghiNhanHocThuKhongPhuHop,
  ghiNhanKetQuaHocThu,
  luuLichHocThu,
  useHocThu,
  useLopState,
  useLopTheoYeuCau,
} from "@/lib/lop/store";

export function LenLichHocThuTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const yc = useYeuCau(ma);
  const hocThu = useHocThu(ma);
  if (!ready) return null;
  if (!yc) return <KhongTimThay tieuDe={`Không tìm thấy yêu cầu ${ma}`} href="/dieu-phoi/yeu-cau" nhanLienKet="Về danh sách yêu cầu" />;
  const duBuoc = yc.trangThai === "DANG_HOC_THU" || yc.trangThai === "THANH_CONG" || !!hocThu;
  if (!duBuoc) {
    return (
      <KhongTimThay
        tieuDe={`Yêu cầu ${yc.ma} chưa tới bước học thử`}
        moTa={`Trạng thái hiện tại: ${TRANG_THAI_YEU_CAU_LABEL[yc.trangThai]}. Cần để phụ huynh chọn gia sư (A02) và gia sư nhận lời mời (A03) trước — khi gia sư nhận, yêu cầu mới chuyển sang Đang học thử.`}
        href={`/dieu-phoi/yeu-cau/${yc.ma}`}
        nhanLienKet="Về chi tiết yêu cầu"
      />
    );
  }
  return <NoiDung key={yc.ma} yc={yc} hocThu={hocThu} />;
}

function tuUngVien(yc: YeuCauRecord, hocThu?: HocThuRecord): GiaSuUngVien[] {
  const ids = yc.deXuat?.tutorIds ?? [];
  let list = ids.map((id) => DANH_SACH_GIA_SU.find((g) => g.id === id)).filter((g): g is GiaSuUngVien => !!g);
  if (list.length === 0) list = DANH_SACH_GIA_SU.filter((g) => g.mon.includes(yc.mon));
  if (list.length === 0) list = DANH_SACH_GIA_SU;
  if (hocThu && !list.some((g) => g.id === hocThu.giaSuId)) {
    const g = DANH_SACH_GIA_SU.find((x) => x.id === hocThu.giaSuId);
    if (g) list = [g, ...list];
  }
  return list;
}

function NoiDung({ yc, hocThu }: { yc: YeuCauRecord; hocThu?: HocThuRecord }) {
  const router = useRouter();
  const by = DIEU_PHOI_HIEN_TAI.ten;
  const { buoi, lop } = useLopState();
  const lopDaTao = useLopTheoYeuCau(yc.ma);
  const formRef = useRef<HTMLDivElement>(null);
  const ungVien = useMemo(() => tuUngVien(yc, hocThu), [yc, hocThu]);
  const taiNha = (yc.form?.hinhThuc ?? "TAI_NHA") === "TAI_NHA";

  const [giaSuId, setGiaSuId] = useState(hocThu?.giaSuId ?? ungVien[0]?.id ?? "");
  const gs = DANH_SACH_GIA_SU.find((g) => g.id === giaSuId);
  const [ngay, setNgay] = useState(hocThu?.ngay ?? "");
  const [gioBd, setGioBd] = useState(hocThu?.gioBd ?? "18:30");
  const [gioKt, setGioKt] = useState(hocThu?.gioKt ?? "20:00");
  const [diaDiem, setDiaDiem] = useState(hocThu?.diaDiem ?? (taiNha ? `Tại nhà gia đình · ${yc.diaChi}` : "Trực tuyến"));
  const [noiDung, setNoiDung] = useState(hocThu?.noiDung ?? "");
  const [phi, setPhi] = useState(String(hocThu?.phi ?? ungVien[0]?.hocPhi90 ?? 250000));
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [daLuu, setDaLuu] = useState(false);

  const [kq, setKq] = useState<"DAT" | "KHONG_DAT">(hocThu?.ketQua?.ketQua ?? "DAT");
  const [mucPhuHop, setMucPhuHop] = useState(hocThu?.ketQua?.mucPhuHop ?? "");
  const [nhanXet, setNhanXet] = useState(hocThu?.ketQua?.nhanXet ?? "");
  const [xacNhanPH, setXacNhanPH] = useState(hocThu?.ketQua?.xacNhanPhuHuynh ?? "");
  const [loiKq, setLoiKq] = useState<Record<string, string>>({});
  const [daLuuKq, setDaLuuKq] = useState(false);
  const [moKhongPhuHop, setMoKhongPhuHop] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [lyDoErr, setLyDoErr] = useState("");

  const dongKhongPhuHop = () => {
    setMoKhongPhuHop(false);
    setLyDo("");
    setLyDoErr("");
  };

  const doiGiaSu = (id: string) => {
    setGiaSuId(id);
    const g = DANH_SACH_GIA_SU.find((x) => x.id === id);
    if (g && !hocThu) setPhi(String(g.hocPhi90));
    setDaLuu(false);
  };

  const luuLich = () => {
    const e: Record<string, string> = {};
    if (!giaSuId) e.giaSu = "Chọn gia sư đã được phụ huynh chọn.";
    if (!laNgayHopLe(ngay)) e.ngay = "Chọn ngày học thử.";
    if (Number.isNaN(phutTuGio(gioBd)) || Number.isNaN(phutTuGio(gioKt))) e.gio = "Nhập giờ bắt đầu và kết thúc.";
    else if (phutTuGio(gioKt) <= phutTuGio(gioBd)) e.gio = "Giờ kết thúc phải sau giờ bắt đầu.";
    if (!diaDiem.trim()) e.diaDiem = "Nhập địa điểm học thử.";
    const phiSo = Number(phi);
    if (phi.trim() === "" || !Number.isInteger(phiSo) || phiSo < 0) e.phi = "Phí là số nguyên không âm (₫).";
    if (Object.keys(e).length === 0) {
      // Không xếp học thử chồng giờ với lịch dạy đã có của gia sư (cùng quy tắc S05).
      const de: BuoiDeXuat = { lopMa: hocThu?.ma ?? "BH-MOI", so: 0, ngay, gioBd, gioKt, diaDiem };
      const xd = timXungDot(de, { giaSuMa: maGiaSu(giaSuId), hocVienMa: yc.hocVienMa ?? `HV${yc.phuHuynhMa.slice(2)}` }, buoi, lop);
      if (xd) {
        const g = goiYTrong(de, xd);
        e.gio = `Trùng ${xd.lopMa} (${khungGio(xd.buoi.gioBd, xd.buoi.gioKt)}) · Gợi ý trống: ${g.gioBd}–${g.gioKt}`;
      }
    }
    setLoi(e);
    setDaLuu(false);
    if (Object.keys(e).length) return;
    // → BE: POST/PATCH buổi học thử của yêu cầu (chưa có endpoint)
    luuLichHocThu(yc, { giaSuId, ngay, gioBd, gioKt, diaDiem: diaDiem.trim(), noiDung: noiDung.trim(), phi: phiSo }, by);
    setDaLuu(true);
  };

  const luuKetQua = (): boolean => {
    const e: Record<string, string> = {};
    if (!mucPhuHop.trim()) e.muc = "Nhập mức độ phù hợp.";
    if (!nhanXet.trim()) e.nhanXet = "Nhập nhận xét của gia sư.";
    if (kq === "DAT" && !xacNhanPH.trim()) e.xacNhan = "Ghi nhận xác nhận của phụ huynh để mở lớp.";
    setLoiKq(e);
    setDaLuuKq(false);
    if (Object.keys(e).length) return false;
    ghiNhanKetQuaHocThu(yc.ma, { ketQua: kq, mucPhuHop: mucPhuHop.trim(), nhanXet: nhanXet.trim(), xacNhanPhuHuynh: xacNhanPH.trim() });
    setDaLuuKq(true);
    return true;
  };

  const maBH = hocThu?.ma ?? "Buổi học thử mới";
  const dangKhoa = !!lopDaTao;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">Lên lịch học thử · {yc.ma}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Chip>{yc.hocVien} · {yc.mon} {yc.lop}</Chip>
          <Chip tone="info">{maBH}</Chip>
          <Chip tone="warning">{TRANG_THAI_YEU_CAU_LABEL[yc.trangThai]}</Chip>
        </div>
      </div>

      {hocThu?.deNghiDoiLich && (
        <Notice tone="warning" small title="Gia đình đề nghị đổi lịch học thử">
          {hocThu.deNghiDoiLich} — hãy điều chỉnh lịch bên dưới rồi lưu để gia đình xác nhận lại.
        </Notice>
      )}
      {dangKhoa && (
        <Notice tone="success" small title={`Đã mở lớp ${lopDaTao?.ma}`}>
          Yêu cầu đã chuyển thành lớp chính thức nên lịch học thử không chỉnh sửa nữa.{" "}
          <Link href={`/dieu-phoi/lop/${lopDaTao?.ma}`} className="font-semibold underline">Xem lớp {lopDaTao?.ma}</Link>
        </Notice>
      )}

      <QuyTrinhStepper step={buocHienTai(yc.trangThai)} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div ref={formRef} className="flex min-w-0 flex-col gap-5">
          <Card title="Gia sư gia đình đã chọn">
            <SelectField variant="auth" label="Gia sư *" value={giaSuId} disabled={dangKhoa} error={loi.giaSu} onChange={(e) => doiGiaSu(e.target.value)}>
              {ungVien.map((g) => (
                <option key={g.id} value={g.id}>{maGiaSu(g.id)} · {g.ten}</option>
              ))}
            </SelectField>
            {gs && (
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Fact label="Học vấn" value={gs.bangCap} />
                <Fact label="Kinh nghiệm" value={`${gs.kinhNghiemNam} năm`} />
                <Fact label="Đánh giá" value={`${gs.diemDanhGia.toString().replace(".", ",")} / 5 từ ${gs.soDanhGia} gia đình`} />
              </dl>
            )}
          </Card>

          <Card title="Kế hoạch buổi học thử">
            <fieldset disabled={dangKhoa} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Ngày học thử *" type="date" value={ngay} error={loi.ngay} hint={laNgayHopLe(ngay) ? thuNgayVN(ngay) : undefined} onChange={(e) => { setNgay(e.target.value); setDaLuu(false); }} />
                <Field label="Giờ bắt đầu *" type="time" value={gioBd} onChange={(e) => { setGioBd(e.target.value); setDaLuu(false); }} />
                <Field label="Giờ kết thúc *" type="time" value={gioKt} error={loi.gio} onChange={(e) => { setGioKt(e.target.value); setDaLuu(false); }} />
              </div>
              <Field label="Địa điểm *" value={diaDiem} error={loi.diaDiem} onChange={(e) => { setDiaDiem(e.target.value); setDaLuu(false); }} />
              <Field label="Phí buổi học thử (₫) *" inputMode="numeric" value={phi} error={loi.phi} hint={Number(phi) > 0 ? `${formatTien(Number(phi))} · đã thống nhất với gia đình` : undefined} onChange={(e) => { setPhi(e.target.value.replace(/[^\d]/g, "")); setDaLuu(false); }} />
              <TextareaField variant="auth" label="Nội dung buổi học thử" rows={3} value={noiDung} onChange={(e) => { setNoiDung(e.target.value); setDaLuu(false); }} />
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={luuLich} disabled={dangKhoa}>{hocThu ? "Cập nhật lịch học thử" : "Lưu lịch học thử"}</Button>
              {daLuu && <span role="status" className="flex items-center gap-1 text-xs text-[#166534]"><Check className="h-3.5 w-3.5" aria-hidden /> Đã lưu lịch học thử</span>}
            </div>
          </Card>

          {hocThu && (
            <Card title="Kết quả sau buổi học thử">
              <fieldset disabled={dangKhoa} className="flex flex-col gap-4">
                <SelectField variant="auth" label="Kết quả *" value={kq} onChange={(e) => { setKq(e.target.value as "DAT" | "KHONG_DAT"); setDaLuuKq(false); }}>
                  <option value="DAT">Đạt · Gia đình đồng ý học tiếp</option>
                  <option value="KHONG_DAT">Không đạt · Cần đổi gia sư hoặc điều chỉnh</option>
                </SelectField>
                <Field label="Mức độ phù hợp *" value={mucPhuHop} error={loiKq.muc} onChange={(e) => { setMucPhuHop(e.target.value); setDaLuuKq(false); }} />
                <TextareaField variant="auth" label="Nhận xét của gia sư *" rows={3} value={nhanXet} error={loiKq.nhanXet} onChange={(e) => { setNhanXet(e.target.value); setDaLuuKq(false); }} />
                <Field label={`Xác nhận của phụ huynh${kq === "DAT" ? " *" : ""}`} value={xacNhanPH} error={loiKq.xacNhan} onChange={(e) => { setXacNhanPH(e.target.value); setDaLuuKq(false); }} />
              </fieldset>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={luuKetQua} disabled={dangKhoa}>Lưu kết quả</Button>
                {lopDaTao ? (
                  <Link href={`/dieu-phoi/yeu-cau/${yc.ma}/tao-lop`} className={buttonClasses("default")}>Xem lớp {lopDaTao.ma}</Link>
                ) : (
                  <ChuThich title={kq !== "DAT" ? "Chỉ tạo lớp khi học thử đạt" : undefined}>
                    <Button
                      disabled={kq !== "DAT"}
                      onClick={() => {
                        if (luuKetQua()) router.push(`/dieu-phoi/yeu-cau/${yc.ma}/tao-lop`);
                      }}
                    >
                      Tạo lớp từ học thử
                    </Button>
                  </ChuThich>
                )}
                {daLuuKq && <span role="status" className="flex items-center gap-1 text-xs text-[#166534]"><Check className="h-3.5 w-3.5" aria-hidden /> Đã lưu kết quả</span>}
              </div>
              {kq === "KHONG_DAT" && (
                <p className="text-xs text-[#52677d]">Học thử không đạt: dùng “Ghi nhận không phù hợp” bên phải để quay lại bước đề xuất gia sư.</p>
              )}
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Xác nhận hai bên">
            <ul className="flex flex-col gap-3 text-sm">
              <Moc xong={!!hocThu?.phuHuynhChonLuc} nhan="Phụ huynh đã chọn gia sư" luc={hocThu?.phuHuynhChonLuc} />
              <Moc xong={!!hocThu?.giaSuNhanLuc} nhan="Gia sư nhận lịch học thử" luc={hocThu?.giaSuNhanLuc} />
              <Moc xong={!!hocThu?.giaDinhXacNhanLuc} nhan="Gia đình xác nhận lịch" luc={hocThu?.giaDinhXacNhanLuc} />
            </ul>
            {hocThu && !hocThu.giaSuNhanLuc && !dangKhoa && (
              <Button size="sm" variant="outline" className="self-start" onClick={() => ghiNhanGiaSuNhanLich(yc.ma)}>Ghi nhận gia sư đã nhận lịch</Button>
            )}
            {hocThu && (
              <Link href={`/gia-dinh/yeu-cau/${yc.ma}/hoc-thu`} className="text-xs text-[#116f7c] hover:underline">Xem màn xác nhận của gia đình →</Link>
            )}
          </Card>

          <Card title="Theo dõi học thử">
            {hocThu ? (
              <dl className="flex flex-col gap-3">
                <Dong nhan="Buổi học thử" giaTri={`${hocThu.ma} · ${ngayVN(hocThu.ngay)} · ${khungGio(hocThu.gioBd, hocThu.gioKt)}`} />
                <Dong nhan="Phí" giaTri={formatTien(hocThu.phi)} />
              </dl>
            ) : (
              <p className="text-xs text-[#52677d]">Chưa có lịch học thử. Điền kế hoạch bên trái và lưu để gửi cho gia đình.</p>
            )}
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                disabled={!hocThu || dangKhoa}
                onClick={() => formRef.current?.querySelector<HTMLInputElement>('input[type="date"]')?.focus()}
              >
                Điều chỉnh lịch
              </Button>
              <Button variant="outline" disabled={!hocThu || dangKhoa} onClick={() => setMoKhongPhuHop(true)}>Ghi nhận không phù hợp</Button>
            </div>
            {hocThu?.trangThai === "KHONG_PHU_HOP" && (
              <Notice tone="warning" small>Đã ghi nhận không phù hợp: {hocThu.lyDoKhongPhuHop || "không ghi lý do"}.</Notice>
            )}
          </Card>
        </aside>
      </div>

      {moKhongPhuHop && (
        <Modal title="Ghi nhận học thử không phù hợp" onClose={dongKhongPhuHop}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!lyDo.trim()) return setLyDoErr("Nhập lý do không phù hợp.");
              // → BE: PATCH /requests/:id/status { trangThai: "DANG_TIM_GS" } kèm lý do
              ghiNhanHocThuKhongPhuHop(yc.ma, lyDo, by);
              router.push(`/dieu-phoi/yeu-cau/${yc.ma}`);
            }}
          >
            <p className="text-sm text-[#33465c]">Yêu cầu sẽ quay lại bước tìm gia sư, giữ nguyên lịch sử.</p>
            <TextareaField variant="dialog" label="Lý do *" rows={3} maxLength={500} value={lyDo} error={lyDoErr} onChange={(e) => { setLyDo(e.target.value); setLyDoErr(""); }} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={dongKhongPhuHop}>Hủy</Button>
              <Button type="submit">Xác nhận</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Moc({ xong, nhan, luc }: { xong: boolean; nhan: string; luc?: string }) {
  return (
    <li className="flex gap-2">
      {xong ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#116f7c]" aria-hidden /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#8594a8]" aria-hidden />}
      <div>
        <p className="font-semibold text-[#172b4d]">{nhan}</p>
        <p className="text-xs text-[#52677d]">{xong ? luc : "Chờ xác nhận"}</p>
      </div>
    </li>
  );
}
