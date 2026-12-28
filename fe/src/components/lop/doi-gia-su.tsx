"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthSession } from "@/hooks/use-auth-session";
import { apiDoiGiaSu, useDoiGiaSu } from "@/hooks/use-doi-gia-su";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { isMockingEnabled } from "@/mocks/init";
import { lichNgan, ngayVN, themNgay, formatTien } from "@/lib/lop/data";
import {
  splitIsoDateTimeVN,
  useLopDetailByMa,
  type LopApiRecord,
} from "@/lib/lop/api";
import { doiGiaSuMau } from "@/lib/lop/doi-gia-su-mau";
import { capNhatDoiGiaSuMau, useLopState } from "@/lib/lop/store";
import { Card, Chip, KhongTimThay } from "./ui";
import { extractApiError } from "@/lib/api-error";

type FormState = ReturnType<typeof useDoiGiaSu>;
type Context = Pick<
  LopApiRecord,
  "ma" | "giaSuTen" | "lich" | "monLop" | "hocVienTen" | "diaDiem"
> & { id: number };
function ngayGioVN(iso: string) {
  const { ngay, gio } = splitIsoDateTimeVN(iso);
  return { ngay: ngayVN(ngay), gio };
}
function LoiTai({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <Notice tone="error">
      {extractApiError(error).message}{" "}
      <button
        className="cursor-pointer font-semibold underline"
        onClick={retry}
        type="button"
      >
        Thử lại
      </button>
    </Notice>
  );
}
const field =
  "flex min-w-0 flex-col gap-1 rounded-lg border border-[#dce4eb] px-4 py-3 text-[13px] text-[#52677d] focus-within:border-[#116f7c] focus-within:ring-2 focus-within:ring-[#ddf2f4]";
const control =
  "w-full min-w-0 text-sm text-[#172b4d] outline-none placeholder:text-[#74869a]";
const table =
  "w-full min-w-[620px] text-left text-[13px] leading-5 text-[#52677d] [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium [&_th:first-child]:font-semibold [&_th:first-child]:text-[#172b4d] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172b4d] [&_tbody_tr]:border-t [&_tbody_tr]:border-[#eef3f6]";
const href = (ma: string) => "/dieu-phoi/lop/" + encodeURIComponent(ma);

function KhongTheDoi({ ma, lyDo }: { ma: string; lyDo: string }) {
  return (
    <KhongTimThay
      tieuDe={`Đổi gia sư · ${ma}`}
      moTa={lyDo}
      href={href(ma)}
      nhanLienKet="Về chi tiết lớp"
    />
  );
}

export function DoiGiaSu({ ma }: { ma: string }) {
  const { user } = useAuthSession();
  if (user?.vaiTro !== "DIEU_PHOI")
    return <KhongTheDoi ma={ma} lyDo="Chỉ điều phối viên được đổi gia sư." />;
  return isMockingEnabled ? (
    <BanMau ma={ma} userId={user.id} />
  ) : (
    <DuLieuLop ma={ma} />
  );
}
function BanMau({ ma, userId }: { ma: string; userId: number }) {
  const state = useLopState(),
    lop = state.lop.find((l) => l.ma === ma);
  if (!lop || lop.trangThai !== "DANG_HOC")
    return <KhongTheDoi ma={ma} lyDo="Không tìm thấy lớp đang học." />;
  if (lop.doiGiaSu)
    return (
      <div className="flex flex-col items-center gap-3">
        <KhongTheDoi
          ma={ma}
          lyDo={`${lop.doiGiaSu.ten} nhận lớp từ ${ngayVN(lop.doiGiaSu.ngay)}. Đã chuyển ${lop.doiGiaSu.soBuoi} buổi trong bản mẫu.`}
        />
        <Button
          variant="outline"
          onClick={() =>
            capNhatDoiGiaSuMau(ma, {
              doiGiaSu: undefined,
              luaChonGiaSu: undefined,
            })
          }
        >
          Đặt lại lượt đổi gia sư mẫu
        </Button>
      </div>
    );
  return (
    <Form
      lop={{ ...lop, id: 0 }}
      api={doiGiaSuMau(lop, state, userId)}
      min="2026-11-27"
      mau
    />
  );
}
function DuLieuLop({ ma }: { ma: string }) {
  const { lop, rawDetail, error, retry, isLoading } = useLopDetailByMa(ma);
  const today = useQuery({
    queryKey: ["ngay-viet-nam"],
    queryFn: () =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(
        new Date(),
      ),
    refetchInterval: 60000,
    staleTime: 0,
  });
  if (error) return <LoiTai error={error} retry={retry} />;
  if (isLoading || !today.data)
    return <p role="status">Đang tải thông tin lớp…</p>;
  if (!lop || !rawDetail)
    return (
      <KhongTimThay
        tieuDe="Không tìm thấy lớp học"
        href="/dieu-phoi/lop"
        nhanLienKet="Về danh sách lớp"
      />
    );
  if (lop.trangThai !== "DANG_HOC" || !rawDetail.phanCongHienTai)
    return (
      <KhongTheDoi
        ma={ma}
        lyDo="Lớp phải đang học và có gia sư chính đang phụ trách."
      />
    );
  const next = rawDetail.phanCongSapToi;
  if (next)
    return (
      <KhongTheDoi
        ma={ma}
        lyDo={`Đã lên lịch chuyển lớp cho ${next.giaSu.hoTen} từ ${ngayVN(next.hieuLucTuNgay)}.`}
      />
    );
  const ghiDanhDangHoc = rawDetail.ghiDanh.filter(
    (g) => g.trangThai === "DANG_HOC",
  );
  const lichConHieuLuc = rawDetail.lichCoDinhHienTai.filter(
    (l) => !l.hieuLucDenNgay || l.hieuLucDenNgay > today.data,
  );
  if (!lichConHieuLuc.length || !ghiDanhDangHoc.length)
    return (
      <KhongTheDoi
        ma={ma}
        lyDo="Lớp chưa có lịch học cố định hoặc học viên đang ghi danh. Hãy thiết lập lịch cố định trước khi đổi gia sư."
      />
    );
  const minLichTuNgay = lichConHieuLuc.reduce(
    (earliest, l) => (l.hieuLucTuNgay < earliest ? l.hieuLucTuNgay : earliest),
    lichConHieuLuc[0].hieuLucTuNgay,
  );
  const ngayCuoiToiThieu =
    minLichTuNgay > themNgay(today.data, 1)
      ? themNgay(minLichTuNgay, -1)
      : today.data;
  return (
    <Form
      lop={{
        ...lop,
        id: rawDetail.id,
        diaDiem: lop.khuVuc,
        hocVienTen: ghiDanhDangHoc.map((g) => g.hocVien.hoTen).join(", "),
      }}
      api={apiDoiGiaSu(rawDetail.id)}
      min={ngayCuoiToiThieu}
    />
  );
}

