"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  KetQuaHocThu,
  TrangThaiBuoiHoc,
  TrangThaiLopHoc,
} from "@/api/generated/model";
import {
  getClassesFindAllQueryKey,
  getClassesFindOneQueryKey,
  useClassesSubmitTrialFeedback,
} from "@/api/generated/peasyApi";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { TextareaField } from "@/components/ui/field";
import { Card, Dong, Fact, KhongTimThay } from "@/components/lop/ui";
import { QuyTrinhStepper } from "@/components/yeu-cau/quy-trinh-stepper";
import { extractApiError } from "@/lib/api-error";
import { DANH_SACH_GIA_SU } from "@/lib/yeu-cau/tutors";
import { buocHienTai, gopKhungGio, tenDieuPhoiVien } from "@/lib/yeu-cau/data";
import { useRequestDetailByMa } from "@/lib/yeu-cau/api";
import { TAI_KHOAN_GIA_DINH, fmtIsoDate, useStoreReady, type YeuCauRecord } from "@/lib/yeu-cau/store";
import { splitIsoDateTimeVN, useClassForRequest, type HocThuApiRecord } from "@/lib/lop/api";
import { THU_LABEL, formatTien, khungGio, ngayVN, thuCuaNgay, type HocThuRecord } from "@/lib/lop/data";
import { giaDinhDeNghiDoiLich, giaDinhXacNhanHocThu } from "@/lib/lop/store";
import { isMockingEnabled } from "@/mocks/init";

const SDT_TRUNG_TAM = "028 3822 0123";

const thuNgayGio = (h: HocThuRecord) => `${THU_LABEL[thuCuaNgay(h.ngay)]}, ${ngayVN(h.ngay)} · ${khungGio(h.gioBd, h.gioKt)}`;

/** Gia đình · Xác nhận học thử (route /gia-dinh/yeu-cau/[ma]/hoc-thu). Chỉ phụ huynh sở hữu yêu cầu mới xem được. */
export function XacNhanHocThuTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const { record: yc, isLoading: ycLoading } = useRequestDetailByMa(ma, { isStaff: false });
  const { hocThu, isLoading: htLoading } = useClassForRequest(ma, yc?.apiId);
  if (isMockingEnabled && !ready) return null;
  if (!isMockingEnabled && (ycLoading || htLoading)) {
    return (
      <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải thông tin buổi học thử...
      </div>
    );
  }
  if (!yc) {
    return (
      <KhongTimThay
        tieuDe={`Không tìm thấy yêu cầu ${ma}`}
        moTa="Yêu cầu không tồn tại."
        href="/gia-dinh/yeu-cau"
        nhanLienKet="Về danh sách yêu cầu"
      />
    );
  }
  if (!hocThu) {
    return (
      <KhongTimThay
        tieuDe="Trung tâm đang xếp lịch học thử"
        moTa={`Khi điều phối viên chốt lịch, thông tin buổi học thử sẽ hiển thị tại đây. Cần hỗ trợ gọi ${SDT_TRUNG_TAM}.`}
        href={`/gia-dinh/yeu-cau/${yc.ma}`}
        nhanLienKet="Về yêu cầu của tôi"
      />
    );
  }
  return (
    <NoiDung
      key={`${yc.ma}-${hocThu.classApiId ?? hocThu.ma}-${hocThu.phanHoiPhuHuynh?.thoiDiem ?? "none"}`}
      yc={yc}
      hocThu={hocThu}
      demo={isMockingEnabled && yc.phuHuynhMa !== TAI_KHOAN_GIA_DINH.ma}
    />
  );
}

