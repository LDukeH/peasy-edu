"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CreateClassDtoThoiLuongPhut,
  HinhThucHoc,
  LoaiTaoLop,
  VaiTro,
} from "@/api/generated/model";
import {
  getClassesFindAllQueryKey,
  getClassesFindOneQueryKey,
  getClassSchedulesFindSchedulesQueryKey,
  getReportsGetDashboardQueryKey,
  getRequestsFindAllQueryKey,
  getRequestsFindOneQueryKey,
  getSessionsFindAllQueryKey,
  useClassesCreate,
  useClassSchedulesGenerateSessions,
  useClassSchedulesReplaceSchedules,
} from "@/api/generated/peasyApi";
import { useAuthSession } from "@/hooks/use-auth-session";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import { cn, formatKhoiLop } from "@/lib/utils";
import { Card, Chip, Dong, KhongTimThay } from "@/components/lop/ui";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { DANH_SACH_GIA_SU } from "@/lib/yeu-cau/tutors";
import { useRequestDetailByMa, type YeuCauApiRecord } from "@/lib/yeu-cau/api";
import {
  TRANG_THAI_YEU_CAU_LABEL,
  buocHienTai,
  formatKhungGioFromSlotsOrStrings,
} from "@/lib/yeu-cau/data";
import { DIEU_PHOI_HIEN_TAI, useStoreReady } from "@/lib/yeu-cau/store";
import {
  extractScheduleConflict,
  formatScheduleConflictMessage,
  saveApiConflictContext,
  useAcceptedProposalTutors,
  useClassForRequest,
  type AcceptedProposalTutor,
  type HocThuApiRecord,
  type LopApiRecord,
} from "@/lib/lop/api";
import {
  CAC_THU,
  THOI_LUONG_OPTIONS,
  congPhut,
  formatTien,
  laNgayHopLe,
  ngayVN,
  phutTuGio,
  sinhBuoiTheoLich,
} from "@/lib/lop/data";
import { taoLopChinhThuc, useNextLopMa } from "@/lib/lop/store";
import { isMockingEnabled } from "@/mocks/init";

export function TaoLopChinhThucTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const { record: yc, isLoading: ycLoading } = useRequestDetailByMa(ma, { isStaff: true });
  const { hocThu, lop, isLoading: classLoading } = useClassForRequest(ma, yc?.apiId);
  const { tutors: apiTutors } = useAcceptedProposalTutors(yc?.apiId);

  if (isMockingEnabled && !ready) return null;
  if (!isMockingEnabled && (ycLoading || classLoading)) {
    return (
      <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải thông tin tạo lớp...
      </div>
    );
  }
  if (!yc) return <KhongTimThay tieuDe={`Không tìm thấy yêu cầu ${ma}`} href="/dieu-phoi/yeu-cau" nhanLienKet="Về danh sách yêu cầu" />;
  if (isMockingEnabled && !hocThu && !lop) {
    return (
      <KhongTimThay
        tieuDe={`Yêu cầu ${yc.ma} chưa có buổi học thử`}
        moTa="Cần lên lịch và ghi nhận kết quả học thử đạt trước khi mở lớp chính thức."
        href={`/dieu-phoi/yeu-cau/${yc.ma}/hoc-thu`}
        nhanLienKet="Lên lịch học thử"
      />
    );
  }
  return <NoiDung key={`${yc.ma}-${lop?.ma ?? "new"}`} yc={yc} hocThu={hocThu} lopDaTao={lop} apiTutors={apiTutors} />;
}

/** "Thứ 3" → 2, "CN"/"Chủ nhật" → 7 (ISO của BE: 1 = Thứ Hai … 7 = Chủ nhật). */
const mapThu = (khung: string[]) =>
  Array.from(
    new Set(
      khung
        .map((k) => {
          const clean = k.trim();
          if (/^(CN|Chủ\s*nhật)\b/i.test(clean)) return 7;
          const m = clean.match(/^Thứ\s*(\d)/i);
          const n = m ? Number(m[1]) : NaN;
          return n >= 2 && n <= 7 ? n - 1 : NaN;
        })
        .filter((n) => n >= 1 && n <= 7),
    ),
  );

