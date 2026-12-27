"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import { Card, Chip, KhongTimThay } from "@/components/lop/ui";
import {
  TRUNG_LICH_MINH_HOA,
  goiYTrong,
  gioTuPhut,
  khungGio,
  laNgayHopLe,
  phutTuGio,
  thuNgayVN,
  timXungDot,
  THU_LABEL,
  thuCuaNgay,
  type BuoiDeXuat,
  type TrungLichCtx,
  type XungDot,
  buoiDoiChieu,
} from "@/lib/lop/data";
import {
  clearApiConflictContext,
  readApiConflictContext,
  splitIsoDateTimeVN,
  type ApiConflictContext,
} from "@/lib/lop/api";
import { huyTrungLich, kiemTraVaLuuDeXuat, useLopState, useTrungLich } from "@/lib/lop/store";
import { useStoreReady } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const inputCls = (loi: boolean) =>
  cn(
    "w-full rounded-lg bg-white px-3 py-2.5 text-sm leading-[22px] text-[#172b4d]",
    loi ? "border-[1.5px] border-[#b81c1c]" : "border border-[#bac7d6]",
  );

/** Trục thời gian: lịch có sẵn, phần giao nhau và lịch đề xuất. */
function DongThoiGian({ xd, de }: { xd: XungDot; de: BuoiDeXuat }) {
  const s = phutTuGio(xd.buoi.gioBd);
  const e = phutTuGio(xd.buoi.gioKt);
  const bd = phutTuGio(de.gioBd);
  const kt = phutTuGio(de.gioKt);
  const lo = Math.floor(Math.min(s, bd) / 30) * 30;
  const hi = Math.ceil(Math.max(e, kt) / 30) * 30;
  const pos = (p: number) => ((p - lo) / (hi - lo)) * 100;
  const bar = (tu: number, den: number) => ({ left: `${pos(tu)}%`, width: `${pos(den) - pos(tu)}%` });

  // Nhãn trục: các mốc khác nhau, bỏ nhãn quá sát nhãn trước.
  const moc = Array.from(new Set([s, bd, e, kt, xd.tuPhut, xd.denPhut])).sort((a, b) => a - b);
  const nhan: number[] = [];
  for (const m of moc) if (nhan.length === 0 || pos(m) - pos(nhan[nhan.length - 1]) >= 9) nhan.push(m);

  return (
    <div
      role="img"
      aria-label={`Lịch có sẵn ${khungGio(xd.buoi.gioBd, xd.buoi.gioKt)} chồng ${xd.phutTrung} phút với lịch đề xuất ${khungGio(de.gioBd, de.gioKt)}`}
      className="flex flex-col gap-2 rounded-[8px] bg-[#f5f8fa] px-4 py-4"
    >
      <div className="relative h-5 text-xs text-[#52677d]" aria-hidden>
        {nhan.map((m) => (
          <span key={m} className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full" style={{ left: `${pos(m)}%` }}>
            {gioTuPhut(m)}
          </span>
        ))}
      </div>
      <div className="relative h-8" aria-hidden>
        <div
          className="absolute inset-y-0 flex items-center gap-1.5 rounded-[6px] border-2 border-[#c93b3b] bg-[#fdeeee] px-2 text-xs font-semibold text-[#9f2424]"
          style={bar(s, e)}
        >
          <span className="truncate font-mono">{xd.lopMa}</span>
          <span className="truncate tabular-nums">{khungGio(xd.buoi.gioBd, xd.buoi.gioKt)}</span>
        </div>
      </div>
      <div className="relative h-7" aria-hidden>
        <div
          className="absolute inset-y-0 flex items-center whitespace-nowrap rounded-[6px] bg-[#c93b3b] px-2 text-[11px] font-semibold text-white"
          style={bar(xd.tuPhut, xd.denPhut)}
        >
          <span className="truncate tabular-nums">
            Trùng {xd.phutTrung} phút · {khungGio(gioTuPhut(xd.tuPhut), gioTuPhut(xd.denPhut))}
          </span>
        </div>
      </div>
      <div className="relative h-8" aria-hidden>
        <div
          className="absolute inset-y-0 flex items-center gap-1.5 rounded-[6px] border-2 border-[#c93b3b] bg-[#fdeeee] px-2 text-xs font-semibold text-[#9f2424]"
          style={bar(bd, kt)}
        >
          <span className="truncate font-mono">{de.lopMa}</span>
          <span className="truncate tabular-nums">{khungGio(de.gioBd, de.gioKt)}</span>
        </div>
      </div>
    </div>
  );
}