function UngVien({ f, lop }: { f: FormState; lop: Context }) {
  const { data, gs, ph, list, daChon } = f;
  const chosen = data?.luaChon;
  const time = chosen && ngayGioVN(chosen.thoiDiem);
  const ten = data?.ungVien.find((g) => g.id === chosen?.giaSuMoiId)?.hoTen;
  return (
    <Card
      title="Gia sư thay thế đã lọc · Ưu tiên khớp lịch cũ"
      className="p-4 sm:p-6"
    >
      <p className="text-sm text-[#52677d]">
        {lop.monLop} · {lop.diaDiem} · Còn nhận lớp
      </p>
      {!f.ngayHopLe ? (
        <Notice tone="warning">Chọn ngày kết thúc hợp lệ để tìm gia sư.</Notice>
      ) : list.error ? (
        <LoiTai error={list.error} retry={f.reload} />
      ) : !data ? (
        <p role="status">Đang tìm gia sư…</p>
      ) : !data.ungVien.length ? (
        <Notice>Chưa có gia sư đủ điều kiện nhận lớp.</Notice>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-[#dce4eb]">
            <table className={table} aria-label="Gia sư thay thế">
              <thead>
                <tr>
                  <th>Gia sư</th>
                  <th>Khung giờ cũ</th>
                  <th>Số lớp</th>
                  <th>Phụ huynh chọn</th>
                </tr>
              </thead>
              <tbody>
                {data.ungVien.map((g) => {
                  const active = g.id === gs?.id;
                  const selected = g.id === chosen?.giaSuMoiId;
                  return (
                    <tr
                      key={g.id}
                      className={active ? "bg-[#f1fafb]" : "hover:bg-[#f5f8fa]"}
                    >
                      <td>
                        <label
                          htmlFor={"gs-" + g.id}
                          className="cursor-pointer"
                        >
                          {g.hoTen} · {g.ma}
                        </label>
                      </td>
                      <td>
                        {g.khopLich ? "Rảnh" : "Cần đổi lịch"}{" "}
                        {lichNgan(
                          data.lichCoDinh.map((l) => ({
                            thu: l.thu,
                            gioBd: l.gioBatDau,
                            gioKt: l.gioKetThuc,
                          })),
                        )}
                      </td>
                      <td>
                        {g.soLopDangDay}/{g.soLopToiDa}
                      </td>
                      <td>
                        <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap">
                          <input
                            id={"gs-" + g.id}
                            type="radio"
                            name="giaSu"
                            aria-label={`Xem lịch của ${g.hoTen}`}
                            checked={active}
                            onChange={() => f.chon(g.id)}
                            className="size-4 accent-[#116f7c]"
                          />
                          {selected
                            ? "Đã chọn"
                            : g.khopLich
                              ? "Chưa chọn"
                              : "Cần đổi lịch"}
                        </label>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {chosen && time && (
            <p className="text-[13px] text-[#52677d]">
              Phụ huynh {chosen.tenPhuHuynh} chọn{" "}
              {ten ?? "gia sư không còn đủ điều kiện"} · {time.ngay} ·{" "}
              {time.gio}
            </p>
          )}
          {!ph ? (
            <Notice tone="warning">
              Lớp cần có một phụ huynh đại diện để ghi nhận lựa chọn.
            </Notice>
          ) : (
            !daChon && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#52677d]">
                <span>
                  {gs
                    ? `Chỉ ghi nhận sau khi phụ huynh ${ph.hoTen} đồng ý chọn ${gs.hoTen}.`
                    : "Chọn một gia sư để xem lịch trước khi ghi nhận."}
                </span>
                {gs?.khopLich && (
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={f.record.isPending}
                    disabled={list.isFetching}
                    onClick={f.ghiNhan}
                  >
                    Ghi nhận lựa chọn của phụ huynh
                  </Button>
                )}
              </div>
            )
          )}
          {f.record.error && <LoiTai error={f.record.error} retry={f.reload} />}
        </>
      )}
    </Card>
  );
}

function KiemTra({ f }: { f: FormState }) {
  const { gs, result, check } = f;
  if (!gs)
    return <Notice>Chọn gia sư thay thế để kiểm tra các buổi học.</Notice>;
  if (!f.tienHopLe)
    return (
      <Notice>
        Nhập thù lao đã thỏa thuận với {gs.hoTen} để kiểm tra lịch.
      </Notice>
    );
  if (check.error) return <LoiTai error={check.error} retry={f.reload} />;
  if (!result) return <p role="status">Đang kiểm tra lịch của {gs.hoTen}…</p>;
  const { buoiHoc, canhBao, lyDoChan } = result;
  return (
    <>
      {!buoiHoc.length ? (
        <Notice>
          Chưa có buổi cần chuyển từ {ngayVN(result.ngayHieuLuc)}. Hệ thống sẽ
          kiểm tra lại khi sinh buổi.
        </Notice>
      ) : (
        <div className="max-h-80 overflow-auto rounded-lg border border-[#dce4eb]">
          <table className={table} aria-label="Kết quả kiểm tra lịch">
            <thead className="sticky top-0 bg-white">
              <tr>
                <th>Ngày</th>
                <th>Giờ giữ nguyên</th>
                <th>Gia sư mới</th>
                <th>Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {buoiHoc.map((b) => {
                const bd = ngayGioVN(b.thoiGianBatDau);
                return (
                  <tr key={b.id}>
                    <td>{bd.ngay}</td>
                    <td>
                      {bd.gio}–{ngayGioVN(b.thoiGianKetThuc).gio}
                    </td>
                    <td>{gs.hoTen}</td>
                    <td>
                      {b.xungDot.length
                        ? b.xungDot.map((x, i) => (
                            <p key={i} className="text-[#9f2424]">
                              Trùng lịch{" "}
                              {x.doiTuong === "GIA_SU" ? "gia sư" : "học viên"}{" "}
                              {x.tenDoiTuong}
                              {x.maLopHoc && " · " + x.maLopHoc}
                              {x.thoiGianTrungBatDau &&
                                x.thoiGianTrungKetThuc &&
                                ` · ${ngayGioVN(x.thoiGianTrungBatDau).gio}–${ngayGioVN(x.thoiGianTrungKetThuc).gio}`}
                            </p>
                          ))
                        : "Không trùng lịch"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {canhBao.length > 0 && (
        <Notice tone="warning" title="Lưu ý thời gian di chuyển">
          {canhBao.map((w, i) => (
            <p key={i}>
              {ngayGioVN(w.buoiMoiBatDau).ngay} · Cách buổi của lớp{" "}
              {w.maLopLienKe} {w.khoangCachPhut} phút.
            </p>
          ))}
        </Notice>
      )}
      {lyDoChan.length > 0 ? (
        <Notice tone="warning">
          {lyDoChan.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </Notice>
      ) : !f.daChon || result.luaChon?.id !== f.data?.luaChon?.id ? (
        <Notice tone="warning">
          Lựa chọn của phụ huynh đã thay đổi.{" "}
          <button type="button" className="underline" onClick={f.reload}>
            Tải lại
          </button>
        </Notice>
      ) : !f.lyDo.trim() ? (
        <Notice>Nhập lý do để xác nhận phân công mới.</Notice>
      ) : null}
    </>
  );
}

function Form({
  lop,
  api,
  min,
  mau = false,
}: {
  lop: Context;
  api: ReturnType<typeof apiDoiGiaSu>;
  min: string;
  mau?: boolean;
}) {
  const f = useDoiGiaSu(lop.id, lop.ma, api, min, mau);
  const [huongDan, setHuongDan] = useState(false);
  const lich = lichNgan(lop.lich);
  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-semibold leading-tight text-[#172b4d] sm:text-[32px]">
          Đổi gia sư · {lop.ma}
        </h1>
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Chip>
            <span className="max-w-[52vw] truncate">
              ● {lop.monLop} · {lop.hocVienTen}
            </span>
          </Chip>
          {lich && (
            <Chip tone="info">
              <span className="max-w-[60vw] truncate">● {lich}</span>
            </Chip>
          )}
        </div>
      </div>
      <Notice>
        Lớp giữ nguyên trạng thái “Đang học”, chỉ thay phân công.
        <br />
        Lịch sử học tập và phân công của {lop.giaSuTen} được giữ nguyên.
        {mau && (
          <span className="mt-1 block text-xs">
            Dữ liệu mẫu · Thay đổi chỉ được lưu trên trình duyệt này.
          </span>
        )}
      </Notice>
      <fieldset disabled={f.busy} className="flex min-w-0 flex-col gap-5">
        <Card title="Phân công hiện tại" className="p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={field}>
              Gia sư hiện tại
              <span className={control}>{lop.giaSuTen} · Đang hoạt động</span>
            </div>
            <label className={field + " group"}>
              Ngày kết thúc phân công *
              <span className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-white pr-3 text-sm text-[#172b4d] group-focus-within:hidden"
                >
                  {ngayVN(f.ngayCuoi)}
                </span>
                <input
                  className={control + " not-focus:text-transparent"}
                  type="date"
                  min={min}
                  max="9999-12-30"
                  required
                  value={f.ngayCuoi}
                  onChange={(e) => f.doiNgay(e.target.value)}
                />
              </span>
            </label>
            <label className={field + " sm:col-span-2"}>
              Lý do đổi gia sư *
              <textarea
                className={control + " resize-y"}
                rows={2}
                value={f.lyDo}
                required
                maxLength={1000}
                onChange={(e) => f.setLyDo(e.target.value)}
                placeholder="Nhập lý do thay đổi phân công"
              />
            </label>
          </div>
          {f.ngayHopLe ? (
            <p className="text-[13px] text-[#52677d]">
              Gia sư mới nhận lớp từ{" "}
              <strong>{ngayVN(themNgay(f.ngayCuoi, 1))}</strong>.
            </p>
          ) : (
            <p role="alert" className="text-sm text-[#9f2424]">
              Ngày cuối không được trước {ngayVN(min)}.
            </p>
          )}
        </Card>
        <UngVien f={f} lop={lop} />
        <Card
          title="Kiểm tra trùng lịch các buổi tương lai"
          className="p-4 sm:p-6"
        >
          {f.gs && (
            <div className="flex flex-wrap items-center gap-3">
              <label className={field + " w-full sm:max-w-[340px]"}>
                Thù lao gia sư mới (đồng/buổi) *
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={f.tien}
                  maxLength={10}
                  onChange={(e) => f.setTien(e.target.value.replace(/\D/g, ""))}
                  className={control}
                  placeholder="Nhập mức đã thỏa thuận"
                />
              </label>
              {f.tien &&
                (f.tienHopLe ? (
                  <span className="text-sm text-[#52677d]">
                    {formatTien(Number(f.tien))} / buổi
                  </span>
                ) : (
                  <p role="alert" className="text-sm text-[#9f2424]">
                    Nhập từ 1.000 đến 2.147.483.647 đồng.
                  </p>
                ))}
            </div>
          )}
          <KiemTra f={f} />
          {f.save.error && <LoiTai error={f.save.error} retry={f.reload} />}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              isLoading={f.save.isPending}
              disabled={!f.canSave}
              onClick={f.xacNhan}
            >
              Xác nhận đổi gia sư
            </Button>
            <Button
              variant="outline"
              aria-expanded={huongDan}
              onClick={() => setHuongDan(!huongDan)}
            >
              Đổi lịch cố định
            </Button>
            {!f.busy && (
              <Link className={buttonClasses("ghost")} href={href(lop.ma)}>
                Về chi tiết lớp
              </Link>
            )}
          </div>
          {huongDan && (
            <Notice tone="warning">
              Màn điều chỉnh lịch cố định chưa được triển khai. Bạn có thể chọn
              gia sư khớp lịch cũ hoặc quay lại sau khi lịch của lớp được cập
              nhật.
            </Notice>
          )}
        </Card>
      </fieldset>
    </div>
  );
}