/** Số buổi rơi vào tháng của ngày bắt đầu (để tạm tính học phí tháng). */
function soBuoiTrongThang(ngayBd: string, thu: number[], gioBd: string, thoiLuong: number): number {
  if (!laNgayHopLe(ngayBd) || thu.length === 0 || Number.isNaN(phutTuGio(gioBd))) return 0;
  const [y, m] = [Number(ngayBd.slice(0, 4)), Number(ngayBd.slice(5, 7))];
  const cuoiThang = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const soNgay = cuoiThang - Number(ngayBd.slice(8)) + 1;
  const lich = thu.map((t) => ({ thu: t, gioBd, gioKt: congPhut(gioBd, thoiLuong) }));
  return sinhBuoiTheoLich("LP", lich, "", ngayBd, 1, soNgay).length;
}

function NoiDung({
  yc,
  hocThu,
  lopDaTao,
  apiTutors,
}: {
  yc: YeuCauApiRecord;
  hocThu?: HocThuApiRecord;
  lopDaTao?: LopApiRecord;
  apiTutors: AcceptedProposalTutor[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const createClass = useClassesCreate();
  const replaceSchedules = useClassSchedulesReplaceSchedules();
  const generateSessions = useClassSchedulesGenerateSessions();
  const by = DIEU_PHOI_HIEN_TAI.ten;
  const maDuKien = useNextLopMa();
  const khoa = isManagerReadOnly || (isMockingEnabled
    ? !!lopDaTao
    : !!lopDaTao && lopDaTao.trangThai === "DANG_HOC" && lopDaTao.lich.length > 0);
  const gs = isMockingEnabled
    ? DANH_SACH_GIA_SU.find((g) => g.id === (lopDaTao?.giaSuId ?? hocThu?.giaSuId))
    : undefined;
  const tutorName =
    (lopDaTao?.giaSuTen && lopDaTao.giaSuTen !== "Chưa phân công" ? lopDaTao.giaSuTen : "") ||
    hocThu?.giaSuTen ||
    apiTutors[0]?.hoTen ||
    gs?.ten ||
    "";
  const tutorMa =
    (lopDaTao?.giaSuMa && lopDaTao.giaSuMa !== "—" ? lopDaTao.giaSuMa : "") ||
    hocThu?.giaSuMa ||
    apiTutors[0]?.maGiaSu ||
    "";
  const hocVienMaHienThi =
    (lopDaTao?.hocVienMa && lopDaTao.hocVienMa !== "—" ? lopDaTao.hocVienMa : "") ||
    (isMockingEnabled ? (yc.hocVienMa ?? `HV${yc.phuHuynhMa.slice(2)}`) : (yc.hocVienMa ?? ""));
  const phuHuynhMaHienThi =
    lopDaTao?.phuHuynhMa || (isMockingEnabled ? yc.phuHuynhMa : "");
  const hocVienText = [yc.hocVien, hocVienMaHienThi, formatKhoiLop(yc.lop)]
    .filter(Boolean)
    .join(" · ");
  const phuHuynhText = [yc.phuHuynh, phuHuynhMaHienThi].filter(Boolean).join(" · ");
  const form = yc.form;
  const taiNhaMacDinh = (form?.hinhThuc ?? "TAI_NHA") === "TAI_NHA";
  const diaDiemTaiNha = `Tại nhà gia đình · ${yc.diaChi}`;

  const preferredSlots = yc.khungGioDto?.length
    ? yc.khungGioDto
    : (form?.khungGioSlots ?? []);
  const defaultThu =
    lopDaTao && lopDaTao.lich.length > 0
      ? lopDaTao.lich.map((l) => l.thu)
      : preferredSlots.length > 0
        ? Array.from(new Set(preferredSlots.map((s) => s.thu)))
        : form
          ? mapThu(form.khungGio)
          : [];
  const defaultGioBd =
    lopDaTao?.lich[0]?.gioBd ??
    preferredSlots[0]?.gioBatDau ??
    form?.khungGio[0]?.match(/(\d{2}:\d{2})/)?.[1] ??
    "18:30";
  const lichMongMuonText =
    preferredSlots.length > 0 || (form?.khungGio.length ?? 0) > 0
      ? formatKhungGioFromSlotsOrStrings(preferredSlots, form?.khungGio)
      : "";

  const [ten, setTen] = useState(lopDaTao?.ten ?? `${yc.mon} ${yc.lop} · ${yc.hocVien}`);
  const [mucTieu, setMucTieu] = useState(lopDaTao?.mucTieu ?? form?.mucTieu ?? yc.detail?.mucTieu ?? "");
  const [ngayBd, setNgayBd] = useState(lopDaTao?.ngayBatDau ?? form?.batDau ?? "");
  const [thoiLuong, setThoiLuong] = useState(lopDaTao?.thoiLuongPhut ?? form?.thoiLuongPhut ?? 90);
  const [thu, setThu] = useState<number[]>(defaultThu);
  const [gioBd, setGioBd] = useState(defaultGioBd);
  const [hinhThuc, setHinhThuc] = useState<"TAI_NHA" | "ONLINE">(lopDaTao?.hinhThuc ?? (taiNhaMacDinh ? "TAI_NHA" : "ONLINE"));
  const [diaDiem, setDiaDiem] = useState(lopDaTao?.diaDiem ?? (taiNhaMacDinh ? diaDiemTaiNha : "Trực tuyến"));
  const [hocPhi, setHocPhi] = useState(String(lopDaTao?.hocPhiBuoi ?? hocThu?.phi ?? gs?.hocPhi90 ?? 250000));
  const [thuLao, setThuLao] = useState(String(lopDaTao?.thuLaoBuoi ?? Math.round(Number(hocThu?.phi ?? gs?.hocPhi90 ?? 250000) * 0.8)));
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState("");

  const thoiLuongHopLe = (THOI_LUONG_OPTIONS as readonly number[]).includes(thoiLuong) ? thoiLuong : 90;
  const gioKt = congPhut(gioBd, thoiLuongHopLe);
  const hocPhiSo = Number(hocPhi);
  const soBuoi = soBuoiTrongThang(ngayBd, thu, gioBd, thoiLuongHopLe);
  const thangBd = laNgayHopLe(ngayBd) ? Number(ngayBd.slice(5, 7)) : null;
  const daDatHocThu = !isMockingEnabled
    ? !lopDaTao || lopDaTao.trangThai === "DANG_HOC"
    : hocThu?.ketQua?.ketQua === "DAT";
  const chuaDat = !khoa && !daDatHocThu;
  const maLop = lopDaTao?.ma ?? maDuKien;

  const doiHinhThuc = (v: "TAI_NHA" | "ONLINE") => {
    setHinhThuc(v);
    setDiaDiem(v === "ONLINE" ? "Trực tuyến" : diaDiemTaiNha);
  };

  const luu = async () => {
    const e: Record<string, string> = {};
    if (!ten.trim()) e.ten = "Nhập tên lớp.";
    if (!mucTieu.trim()) e.mucTieu = "Nhập mục tiêu học tập.";
    if (!laNgayHopLe(ngayBd)) e.ngayBd = "Chọn ngày bắt đầu.";
    if (thu.length === 0) e.thu = "Chọn ít nhất một ngày trong tuần.";
    if (Number.isNaN(phutTuGio(gioBd))) e.gioBd = "Nhập giờ bắt đầu.";
    if (!diaDiem.trim()) e.diaDiem = "Nhập địa điểm học.";
    if (hocPhi.trim() === "" || !Number.isInteger(hocPhiSo) || hocPhiSo < 1000) e.hocPhi = "Học phí là số nguyên >= 1.000 (₫).";
    const thuLaoSo = Number(thuLao);
    if (thuLao.trim() === "" || !Number.isInteger(thuLaoSo) || thuLaoSo < 1000) e.thuLao = "Thù lao là số nguyên >= 1.000 (₫).";
    else if (thuLaoSo > hocPhiSo) e.thuLao = "Thù lao gia sư không được vượt học phí gia đình.";
    setLoi(e);
    setLoiChung("");
    if (Object.keys(e).length) return;

    if (!isMockingEnabled) {
      if (!yc.apiId) {
        setLoiChung("Không xác định được ID yêu cầu.");
        return;
      }
      try {
        let classId = lopDaTao?.apiId;
        let classCode = lopDaTao?.ma;

        if (!classId) {
          const giaSuId = hocThu?.giaSuApiId ?? apiTutors[0]?.giaSuId;
          if (!giaSuId) {
            setLoiChung("Chưa tìm thấy gia sư đã nhận đề xuất cho yêu cầu này.");
            return;
          }
          const created = await createClass.mutateAsync({
            data: {
              yeuCauId: yc.apiId,
              giaSuId,
              loaiTao: LoaiTaoLop.CHINH_THUC,
              hocPhiMoiBuoi: hocPhiSo,
              thuLaoMoiBuoi: thuLaoSo,
              hinhThuc: hinhThuc === "ONLINE" ? HinhThucHoc.ONLINE : HinhThucHoc.TAI_NHA,
              ...(hinhThuc === "ONLINE" ? { urlHocOnline: diaDiem.trim() } : { diaDiem: diaDiem.trim() }),
              soBuoiMoiTuan: thu.length,
              thoiLuongPhut: thoiLuongHopLe as CreateClassDtoThoiLuongPhut,
              ngayBatDau: ngayBd,
              mucTieu: mucTieu.trim(),
            },
          });
          classId = created.lopHoc.id;
          classCode = created.lopHoc.ma;
        }

        await replaceSchedules.mutateAsync({
          id: classId,
          data: {
            hieuLucTuNgay: ngayBd,
            lichHoc: thu.map((t) => ({ thu: t, gioBatDau: gioBd, gioKetThuc: gioKt })),
          },
        });

        await generateSessions.mutateAsync({
          id: classId,
          data: { tuNgay: ngayBd, soTuan: 4 },
        });

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getClassesFindAllQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getClassesFindOneQueryKey(classId) }),
          queryClient.invalidateQueries({ queryKey: getClassSchedulesFindSchedulesQueryKey(classId) }),
          queryClient.invalidateQueries({ queryKey: getSessionsFindAllQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getReportsGetDashboardQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getRequestsFindAllQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getRequestsFindOneQueryKey(yc.apiId) }),
        ]);

        if (classCode) router.push(`/dieu-phoi/lop/${classCode}`);
      } catch (error) {
        const conflict = extractScheduleConflict(error);
        if (conflict) {
          saveApiConflictContext({
            conflict,
            sourceLabel: `Tạo lớp & sinh buổi cho yêu cầu ${yc.ma}`,
            backHref: `/dieu-phoi/yeu-cau/${yc.ma}/tao-lop`,
            backLabel: `Về màn tạo lớp ${yc.ma}`,
            lopMa: lopDaTao?.ma,
            giaSuTen: apiTutors[0]?.hoTen ?? gs?.ten,
          });
          setLoiChung(`Trùng lịch: ${formatScheduleConflictMessage(conflict)}`);
          router.push("/dieu-phoi/lich-hoc/trung-lich");
        } else {
          setLoiChung(extractApiError(error, "Không thể tạo lớp hoặc lưu lịch học.").message);
        }
      }
      return;
    }

    const r = taoLopChinhThuc(
      yc,
      { ten, mucTieu, giaSuId: hocThu?.giaSuId ?? "", ngayBatDau: ngayBd, thoiLuongPhut: thoiLuongHopLe, thu, gioBd, hinhThuc, diaDiem, hocPhiBuoi: hocPhiSo, thuLaoBuoi: thuLaoSo, quyTacPhieu: "Chỉ tính buổi đã xác nhận.", hanThanhToan: ngayBd, buoiHocThu: lopDaTao?.buoiHocThu ?? "" },
      by,
    );
    if (!r.ok) setLoiChung(r.error === "DA_CO_LOP" ? `Yêu cầu này đã có lớp ${r.lop.ma}.` : "Cần ghi nhận kết quả học thử đạt trước khi tạo lớp.");
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">Tạo lớp từ {yc.ma}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {hocThu && <Chip tone="success">{hocThu.ma} {hocThu.ketQua?.ketQua === "DAT" ? "hoàn thành" : "chưa có kết quả"}</Chip>}
          {daDatHocThu && <Chip tone="info">Gia đình đồng ý tiếp tục</Chip>}
        </div>
      </div>

      <QuyTrinhStepper step={khoa ? 4 : buocHienTai(yc.trangThai)} />

      {khoa && lopDaTao && (
        <Notice tone="success" small title={`Đã tạo lớp ${lopDaTao.ma} thành công`}>
          Lịch định kỳ từ {ngayVN(lopDaTao.ngayBatDau)} đã được lưu. Gia đình và gia sư sẽ thấy lớp trong cổng riêng.
        </Notice>
      )}
      {chuaDat && (
        <Notice tone="warning" small title="Chưa thể tạo lớp">
          Cần ghi nhận kết quả học thử <b>Đạt</b> trước.{" "}
          <Link href={`/dieu-phoi/yeu-cau/${yc.ma}/hoc-thu`} className="font-semibold underline">Mở màn học thử</Link>
        </Notice>
      )}
      {loiChung && <Notice tone="error" small>{loiChung}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <fieldset disabled={khoa} className="flex min-w-0 flex-col gap-5">
          <Card title="Thông tin lớp">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Mã lớp" value={maLop} readOnly />
              <Field label="Tên lớp *" value={ten} error={loi.ten} onChange={(e) => setTen(e.target.value)} />
              <Field label="Học viên" value={hocVienText} readOnly />
              <Field label="Phụ huynh" value={phuHuynhText} readOnly />
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-[#172b4d]">
                {tutorName ? `${tutorName}${tutorMa ? ` · ${tutorMa}` : ""}` : "Chưa chọn gia sư"}
              </p>
              <p className="text-xs text-[#52677d]">Gia sư {gs?.mon[0] ?? yc.mon} · Đã xác minh</p>
            </div>
            <Field label="Mục tiêu *" value={mucTieu} error={loi.mucTieu} onChange={(e) => setMucTieu(e.target.value)} />
          </Card>

          <Card title="Lịch học định kỳ">
            {lichMongMuonText && (
              <p className="text-xs text-[#52677d]">
                Lịch mong muốn của phụ huynh: <span className="font-medium text-[#172b4d]">{lichMongMuonText}</span>
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Ngày bắt đầu *" type="date" value={ngayBd} error={loi.ngayBd} onChange={(e) => setNgayBd(e.target.value)} />
              <SelectField variant="auth" label="Thời lượng / buổi" value={String(thoiLuongHopLe)} onChange={(e) => setThoiLuong(Number(e.target.value))}>
                {THOI_LUONG_OPTIONS.map((p) => <option key={p} value={p}>{p} phút</option>)}
              </SelectField>
              <div className="flex flex-col gap-1.5">
                <p id="thu-label" className="text-xs leading-[18px] text-[#52677d]">Ngày trong tuần *</p>
                <div role="group" aria-labelledby="thu-label" className={cn("flex flex-wrap gap-x-4 gap-y-2 rounded-lg border px-3 py-2.5", loi.thu ? "border-[1.5px] border-[#b81c1c]" : "border-[#dce4eb]")}>
                  {CAC_THU.map((t) => (
                    <label key={t} className="flex cursor-pointer items-center gap-1.5 text-xs text-[#33465c]">
                      <input
                        type="checkbox"
                        className="size-4 accent-[#116f7c]"
                        checked={thu.includes(t)}
                        onChange={(e) => setThu((cur) => (e.target.checked ? [...cur, t] : cur.filter((x) => x !== t)))}
                      />
                      {t === 7 ? "CN" : `Thứ ${t + 1}`}
                    </label>
                  ))}
                </div>
                {loi.thu && <p role="alert" className="text-xs text-[#b81c1c]">{loi.thu}</p>}
              </div>
              <Field label="Giờ bắt đầu *" type="time" value={gioBd} error={loi.gioBd} hint={`Khung giờ: ${gioBd}–${gioKt}`} onChange={(e) => setGioBd(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField variant="auth" label="Hình thức" value={hinhThuc} onChange={(e) => doiHinhThuc(e.target.value as "TAI_NHA" | "ONLINE")}>
                <option value="TAI_NHA">Gia sư 1:1 tại nhà</option>
                <option value="ONLINE">Trực tuyến</option>
              </SelectField>
              <Field label="Địa điểm *" value={diaDiem} error={loi.diaDiem} onChange={(e) => setDiaDiem(e.target.value)} />
            </div>
          </Card>

          <Card title="Học phí & thù lao">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Học phí gia đình / buổi (₫) *" inputMode="numeric" value={hocPhi} error={loi.hocPhi} hint={hocPhiSo > 0 ? `${formatTien(hocPhiSo)} / ${thoiLuongHopLe} phút` : undefined} onChange={(e) => setHocPhi(e.target.value.replace(/[^\d]/g, ""))} />
              <Field label="Thù lao gia sư / buổi (₫) *" inputMode="numeric" value={thuLao} error={loi.thuLao} hint={Number(thuLao) > 0 ? `${formatTien(Number(thuLao))} / ${thoiLuongHopLe} phút` : undefined} onChange={(e) => setThuLao(e.target.value.replace(/[^\d]/g, ""))} />
            </div>
          </Card>
        </fieldset>

        <aside className="flex flex-col gap-5">
          <Card title="Thông tin đã xác nhận">
            <dl className="flex flex-col gap-4">
              <Dong nhan="Gia đình / gia sư" giaTri={`${yc.phuHuynh} / ${tutorName || "—"}`} />
              <Dong nhan="Môn học" giaTri={`${yc.mon} ${formatKhoiLop(yc.lop)} · ${thu.length} buổi / tuần`} />
              <Dong
                nhan={`Tạm tính tháng ${thangBd ?? "—"}`}
                giaTri={soBuoi > 0 && hocPhiSo > 0 ? `${soBuoi} buổi × ${formatTien(hocPhiSo)} = ${formatTien(soBuoi * hocPhiSo)}` : "Chọn ngày bắt đầu và lịch để tính"}
              />
            </dl>
            <ul className="flex flex-col gap-2 border-t border-[#eaf0f5] pt-4 text-xs text-[#33465c]">
              <Tick on={(!!hocThu?.giaDinhXacNhanLuc && !!hocThu?.giaSuNhanLuc) || khoa}>Hai bên đã đồng ý lịch học</Tick>
              <Tick on={daDatHocThu || khoa}>Đã xác nhận học phí và thù lao</Tick>
              <Tick on>Không thu phí buổi chưa xác nhận</Tick>
            </ul>
            {khoa && lopDaTao ? (
              <div className="flex flex-col gap-3">
                <Button disabled><Check className="mr-1.5 h-4 w-4" aria-hidden /> Thông tin đã lưu</Button>
                <Link href={`/dieu-phoi/lop/${lopDaTao.ma}`} className={cn(buttonClasses("outline"), "justify-center")}>Xem lớp {lopDaTao.ma}</Link>
              </div>
            ) : (
              <Button onClick={luu} disabled={chuaDat}>Tạo lớp chính thức</Button>
            )}
            {hocThu && !khoa && (
              <Link href={`/dieu-phoi/yeu-cau/${yc.ma}/hoc-thu`} className="text-xs text-[#116f7c] hover:underline">Quay lại màn học thử</Link>
            )}
          </Card>
          <p className="text-xs text-[#52677d]">Yêu cầu: {TRANG_THAI_YEU_CAU_LABEL[yc.trangThai]} · Bắt đầu {ngayBd ? ngayVN(ngayBd) : "—"}</p>
        </aside>
      </div>
    </div>
  );
}

function Tick({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <input type="checkbox" checked={on} readOnly disabled className="size-4 accent-[#116f7c]" aria-label={String(children)} />
      {children}
    </li>
  );
}