function NoiDung({ yc, hocThu, demo }: { yc: YeuCauRecord; hocThu: HocThuApiRecord; demo: boolean }) {
  const queryClient = useQueryClient();
  const submitFeedback = useClassesSubmitTrialFeedback();
  const gs = isMockingEnabled ? DANH_SACH_GIA_SU.find((g) => g.id === hocThu.giaSuId) : undefined;
  const tutorName = hocThu.giaSuTen ?? gs?.ten ?? "Gia sư";
  const [mo, setMo] = useState(false);
  const [lyDo, setLyDo] = useState("");
  const [loi, setLoi] = useState("");

  const phanHoiHienTai = hocThu.phanHoiPhuHuynh ?? null;
  const [ketQuaChon, setKetQuaChon] = useState<KetQuaHocThu>(
    phanHoiHienTai?.ketQua ?? KetQuaHocThu.DAT,
  );
  const [ghiChuDat, setGhiChuDat] = useState(phanHoiHienTai?.ghiChu ?? "");
  const [lyDoKhongDat, setLyDoKhongDat] = useState(phanHoiHienTai?.lyDo ?? "");
  const [loiPhanHoi, setLoiPhanHoi] = useState("");
  const [daGuiPhanHoi, setDaGuiPhanHoi] = useState(false);

  const coTheGuiPhanHoi =
    !isMockingEnabled &&
    !!hocThu.classApiId &&
    hocThu.lopTrangThai === TrangThaiLopHoc.HOC_THU &&
    hocThu.buoiTrangThai === TrangThaiBuoiHoc.DA_DIEN_RA &&
    !hocThu.buoiKetQuaHocThu;

  const thoiDiemPhanHoi = phanHoiHienTai
    ? (() => {
        const dt = splitIsoDateTimeVN(phanHoiHienTai.thoiDiem);
        return dt.ngay ? `${ngayVN(dt.ngay)} · ${dt.gio}` : "";
      })()
    : "";

  const guiPhanHoi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hocThu.classApiId) return;
    setLoiPhanHoi("");
    setDaGuiPhanHoi(false);

    const laDat = ketQuaChon === KetQuaHocThu.DAT;
    const lyDoClean = lyDoKhongDat.trim();
    const ghiChuClean = ghiChuDat.trim();

    if (!laDat && !lyDoClean) {
      setLoiPhanHoi("Nhập lý do chưa phù hợp (1–500 ký tự).");
      return;
    }

    try {
      await submitFeedback.mutateAsync({
        id: hocThu.classApiId,
        data: laDat
          ? {
              ketQua: KetQuaHocThu.DAT,
              ...(ghiChuClean ? { ghiChu: ghiChuClean } : {}),
            }
          : {
              ketQua: KetQuaHocThu.KHONG_DAT,
              lyDo: lyDoClean,
            },
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getClassesFindOneQueryKey(hocThu.classApiId),
        }),
        queryClient.invalidateQueries({ queryKey: getClassesFindAllQueryKey() }),
      ]);
      setDaGuiPhanHoi(true);
    } catch (error) {
      setLoiPhanHoi(extractApiError(error, "Không gửi được phản hồi học thử.").message);
    }
  };
  const dongModal = () => {
    setMo(false);
    setLyDo("");
    setLoi("");
  };
  const daXacNhan = !!hocThu.giaDinhXacNhanLuc;
  const choDoiLich = !!hocThu.deNghiDoiLich;
  const hocVienTen = yc.hocVien.split(" ").slice(-1)[0];
  const form = yc.form;
  const lichDuKien = form?.khungGio.length ? `${gopKhungGio(form.khungGio)}${form.batDau ? ` từ ${fmtIsoDate(form.batDau)}` : ""}` : null;

  const buoc = [
    { ten: "Nhắc lịch trước 24 giờ", mota: "Gia đình và gia sư nhận tin nhắn thông tin buổi học." },
    { ten: "Học thử và đánh giá", mota: `Gia sư gửi nhận xét về nền tảng của ${hocVienTen}.` },
    { ten: "Gia đình xác nhận phù hợp", mota: "Thống nhất mục tiêu, học phí và lịch học." },
    { ten: "Trung tâm mở lớp", mota: "Lớp và lịch định kỳ hiển thị trong cổng gia đình." },
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {demo && (
        <Notice tone="info" small title="Chế độ demo">
          Bạn đang xem màn gia đình của {yc.phuHuynh} ({yc.phuHuynhMa}). Khi nối BE, chỉ phụ huynh sở hữu yêu cầu mới thấy màn này.
        </Notice>
      )}
      <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">
        {!isMockingEnabled
          ? `Lịch học thử cho ${hocVienTen}`
          : daXacNhan
            ? `Đã chốt lịch học thử cho ${hocVienTen}`
            : `Xác nhận lịch học thử cho ${hocVienTen}`}
      </h1>

      {choDoiLich ? (
        <Notice tone="warning" small title="Đã gửi đề nghị đổi lịch">
          Trung tâm sẽ liên hệ để chốt lịch mới. Lý do của bạn: {hocThu.deNghiDoiLich}
        </Notice>
      ) : daXacNhan ? (
        <Notice tone="success" small title="Đã xác nhận lịch học thử">
          {thuNgayGio(hocThu)}. Trung tâm đã thông báo lịch cho gia sư {tutorName}.
        </Notice>
      ) : (
        <Notice tone="brand" small title="Trung tâm đã xếp lịch học thử">
          {isMockingEnabled
            ? "Vui lòng xác nhận lịch bên dưới hoặc đề nghị đổi lịch nếu chưa phù hợp."
            : `${thuNgayGio(hocThu)}. Nếu cần đổi lịch, liên hệ trung tâm qua số ${SDT_TRUNG_TAM}.`}
        </Notice>
      )}

      <QuyTrinhStepper step={buocHienTai("DANG_HOC_THU")} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Gia sư gia đình đã chọn">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-[#172b4d]">{tutorName}</p>
              <p className="text-xs text-[#52677d]">
                {hocThu.giaSuMa ? `${hocThu.giaSuMa} · ` : ""}Gia sư {gs?.mon[0] ?? yc.mon} · Đã xác minh
              </p>
            </div>
            {gs && (
              <dl className="flex flex-col gap-4">
                <Dong nhan="Học vấn" giaTri={gs.bangCap} />
                <Dong nhan="Kinh nghiệm & đánh giá" giaTri={`${gs.kinhNghiemNam} năm · ${gs.diemDanhGia.toString().replace(".", ",")} / 5 từ ${gs.soDanhGia} gia đình`} />
              </dl>
            )}
          </Card>

          <Card title="Chi tiết buổi học thử">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Fact label="Ngày / giờ" value={thuNgayGio(hocThu)} />
              <Fact label="Học viên / môn" value={`${yc.hocVien} · ${yc.mon} lớp ${yc.lop}`} />
            </dl>
            <dl className="flex flex-col gap-4">
              <Dong nhan="Địa điểm" giaTri={hocThu.diaDiem} />
              <Dong nhan="Phí buổi học thử" giaTri={`${formatTien(hocThu.phi)} / buổi · Đã thống nhất`} />
              {hocThu.noiDung && <Dong nhan="Nội dung" giaTri={hocThu.noiDung} />}
            </dl>
            {isMockingEnabled && (
              <div className="flex flex-wrap gap-3">
                <Button disabled={daXacNhan} onClick={() => giaDinhXacNhanHocThu(yc.ma)}>
                  {daXacNhan ? <><Check className="mr-1.5 h-4 w-4" aria-hidden /> Gia đình đã xác nhận</> : "Xác nhận lịch học thử"}
                </Button>
                <Button variant="outline" onClick={() => setMo(true)}>Đề nghị đổi lịch</Button>
              </div>
            )}
          </Card>

          {coTheGuiPhanHoi && (
            <Card title="Phản hồi sau buổi học thử">
              {phanHoiHienTai && (
                <Notice
                  tone={phanHoiHienTai.ketQua === KetQuaHocThu.DAT ? "success" : "warning"}
                  small
                  title={
                    phanHoiHienTai.ketQua === KetQuaHocThu.DAT
                      ? "Đã gửi phản hồi: Đồng ý học tiếp"
                      : "Đã gửi phản hồi: Chưa phù hợp, muốn đổi gia sư"
                  }
                >
                  {phanHoiHienTai.ketQua === KetQuaHocThu.DAT
                    ? (phanHoiHienTai.ghiChu ?? "Đang chờ điều phối xác nhận mở lớp chính thức.")
                    : (phanHoiHienTai.lyDo ?? "Đang chờ điều phối xác nhận để tìm gia sư khác.")}
                  {thoiDiemPhanHoi ? ` (${thoiDiemPhanHoi})` : ""}
                </Notice>
              )}
              <form className="flex flex-col gap-4" onSubmit={guiPhanHoi}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Kết quả buổi học thử">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={ketQuaChon === KetQuaHocThu.DAT}
                    onClick={() => {
                      setKetQuaChon(KetQuaHocThu.DAT);
                      setLoiPhanHoi("");
                      setDaGuiPhanHoi(false);
                    }}
                    className={`rounded-[10px] border px-4 py-3 text-left text-sm font-semibold transition cursor-pointer ${
                      ketQuaChon === KetQuaHocThu.DAT
                        ? "border-[#116f7c] bg-[#eaf6f8] text-[#116f7c]"
                        : "border-[#dce4eb] bg-white text-[#172b4d] hover:border-[#9eb1c4]"
                    }`}
                  >
                    Đồng ý học tiếp
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={ketQuaChon === KetQuaHocThu.KHONG_DAT}
                    onClick={() => {
                      setKetQuaChon(KetQuaHocThu.KHONG_DAT);
                      setLoiPhanHoi("");
                      setDaGuiPhanHoi(false);
                    }}
                    className={`rounded-[10px] border px-4 py-3 text-left text-sm font-semibold transition cursor-pointer ${
                      ketQuaChon === KetQuaHocThu.KHONG_DAT
                        ? "border-[#b45309] bg-[#fef7ec] text-[#92400e]"
                        : "border-[#dce4eb] bg-white text-[#172b4d] hover:border-[#9eb1c4]"
                    }`}
                  >
                    Chưa phù hợp, muốn đổi gia sư
                  </button>
                </div>

                {ketQuaChon === KetQuaHocThu.DAT ? (
                  <TextareaField
                    variant="auth"
                    label="Ghi chú (không bắt buộc)"
                    rows={3}
                    maxLength={500}
                    placeholder="Lịch học mong muốn hoặc lưu ý thêm cho trung tâm"
                    value={ghiChuDat}
                    error={loiPhanHoi}
                    onChange={(e) => {
                      setGhiChuDat(e.target.value);
                      setLoiPhanHoi("");
                      setDaGuiPhanHoi(false);
                    }}
                  />
                ) : (
                  <TextareaField
                    variant="auth"
                    label="Lý do chưa phù hợp *"
                    rows={3}
                    maxLength={500}
                    placeholder="Ví dụ: Chưa hợp phong cách giảng dạy, cần gia sư có kinh nghiệm ôn thi"
                    value={lyDoKhongDat}
                    error={loiPhanHoi}
                    onChange={(e) => {
                      setLyDoKhongDat(e.target.value);
                      setLoiPhanHoi("");
                      setDaGuiPhanHoi(false);
                    }}
                  />
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" isLoading={submitFeedback.isPending}>
                    {phanHoiHienTai ? "Cập nhật phản hồi" : "Gửi phản hồi"}
                  </Button>
                  {daGuiPhanHoi && (
                    <span role="status" className="flex items-center gap-1 text-xs text-[#166534]">
                      <Check className="h-3.5 w-3.5" aria-hidden /> Đã gửi phản hồi tới điều phối
                    </span>
                  )}
                </div>
              </form>
            </Card>
          )}

          <Card title="Gia đình cần chuẩn bị gì?">
            <div className="flex flex-col gap-3 text-sm leading-6 text-[#33465c]">
              <p>Chuẩn bị sách {yc.mon} {yc.lop}, vở ghi và bài kiểm tra gần nhất. Dành một góc học yên tĩnh tại nhà để {hocVienTen} tập trung và trao đổi với gia sư.</p>
              <p>Sau buổi học, trung tâm sẽ hỏi ý kiến gia đình trước khi mở lớp.{lichDuKien ? ` Lịch dự kiến: ${lichDuKien}.` : ""}</p>
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Các bước tiếp theo">
            <ul className="flex flex-col gap-3 text-sm">
              {buoc.map((b) => (
                <li key={b.ten} className="flex gap-2">
                  <Circle className="mt-1 h-3.5 w-3.5 shrink-0 text-[#8594a8]" aria-hidden />
                  <div>
                    <p className="text-[#33465c]">{b.ten}</p>
                    <p className="text-xs text-[#52677d]">{b.mota}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Luôn có người hỗ trợ">
            <dl className="flex flex-col gap-4">
              <Dong nhan="Điều phối viên" giaTri={tenDieuPhoiVien(yc.phuTrach)} />
              <Dong nhan="Điện thoại trung tâm" giaTri={SDT_TRUNG_TAM} />
            </dl>
            <p className="text-sm leading-6 text-[#33465c]">Liên hệ trước buổi học nếu cần đổi lịch hoặc bổ sung nhu cầu.</p>
          </Card>
        </aside>
      </div>

      <div>
        <Link href={`/gia-dinh/yeu-cau/${yc.ma}`} className={buttonClasses("outline")}>Về yêu cầu {yc.ma}</Link>
      </div>

      {isMockingEnabled && mo && (
        <Modal title="Đề nghị đổi lịch học thử" onClose={dongModal}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!lyDo.trim()) return setLoi("Cho trung tâm biết thời gian bạn mong muốn hoặc lý do đổi lịch.");
              // → BE: gửi đề nghị đổi lịch tới điều phối viên phụ trách (kèm thông báo)
              giaDinhDeNghiDoiLich(yc.ma, lyDo);
              dongModal();
            }}
          >
            <TextareaField variant="dialog" label="Thời gian mong muốn / lý do *" rows={3} maxLength={500} value={lyDo} error={loi} onChange={(e) => { setLyDo(e.target.value); setLoi(""); }} />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={dongModal}>Hủy</Button>
              <Button type="submit">Gửi đề nghị</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
