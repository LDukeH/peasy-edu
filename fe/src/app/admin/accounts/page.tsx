"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, RotateCcw, Search } from "lucide-react";
import {
  TrangThaiTaiKhoan,
  VaiTro,
  type UserDto,
} from "@/api/generated/model";
import {
  getUsersFindAllQueryKey,
  usersFindAll,
} from "@/api/generated/peasyApi";
import {
  CreateAccountDialog,
  EditAccountDialog,
  LockDialog,
  ResultDialog,
} from "@/components/admin/account-dialogs";
import { RoleGuard } from "@/components/auth/role-guard";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import {
  ALL_VAI_TRO,
  VAI_TRO_LABEL,
  formatPhone,
  normalizePhone,
} from "@/lib/auth-labels";

type Dialog =
  | { type: "create" }
  | { type: "edit"; account: UserDto }
  | { type: "lock"; account: UserDto; unlock: boolean }
  | { type: "result"; message?: string }
  | null;

const FETCH_PAGE_SIZE = 100;
const TABLE_PAGE_SIZE = 10;

async function fetchAllAccounts(signal?: AbortSignal): Promise<{
  items: UserDto[];
  total: number;
}> {
  const first = await usersFindAll(
    { page: 1, pageSize: FETCH_PAGE_SIZE },
    undefined,
    signal,
  );
  const totalPages = Math.ceil(first.total / first.pageSize);
  if (totalPages <= 1) {
    return { items: first.items, total: first.total };
  }

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      usersFindAll(
        { page: index + 2, pageSize: first.pageSize },
        undefined,
        signal,
      ),
    ),
  );

  const byId = new Map<number, UserDto>();
  for (const item of first.items) byId.set(item.id, item);
  for (const page of rest) {
    for (const item of page.items) byId.set(item.id, item);
  }

  const items = Array.from(byId.values());
  return { items, total: Math.max(first.total, items.length) };
}