function ManHinh({ ctx, minhHoa, onBack }: { ctx: TrungLichCtx; minhHoa: boolean; onBack: () => void }) {
  const router = useRouter();
  const { buoi, lop } = useLopState();
  const [daKiem, setDaKiem] = useState<BuoiDeXuat>(ctx.pending[ctx.index]);
  const [ngay, setNgay] = useState(daKiem.ngay);
  const [gioBd, setGioBd] = useState(daKiem.gioBd);
  const [gioKt, setGioKt] = useState(daKiem.gioKt);
  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState<{ tone: "success" | "warning"; text: string } | null>(null);

  // Đối chiếu với buổi đã lưu VÀ các buổi khác trong cùng lô đang sinh (chưa lưu).
  const doiChieu = buoiDoiChieu(ctx.pending, ctx.index, buoi);
  const xd = timXungDot(daKiem, ctx, doiChieu, lop);
  const trongLo = !!xd && !buoi.some((b) => b.ma === xd.buoi.ma);
  const goiY = xd ? goiYTrong(daKiem, xd) : null;
  const vi = xd?.vi === "GIA_SU" ? `Gia sư ${ctx.giaSuTen} (${ctx.giaSuMa})` : `Học viên ${ctx.hocVienTen} (${ctx.hocVienMa})`;
  const soBuoiConLai = ctx.pending.length;

  const kiemTra = () => {
    setThongBao(null);
    if (!laNgayHopLe(ngay)) return setLoi("Chọn ngày học hợp lệ.");
    if (Number.isNaN(phutTuGio(gioBd)) || Number.isNaN(phutTuGio(gioKt))) return setLoi("Nhập đủ giờ bắt đầu và giờ kết thúc.");
    if (phutTuGio(gioKt) <= phutTuGio(gioBd)) return setLoi("Giờ kết thúc phải sau giờ bắt đầu.");
    setLoi("");
    const daSua: BuoiDeXuat = { ...daKiem, ngay, gioBd, gioKt };

    if (minhHoa) {
      // Chế độ minh hoạ: chỉ kiểm tra cục bộ, không ghi dữ liệu.
      const con = timXungDot(daSua, ctx, doiChieu, lop);
      setDaKiem(daSua);
      if (!con) setThongBao({ tone: "success", text: "Không còn trùng lịch. (Dữ liệu minh hoạ — không có gì được lưu.)" });
      return;
    }
    // → BE: PATCH/POST buổi học; 409 + bản ghi trùng nếu vẫn trùng giờ
    const r = kiemTraVaLuuDeXuat(daSua);
    if (r.ok) {
      router.push(`/dieu-phoi/lop/${r.lopMa}`);
    } else if (r.reason === "VAN_TRUNG") {
      // ctx trong store đã được cập nhật → `key` ở component cha dựng lại màn với buổi trùng kế tiếp.
    } else {
      setLoi("Không còn lịch nào đang chờ xử lý. Hãy sinh buổi lại từ trang chi tiết lớp.");
    }
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <Button variant="ghost" size="sm" className="w-fit px-0 text-[#52677d] hover:bg-transparent hover:text-[#116f7c]" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại
      </Button>

      <PageHeader
        title="Trùng lịch, không thể lưu"
        badge={
          <StatusBadge
            tone={xd ? "danger" : "success"}
            label={xd ? "Xung đột lịch học" : "Không còn xung đột"}
          />
        }
      />

      {xd ? (
        <div role="alert" className="flex flex-col gap-1 rounded-[8px] bg-[#fdeeee] px-5 py-4 text-sm leading-[22px] text-[#9f2424]">
          <p className="font-semibold">
            Khung giờ trùng từ {gioTuPhut(xd.tuPhut)} đến {gioTuPhut(xd.denPhut)} ({xd.phutTrung} phút)
          </p>
          <p>
            {trongLo
              ? `Buổi ${daKiem.so} chồng ${xd.phutTrung} phút với buổi ${xd.buoi.so} (${khungGio(xd.buoi.gioBd, xd.buoi.gioKt)}) trong cùng lô đang sinh của ${xd.lopMa} — hai buổi của cùng một lớp không được trùng giờ.`
              : `${vi} đã có lớp ${xd.lopMa} (${THU_LABEL[thuCuaNgay(xd.buoi.ngay)]} ${khungGio(xd.buoi.gioBd, xd.buoi.gioKt)}), chồng ${xd.phutTrung} phút với lịch đề xuất ${daKiem.lopMa} (${khungGio(daKiem.gioBd, daKiem.gioKt)}).`}
          </p>
        </div>
      ) : (
        <Notice tone="success" title="Không còn trùng lịch">Lịch đề xuất không chồng giờ với lịch đã có.</Notice>
      )}

      {ctx.pending.length > 1 && (
        <p className="text-xs text-[#52677d]">
          Lô đang sinh có {soBuoiConLai} buổi — chưa lưu buổi nào cho đến khi xử lý hết các buổi trùng. Đang xử lý buổi {ctx.pending[ctx.index].so} · {thuNgayVN(ctx.pending[ctx.index].ngay)}.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Hai lịch đang chồng nhau">
            {xd ? (
              <>
                <div className="overflow-x-auto rounded-[8px] border border-[#dce4eb]">
                  <table className="w-full min-w-[480px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#eaf0f5] text-left text-[#172b4d]">
                        <th className="px-4 py-3.5 font-semibold">Bản ghi</th>
                        <th className="px-4 py-3.5 font-semibold">Thời gian · {thuNgayVN(daKiem.ngay)}</th>
                        <th className="px-4 py-3.5 font-semibold">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="text-[#33465c]">
                      <tr className="bg-white">
                        <td className="px-4 py-4 font-semibold text-[#172b4d]">{trongLo ? `${xd.lopMa} · Buổi ${xd.buoi.so} cùng lô (chưa lưu)` : `${xd.lopMa} · Lịch có sẵn`}</td>
                        <td className="px-4 py-4">{khungGio(xd.buoi.gioBd, xd.buoi.gioKt)}</td>
                        <td className="px-4 py-4">Giữ nguyên</td>
                      </tr>
                      <tr className="border-t border-[#eaf0f5] bg-[#f9fbfc]">
                        <td className="px-4 py-4 font-semibold text-[#172b4d]">{daKiem.lopMa} · Đề xuất</td>
                        <td className="px-4 py-4">{khungGio(daKiem.gioBd, daKiem.gioKt)}</td>
                        <td className="px-4 py-4">Không thể lưu</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <DongThoiGian xd={xd} de={daKiem} />
              </>
            ) : (
              <p className="text-sm text-[#52677d]">Không có lịch nào chồng với đề xuất {khungGio(daKiem.gioBd, daKiem.gioKt)}.</p>
            )}
          </Card>

          <Card title="Quy tắc xác định chồng giờ">
            <p className="text-sm font-semibold leading-[22px] text-[#33465c]">
              Hai lịch bị coi là chồng giờ khi lịch này bắt đầu trước lúc lịch kia kết thúc, và ngược lại.
            </p>
            <p className="text-sm leading-[22px] text-[#33465c]">Không lưu hai buổi chồng giờ của cùng gia sư hoặc cùng học viên.</p>
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Xử lý đề xuất" className="gap-4">
            <div>
              {xd ? (
                <StatusBadge tone="danger" label="Bị chặn lưu" />
              ) : (
                <StatusBadge tone="success" label="Có thể lưu" />
              )}
            </div>
            <Field label="Gia sư" value={`${ctx.giaSuMa} · ${ctx.giaSuTen}`} readOnly />
            <Field
              label="Ngày học *"
              type="date"
              value={ngay}
              onChange={(e) => setNgay(e.target.value)}
              hint={laNgayHopLe(ngay) ? thuNgayVN(ngay) : undefined}
            />
            <div className="flex flex-col gap-1.5">
              <p id="khung-gio-label" className="text-xs font-medium leading-[18px] text-[#52677d]">
                Khung giờ đề xuất *
              </p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="khung-gio-label">
                <input
                  type="time"
                  aria-label="Giờ bắt đầu"
                  value={gioBd}
                  onChange={(e) => setGioBd(e.target.value)}
                  aria-invalid={!!xd}
                  className={inputCls(!!xd)}
                />
                <input
                  type="time"
                  aria-label="Giờ kết thúc"
                  value={gioKt}
                  onChange={(e) => setGioKt(e.target.value)}
                  aria-invalid={!!xd}
                  className={inputCls(!!xd)}
                />
              </div>
              {xd && goiY && (
                <div className="mt-1 flex flex-col gap-2 rounded-[8px] border border-[#77c5cf]/50 bg-[#eef8f9] p-3">
                  <p role="alert" className="text-xs leading-[18px] text-[#9f2424]">
                    Trùng {gioTuPhut(xd.tuPhut)}–{gioTuPhut(xd.denPhut)} ({xd.phutTrung} phút)
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full justify-center border-[#116f7c] text-[#116f7c] hover:bg-white"
                    onClick={() => {
                      setGioBd(goiY.gioBd);
                      setGioKt(goiY.gioKt);
                      setLoi("");
                      setThongBao(null);
                      const daSua: BuoiDeXuat = {
                        ...daKiem,
                        ngay,
                        gioBd: goiY.gioBd,
                        gioKt: goiY.gioKt,
                      };
                      setDaKiem(daSua);
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Chọn gợi ý trống ({goiY.gioBd}–{goiY.gioKt})
                  </Button>
                </div>
              )}
            </div>
            {loi && <p role="alert" className="text-xs font-medium leading-[18px] text-[#9f2424]">{loi}</p>}
            {thongBao && <Notice tone={thongBao.tone} small>{thongBao.text}</Notice>}
            <Button onClick={kiemTra}>Kiểm tra &amp; Lưu lại</Button>
          </Card>

          <section className="flex flex-col gap-1 rounded-[12px] bg-[#fff7de] px-5 py-4 text-sm leading-[22px] text-[#7a440a]">
            <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> Cảnh báo di chuyển là quy tắc riêng</p>
            <p>Khác địa điểm, cách nhau dưới 30 phút: chỉ cảnh báo, không chặn xếp lịch.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ManHinhApi({
  apiCtx,
  onClear,
}: {
  apiCtx: ApiConflictContext;
  onClear: () => void;
}) {
  const { conflict } = apiCtx;
  const msg = Array.isArray(conflict.message)
    ? conflict.message.join(" ")
    : conflict.message;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <PageHeader
        title="Trùng lịch, không thể lưu"
        description={msg}
        badge={
          <>
            <StatusBadge tone="danger" label={`S05 · ${conflict.code}`} />
            <StatusBadge tone="info" label={apiCtx.sourceLabel} showDot={false} />
          </>
        }
        actions={
          <>
            <Link
              href={apiCtx.backHref}
              onClick={onClear}
              className={buttonClasses("default")}
            >
              {apiCtx.backLabel}
            </Link>
            <Link href="/dieu-phoi/lich-hoc" className={buttonClasses("secondary")}>
              Mở lịch tuần
            </Link>
          </>
        }
      />

      <Notice tone="error" title="Hệ thống đã chặn lưu toàn bộ lô (All-or-Nothing · EXCLUDE USING gist)">
        <p>
          Không có buổi học nào được ghi vào cơ sở dữ liệu. Hãy quay lại điều chỉnh khung giờ
          hoặc lịch định kỳ để tránh chồng giờ, sau đó thử lưu lại.
        </p>
      </Notice>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        <Card title={`Danh sách ca bị trùng (${conflict.chiTietTrung.length})`}>
          {conflict.chiTietTrung.length === 0 ? (
            <p className="text-sm text-[#52677d]">
              Trùng lịch được phát hiện ở tầng cơ sở dữ liệu (PostgreSQL 23P01). Vui lòng kiểm
              tra lại lịch tuần của gia sư/học viên.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {conflict.chiTietTrung.map((item, idx) => {
                const deStart = splitIsoDateTimeVN(item.thoiGianDeXuatBatDau);
                const deEnd = splitIsoDateTimeVN(item.thoiGianDeXuatKetThuc);
                const trungStart = item.thoiGianTrungBatDau
                  ? splitIsoDateTimeVN(item.thoiGianTrungBatDau)
                  : null;
                const trungEnd = item.thoiGianTrungKetThuc
                  ? splitIsoDateTimeVN(item.thoiGianTrungKetThuc)
                  : null;

                return (
                  <div
                    key={`${item.doiTuong}-${item.doiTuongId}-${item.thoiGianDeXuatBatDau}-${idx}`}
                    className="flex flex-col gap-2 rounded-[10px] border border-[#f2c6c6] bg-[#fffafa] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#172b4d]">
                        {item.tenDoiTuong}{" "}
                        <span className="font-normal text-[#52677d]">
                          ({item.doiTuong === "GIA_SU" ? "Gia sư" : "Học viên"})
                        </span>
                      </p>
                      {item.maLopHoc && <Chip tone="danger">Trùng {item.maLopHoc}</Chip>}
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs text-[#33465c] sm:grid-cols-2">
                      <div className="rounded-[6px] border border-[#c93b3b]/60 bg-[#fdeeee]/60 px-3 py-2">
                        <p className="text-[#9f2424]/80">Khung giờ đề xuất (trùng lịch)</p>
                        <p className="font-semibold tabular-nums text-[#9f2424]">
                          {laNgayHopLe(deStart.ngay) ? thuNgayVN(deStart.ngay) : deStart.ngay} ·{" "}
                          {khungGio(deStart.gio, deEnd.gio)}
                        </p>
                      </div>
                      <div className="rounded-[6px] border border-[#c93b3b]/60 bg-[#fdeeee]/60 px-3 py-2">
                        <p className="text-[#9f2424]/80">Buổi đã có trong hệ thống (trùng lịch)</p>
                        <p className="font-semibold tabular-nums text-[#9f2424]">
                          {trungStart && trungEnd
                            ? `${laNgayHopLe(trungStart.ngay) ? thuNgayVN(trungStart.ngay) : trungStart.ngay} · ${khungGio(trungStart.gio, trungEnd.gio)}`
                            : item.maBuoiHoc ?? "Đã có lịch khác"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-2 rounded-[12px] bg-[#fff7de] px-5 py-4 text-sm leading-[22px] text-[#7a440a]">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> Quy tắc chống trùng 2 lớp
            </p>
            <ul className="list-disc space-y-1.5 pl-4">
              <li>
                <strong>Chặn cứng:</strong> Mọi ca chồng giờ của cùng gia sư hoặc cùng học viên đều
                bị chặn ở cả BE lẫn DB (<code className="font-mono text-xs">EXCLUDE USING gist</code>).
              </li>
              <li>
                <strong>Cảnh báo di chuyển:</strong> Khác địa điểm, cách nhau dưới 30 phút chỉ cảnh
                báo, không chặn lưu.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Màn S05 · Trùng lịch, không thể lưu — đọc ngữ cảnh lỗi 409 từ API thật hoặc mock store. */
export function TrungLichKhongTheLuu() {
  const ready = useStoreReady();
  const router = useRouter();
  const ctx = useTrungLich();
  const [minhHoa, setMinhHoa] = useState(false);
  const [apiCtx, setApiCtx] = useState<ApiConflictContext | null>(() =>
    !isMockingEnabled ? readApiConflictContext() : null,
  );

  if (isMockingEnabled && !ready) return null;
  if (!isMockingEnabled && apiCtx) {
    return (
      <ManHinhApi
        apiCtx={apiCtx}
        onClear={() => {
          clearApiConflictContext();
          setApiCtx(null);
        }}
      />
    );
  }
  if (ctx) {
    return (
      <ManHinh
        key={`${ctx.lopMa}-${ctx.luot}`}
        ctx={ctx}
        minhHoa={false}
        onBack={() => {
          huyTrungLich();
          router.push(`/dieu-phoi/lop/${ctx.lopMa}`);
        }}
      />
    );
  }
  if (minhHoa) {
    return <ManHinh key="minh-hoa" ctx={TRUNG_LICH_MINH_HOA} minhHoa onBack={() => setMinhHoa(false)} />;
  }
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-4">
      <KhongTimThay
        tieuDe="Không có lịch nào đang bị chặn"
        moTa="Màn này mở khi tạo lớp hoặc “Sinh buổi 4 tuần” phát hiện buổi trùng giờ của cùng gia sư hoặc học viên (409 S05)."
        href="/dieu-phoi/lop"
        nhanLienKet="Về danh sách lớp học"
      />
      <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
        {isMockingEnabled && (
          <Link href="/dieu-phoi/lop/LP00824" className={buttonClasses("outline")}>
            Mở LP00824 để thử sinh buổi
          </Link>
        )}
        <Button variant="outline" onClick={() => setMinhHoa(true)}>Xem dữ liệu minh hoạ</Button>
      </div>
    </div>
  );
}
