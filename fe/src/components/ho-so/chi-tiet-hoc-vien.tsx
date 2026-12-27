"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { VaiTro } from "@/api/generated/model";
import {
  getParentsFindAllQueryKey,
  getParentsFindOneQueryKey,
  getStudentsFindAllQueryKey,
  getStudentsFindOneQueryKey,
  useParentsUpdate,
  useStudentsUpdate,
} from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import {
  Badge,
  ProfileStatusBadge,
  RequestStatusBadge,
} from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import {
  formatIsoDateVN,
  inferCapHoc,
  toApiPhone,
  useParentDetailByMa,
  useRequestsApiList,
} from "@/lib/yeu-cau/api";
import { PHONE_ERROR, isValidPhone } from "@/lib/yeu-cau/data";
import {
  DIEU_PHOI_HIEN_TAI,
  capNhatHoSo,
  timHoSoTheoSdt,
  useHoSo,
  useMockState,
  useStoreReady,
  type HoSoRecord,
  type LopHocRecord,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const LOP = Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`);

function Tile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]/50 px-3.5 py-2.5">
      <p className="text-xs text-[#52677d]">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-[#172b4d]">
        {value || "Chưa cập nhật"}
      </div>
    </div>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[#172b4d]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ChiTietHocVien({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const mockRec = useHoSo(ma);
  const { parentDetail, studentDetail, isLoading } = useParentDetailByMa(ma);

  if (!isMockingEnabled) {
    if (isLoading) return <LoadingSkeleton variant="detail" />;
    if (!parentDetail) {
      return (
        <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-[#172b4d]">
            Không tìm thấy hồ sơ {ma}
          </h1>
          <Link
            href="/dieu-phoi/ho-so"
            className={cn(buttonClasses("default"), "self-center")}
          >
            Về danh sách hồ sơ
          </Link>
        </div>
      );
    }
    const apiRec: HoSoRecord = {
      ma: parentDetail.ma,
      hoTen: parentDetail.hoTen,
      soDienThoai: parentDetail.soDienThoai,
      email: parentDetail.email ?? "",
      hocVienTen: studentDetail?.hoTen ?? "Chưa có học viên",
      soHocVien: studentDetail ? 1 : 0,
      soLop: 0,
      kenh: parentDetail.kenhTiepNhan ?? "Website",
      trangThai: "TIEM_NANG",
      hocVien: {
        ma: studentDetail?.ma ?? "—",
        ten: studentDetail?.hoTen ?? "Chưa có học viên",
        ngaySinh: formatIsoDateVN(studentDetail?.ngaySinh),
        lop: studentDetail?.khoiLop ?? "Lớp 8",
        truong: studentDetail?.truong ?? "",
        hocLucDauVao: studentDetail?.hocLuc ?? "",
        quanHe: studentDetail?.quanHeVoiNguoiDaiDien ?? "Con",
        dongY: Boolean(parentDetail.dongYXuLyDuLieu),
        dongYLuc: formatIsoDateVN(parentDetail.thoiDiemGhiNhanDongY),
        nguoiDongY: parentDetail.dongYXuLyDuLieu ? `${parentDetail.hoTen} · Người đại diện` : "",
      },
      lopHoc: [],
      lichSu: [],
    };
    return (
      <Noi
        key={`${apiRec.ma}-${parentDetail.hoTen}-${studentDetail?.hoTen ?? ""}`}
        rec={apiRec}
        parentId={parentDetail.id}
        studentId={studentDetail?.id}
      />
    );
  }

  if (!ready) return <LoadingSkeleton variant="detail" />;
  if (!mockRec) {
    return (
      <div className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#172b4d]">
          Không tìm thấy hồ sơ {ma}
        </h1>
        <Link
          href="/dieu-phoi/ho-so"
          className={cn(buttonClasses("default"), "self-center")}
        >
          Về danh sách hồ sơ
        </Link>
      </div>
    );
  }
  return <Noi key={mockRec.ma} rec={mockRec} />;
}

function Noi({
  rec,
  parentId,
  studentId,
}: {
  rec: HoSoRecord;
  parentId?: number;
  studentId?: number;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const staffName = user?.hoTen ?? DIEU_PHOI_HIEN_TAI.ten;
  const mock = useMockState();
  const { yeuCau: allRequests } = useRequestsApiList();
  const updateParent = useParentsUpdate();
  const updateStudent = useStudentsUpdate();
  const hv = rec.hocVien;
  const yeuCau = isMockingEnabled
    ? mock.yeuCau.filter((y) => y.phuHuynhMa === rec.ma)
    : allRequests.filter((y) => y.phuHuynhMa === rec.ma);

  const [editHv, setEditHv] = useState(false);
  const [dHv, setDHv] = useState({
    ten: hv.ten,
    lop: hv.lop,
    truong: hv.truong,
    hocLucDauVao: hv.hocLucDauVao,
  });
  const [hvErr, setHvErr] = useState("");
  const [editPh, setEditPh] = useState(false);
  const [dPh, setDPh] = useState({
    hoTen: rec.hoTen,
    soDienThoai: rec.soDienThoai,
    email: rec.email,
  });
  const [phErr, setPhErr] = useState<Partial<Record<string, string>>>({});

  const luuHv = async () => {
    if (!dHv.ten.trim()) {
      setHvErr("Nhập họ và tên học viên");
      return;
    }
    setHvErr("");
    if (!isMockingEnabled && studentId) {
      try {
        await updateStudent.mutateAsync({
          id: studentId,
          data: {
            hoTen: dHv.ten.trim(),
            capHoc: inferCapHoc(dHv.lop),
            khoiLop: dHv.lop,
            truong: dHv.truong.trim() || null,
            hocLuc: dHv.hocLucDauVao.trim() || null,
          },
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getStudentsFindOneQueryKey(studentId) }),
          queryClient.invalidateQueries({ queryKey: getStudentsFindAllQueryKey() }),
        ]);
        setEditHv(false);
      } catch (error) {
        setHvErr(extractApiError(error, "Không cập nhật được thông tin học viên.").message);
      }
      return;
    }
    capNhatHoSo(
      rec.ma,
      (r) => ({
        ...r,
        hocVienTen: dHv.ten.trim(),
        hocVien: {
          ...r.hocVien,
          ten: dHv.ten.trim(),
          lop: dHv.lop,
          truong: dHv.truong,
          hocLucDauVao: dHv.hocLucDauVao,
        },
      }),
      `cập nhật thông tin học viên ${hv.ma}`,
      staffName,
    );
    setEditHv(false);
  };

  const luuPh = async () => {
    const er: Record<string, string> = {};
    if (!dPh.hoTen.trim()) er.hoTen = "Nhập họ và tên phụ huynh";
    if (!isValidPhone(dPh.soDienThoai)) er.soDienThoai = PHONE_ERROR;
    else if (isMockingEnabled) {
      const trung = timHoSoTheoSdt(dPh.soDienThoai, mock);
      if (trung && trung.ma !== rec.ma) {
        er.soDienThoai = `Số điện thoại đã thuộc hồ sơ ${trung.ma}`;
      }
    }
    setPhErr(er);
    if (Object.keys(er).length) return;
    if (!isMockingEnabled && parentId) {
      try {
        await updateParent.mutateAsync({
          id: parentId,
          data: {
            hoTen: dPh.hoTen.trim(),
            soDienThoai: toApiPhone(dPh.soDienThoai),
            email: dPh.email.trim() || null,
          },
        });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getParentsFindOneQueryKey(parentId) }),
          queryClient.invalidateQueries({ queryKey: getParentsFindAllQueryKey() }),
        ]);
        setEditPh(false);
      } catch (error) {
        setPhErr({ soDienThoai: extractApiError(error, "Không cập nhật được thông tin phụ huynh.").message });
      }
      return;
    }
    capNhatHoSo(
      rec.ma,
      (r) => ({
        ...r,
        hoTen: dPh.hoTen.trim(),
        soDienThoai: dPh.soDienThoai.trim(),
        email: dPh.email.trim(),
      }),
      `cập nhật thông tin phụ huynh ${rec.ma}`,
      staffName,
    );
    setEditPh(false);
  };

  const classColumns: ColumnDef<LopHocRecord>[] = [
    { header: "Mã lớp", accessorKey: "ma", className: "font-semibold tabular-nums" },
    { header: "Môn & khối", accessorKey: "monKhoi" },
    { header: "Gia sư", accessorKey: "giaSu" },
    { header: "Lịch định kỳ", accessorKey: "lich" },
    {
      header: "Trạng thái",
      cell: (l) => <Badge variant="success">{l.trangThai}</Badge>,
    },
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title={`${rec.hoTen} — ${hv.ten}`}
        badge={<ProfileStatusBadge status={rec.trangThai} />}
        description={`Mã phụ huynh: ${rec.ma} — Mã học viên: ${hv.ma} — Số lớp đang học: ${rec.soLop}`}
        actions={
          !isManagerReadOnly ? (
            <Link
              href="/dieu-phoi/yeu-cau/tao"
              className={buttonClasses("default")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo yêu cầu tìm gia sư
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {/* Thẻ Phụ huynh hiển thị rõ ràng, không giấu sau badge (ISS-037) */}
        <Card
          title={`Thông tin phụ huynh (${rec.ma})`}
          action={
            !isManagerReadOnly ? (
              editPh ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDPh({
                        hoTen: rec.hoTen,
                        soDienThoai: rec.soDienThoai,
                        email: rec.email,
                      });
                      setPhErr({});
                      setEditPh(false);
                    }}
                  >
                    Hủy
                  </Button>
                  <Button size="sm" onClick={luuPh}>
                    Lưu
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditPh(true)}
                >
                  Chỉnh sửa
                </Button>
              )
            ) : undefined
          }
        >
          {editPh ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Họ và tên *"
                value={dPh.hoTen}
                error={phErr.hoTen}
                onChange={(e) => setDPh({ ...dPh, hoTen: e.target.value })}
              />
              <Field
                label="Số điện thoại *"
                inputMode="tel"
                value={dPh.soDienThoai}
                error={phErr.soDienThoai}
                onChange={(e) =>
                  setDPh({ ...dPh, soDienThoai: e.target.value })
                }
              />
              <Field
                label="Email"
                type="email"
                value={dPh.email}
                onChange={(e) => setDPh({ ...dPh, email: e.target.value })}
              />
              <Tile label="Kênh biết đến (chỉ đọc)" value={rec.kenh} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Tile label="Họ và tên" value={rec.hoTen} />
              <Tile label="Số điện thoại" value={rec.soDienThoai} />
              <Tile label="Email" value={rec.email || "Chưa cập nhật"} />
              <Tile label="Kênh biết đến" value={rec.kenh} />
            </div>
          )}
        </Card>

        {/* Thẻ Học viên */}
        <Card
          title={`Thông tin học viên (${hv.ma})`}
          action={
            !isManagerReadOnly ? (
              editHv ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDHv({
                        ten: hv.ten,
                        lop: hv.lop,
                        truong: hv.truong,
                        hocLucDauVao: hv.hocLucDauVao,
                      });
                      setHvErr("");
                      setEditHv(false);
                    }}
                  >
                    Hủy
                  </Button>
                  <Button size="sm" onClick={luuHv}>
                    Lưu
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditHv(true)}
                >
                  Chỉnh sửa
                </Button>
              )
            ) : undefined
          }
        >
          {editHv ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Họ và tên học viên *"
                value={dHv.ten}
                error={hvErr}
                onChange={(e) => {
                  setDHv({ ...dHv, ten: e.target.value });
                  setHvErr("");
                }}
              />
              <SelectField
                variant="auth"
                label="Khối / lớp hiện tại"
                value={dHv.lop}
                onChange={(e) => setDHv({ ...dHv, lop: e.target.value })}
              >
                {[...new Set([dHv.lop, ...LOP])].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </SelectField>
              <Field
                label="Trường đang học"
                value={dHv.truong}
                onChange={(e) => setDHv({ ...dHv, truong: e.target.value })}
              />
              <Field
                label="Học lực đầu vào"
                value={dHv.hocLucDauVao}
                onChange={(e) =>
                  setDHv({ ...dHv, hocLucDauVao: e.target.value })
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Tile label="Họ và tên" value={hv.ten} />
              <Tile label="Ngày sinh" value={hv.ngaySinh} />
              <Tile label="Khối / lớp" value={hv.lop} />
              <Tile label="Trường đang học" value={hv.truong} />
              <Tile label="Học lực đầu vào" value={hv.hocLucDauVao} />
              <Tile label="Mối quan hệ đại diện" value={hv.quanHe} />
            </div>
          )}
        </Card>
      </div>

      {/* ISS-006 & ISS-028: Đồng ý dữ liệu cá nhân là bất biến sau khi tạo (chỉ đọc) + xóa câu spec kỹ thuật bị rò rỉ */}
      <Card title="Ghi nhận đồng ý xử lý dữ liệu cá nhân">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Tile
            label="Trạng thái đồng ý"
            value={
              hv.dongY ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã đồng ý
                </Badge>
              ) : (
                <Badge variant="warning">Chưa ghi nhận</Badge>
              )
            }
          />
          <Tile label="Thời điểm ghi nhận" value={hv.dongY ? hv.dongYLuc : "—"} />
          <Tile label="Người đại diện xác nhận" value={hv.dongY ? hv.nguoiDongY : "—"} />
        </div>
      </Card>

      <Card title="Các lớp học của học viên">
        <DataTable
          columns={classColumns}
          data={rec.lopHoc}
          keyExtractor={(l) => l.ma}
          emptyTitle="Học viên chưa có lớp học chính thức"
          emptyDescription="Các lớp học được tạo sau khi phụ huynh xác nhận kết quả học thử sẽ hiển thị tại đây"
          renderMobileCard={(l) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold tabular-nums text-[#116f7c]">
                  {l.ma}
                </span>
                <Badge variant={l.trangThai === "Đang học" ? "success" : "neutral"}>
                  {l.trangThai}
                </Badge>
              </div>
              <p className="text-sm font-semibold text-[#172b4d]">{l.monKhoi}</p>
              <p className="text-xs text-[#52677d]">
                GS: {l.giaSu} · {l.lich}
              </p>
            </div>
          )}
        />
      </Card>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Card title="Yêu cầu tìm gia sư liên quan">
          {yeuCau.length === 0 ? (
            <p className="text-sm text-[#52677d]">
              Phụ huynh chưa có yêu cầu tìm gia sư nào.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-[#e3e8f0] text-sm">
              {yeuCau.map((y) => (
                <li
                  key={y.ma}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/dieu-phoi/yeu-cau/${y.ma}`}
                    className="font-semibold text-[#116f7c] hover:underline"
                  >
                    {y.ma} — {y.mon} lớp {y.lop} ({y.hocVien})
                  </Link>
                  <RequestStatusBadge status={y.trangThai} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Lịch sử cập nhật hồ sơ">
          {rec.lichSu.length === 0 ? (
            <p className="text-sm text-[#52677d]">Chưa có lịch sử cập nhật.</p>
          ) : (
            <ol className="relative ml-2 flex flex-col gap-3 border-l border-[#dce4eb] pl-4">
              {rec.lichSu.map((h, i) => (
                <li key={`${h.title}-${i}`} className="relative flex flex-col gap-0.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-white",
                      i === 0 ? "bg-[#116f7c]" : "bg-[#8594a8]",
                    )}
                  />
                  <p className="text-xs font-semibold tabular-nums text-[#172b4d]">
                    {h.title}
                  </p>
                  <p className="text-xs text-[#52677d]">{h.note}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