function AccountsContent() {
  const { user: me } = useAuthSession();
  const { data, isPending, isError, error } = useQuery({
    queryKey: [...getUsersFindAllQueryKey(), "all"],
    queryFn: ({ signal }) => fetchAllAccounts(signal),
  });

  const [dialog, setDialog] = useState<Dialog>(null);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | VaiTro>("");
  const [statusFilter, setStatusFilter] = useState<"" | TrangThaiTaiKhoan>("");
  const [page, setPage] = useState(1);

  const close = () => setDialog(null);
  const done = (message: string) => setDialog({ type: "result", message });

  const accounts = useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? accounts.length;
  const activeCount = accounts.filter(
    (a) => a.trangThai === TrangThaiTaiKhoan.HOAT_DONG,
  ).length;
  const lockedCount = accounts.filter(
    (a) => a.trangThai === TrangThaiTaiKhoan.BI_KHOA,
  ).length;

  const stats = [
    ["Tổng tài khoản", total],
    ["Đang hoạt động", activeCount],
    ["Bị khóa", lockedCount],
  ] as const;

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const kwDigits = normalizePhone(kw);
    return accounts.filter((a) => {
      if (roleFilter && a.vaiTro !== roleFilter) return false;
      if (statusFilter && a.trangThai !== statusFilter) return false;
      if (!kw) return true;
      return (
        a.hoTen.toLowerCase().includes(kw) ||
        a.tenDangNhap.toLowerCase().includes(kw) ||
        (a.maDoiTuong?.toLowerCase().includes(kw) ?? false) ||
        (kwDigits.length > 0 &&
          normalizePhone(a.soDienThoai ?? "").includes(kwDigits))
      );
    });
  }, [accounts, q, roleFilter, statusFilter]);

  const hasFilters = !!q.trim() || !!roleFilter || !!statusFilter;

  const columns: ColumnDef<UserDto>[] = useMemo(
    () => [
      {
        header: "Người dùng",
        cell: (a) => {
          const isMe = a.id === me?.id;
          return (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#172b4d]">{a.hoTen}</span>
                {isMe && <Badge variant="accent">Bạn</Badge>}
              </div>
              <span className="text-xs tabular-nums text-[#52677d]">
                {a.maDoiTuong ? `${a.maDoiTuong} — ` : ""}
                {a.tenDangNhap}
              </span>
            </div>
          );
        },
      },
      {
        header: "Vai trò",
        cell: (a) => (
          <span className="text-[#33465c]">{VAI_TRO_LABEL[a.vaiTro]}</span>
        ),
      },
      {
        header: "Số điện thoại",
        className: "tabular-nums text-[#33465c] whitespace-nowrap",
        cell: (a) => formatPhone(a.soDienThoai),
      },
      {
        header: "Trạng thái",
        cell: (a) => <StatusBadge status={a.trangThai} />,
      },
      {
        header: "Thao tác",
        headerClassName: "text-right",
        className: "text-right",
        cell: (a) => {
          const isMe = a.id === me?.id;
          if (isMe) {
            return (
              <span className="text-xs text-[#52677d]">Đang đăng nhập</span>
            );
          }

          return (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDialog({ type: "edit", account: a })}
              >
                Sửa
              </Button>
              {a.trangThai === TrangThaiTaiKhoan.BI_KHOA ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setDialog({ type: "lock", account: a, unlock: true })
                  }
                >
                  Mở khóa
                </Button>
              ) : (
                <>
                  <Link
                    href="/admin/settings#ma-tran"
                    className={buttonClasses("secondary", false, "sm")}
                  >
                    Xem quyền
                  </Link>
                  <Button
                    variant="destructive-outline"
                    size="sm"
                    onClick={() =>
                      setDialog({ type: "lock", account: a, unlock: false })
                    }
                  >
                    Khóa
                  </Button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [me?.id],
  );

  const pageSlice = useMemo(() => {
    const start = (page - 1) * TABLE_PAGE_SIZE;
    return filtered.slice(start, start + TABLE_PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Tài khoản hệ thống"
        badge={
          !isPending ? (
            <Badge variant="neutral" className="tabular-nums">
              {total} tài khoản
            </Badge>
          ) : undefined
        }
        description="Tạo và quản lý quyền truy cập theo vai trò trong phạm vi nội bộ trung tâm"
        actions={
          <Button onClick={() => setDialog({ type: "create" })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo tài khoản
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-5"
          >
            <p className="text-xs font-medium text-[#52677d]">{label}</p>
            <p className="text-2xl font-semibold tabular-nums leading-8 text-[#172b4d]">
              {isPending ? "…" : value}
            </p>
          </div>
        ))}
      </div>

      {isError && (
        <Notice tone="error">
          {extractApiError(error, "Không thể tải danh sách tài khoản.").message}
        </Notice>
      )}

      {/* Bộ lọc tìm kiếm */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <div className="relative flex min-w-[220px] flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#52677d]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm họ tên, tên đăng nhập, mã đối tượng hoặc SĐT"
            aria-label="Tìm kiếm tài khoản"
            className="h-9 w-full rounded-[8px] border border-[#bac7d6] bg-white pl-9 pr-3 text-[13px] text-[#172b4d] placeholder:text-[#8594a8] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
          />
        </div>

        <select
          aria-label="Lọc theo vai trò"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as "" | VaiTro);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          <option value="">Tất cả vai trò</option>
          {ALL_VAI_TRO.map((r) => (
            <option key={r} value={r}>
              {VAI_TRO_LABEL[r]}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo trạng thái"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "" | TrangThaiTaiKhoan);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          <option value="">Tất cả trạng thái</option>
          <option value={TrangThaiTaiKhoan.HOAT_DONG}>Hoạt động</option>
          <option value={TrangThaiTaiKhoan.BI_KHOA}>Bị khóa</option>
        </select>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              setRoleFilter("");
              setStatusFilter("");
              setPage(1);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Đặt lại
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={pageSlice}
        isLoading={isPending}
        pageSize={TABLE_PAGE_SIZE}
        page={page}
        total={filtered.length}
        onPageChange={setPage}
        unitLabel="tài khoản"
        keyExtractor={(a) => a.id}
        emptyTitle={
          hasFilters
            ? "Không tìm thấy tài khoản phù hợp"
            : "Chưa có tài khoản nào"
        }
        emptyDescription={
          hasFilters
            ? "Thử từ khóa khác hoặc đặt lại bộ lọc vai trò/trạng thái"
            : "Bấm Tạo tài khoản để cấp quyền cho nhân sự"
        }
        renderMobileCard={(a) => {
          const isMe = a.id === me?.id;
          return (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#172b4d]">
                    {a.hoTen}
                  </p>
                  <p className="text-xs text-[#52677d]">
                    {VAI_TRO_LABEL[a.vaiTro]} — {formatPhone(a.soDienThoai)}
                  </p>
                </div>
                <StatusBadge status={a.trangThai} />
              </div>
              {!isMe && (
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDialog({ type: "edit", account: a })}
                  >
                    Sửa
                  </Button>
                  <Button
                    variant={
                      a.trangThai === TrangThaiTaiKhoan.BI_KHOA
                        ? "secondary"
                        : "destructive-outline"
                    }
                    size="sm"
                    onClick={() =>
                      setDialog({
                        type: "lock",
                        account: a,
                        unlock: a.trangThai === TrangThaiTaiKhoan.BI_KHOA,
                      })
                    }
                  >
                    {a.trangThai === TrangThaiTaiKhoan.BI_KHOA
                      ? "Mở khóa"
                      : "Khóa"}
                  </Button>
                </div>
              )}
            </div>
          );
        }}
      />

      <Notice title="Nguyên tắc an toàn truy cập">
        Không khóa tài khoản đang đăng nhập của chính bạn. Khóa truy cập sẽ thu hồi phiên đăng nhập ngay lập tức nhưng không tự động hủy các lớp đang vận hành.
      </Notice>

      {dialog?.type === "create" && (
        <CreateAccountDialog onClose={close} onDone={done} />
      )}
      {dialog?.type === "edit" && (
        <EditAccountDialog
          account={dialog.account}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.type === "lock" && (
        <LockDialog
          account={dialog.account}
          unlock={dialog.unlock}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.type === "result" && (
        <ResultDialog message={dialog.message} onClose={close} />
      )}
    </div>
  );
}

export default function AccountsPage() {
  return (
    <RoleGuard allowedRoles={[VaiTro.QUAN_LY]}>
      <AccountsContent />
    </RoleGuard>
  );
}
