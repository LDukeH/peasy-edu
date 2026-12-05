"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  CapHoc,
  NhomMon,
  TrangThaiMonHoc,
  type SubjectDto,
} from "@/api/generated/model";
import {
  getSubjectsFindAllQueryKey,
  useSubjectsCreate,
  useSubjectsRemove,
  useSubjectsUpdate,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import {
  ALL_CAP_HOC,
  ALL_NHOM_MON,
  CAP_HOC_LABEL,
  NHOM_MON_LABEL,
} from "@/lib/auth-labels";

export function SubjectDialog({
  subject,
  onClose,
  onDone,
}: {
  subject?: SubjectDto;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const createMutation = useSubjectsCreate();
  const updateMutation = useSubjectsUpdate();
  const removeMutation = useSubjectsRemove();

  const [tenMon, setTenMon] = useState(subject?.tenMon ?? "");
  const [nhomMon, setNhomMon] = useState<NhomMon>(
    subject?.nhomMon ?? NhomMon.VAN_HOA,
  );
  const [capHoc, setCapHoc] = useState<CapHoc[]>(
    subject?.capHoc ?? [CapHoc.THCS, CapHoc.THPT],
  );
  const [moTa, setMoTa] = useState(subject?.moTa ?? "");
  const [active, setActive] = useState(
    subject ? subject.trangThai === TrangThaiMonHoc.DANG_SU_DUNG : true,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const busy =
    createMutation.isPending ||
    updateMutation.isPending ||
    removeMutation.isPending;

  function toggleCapHoc(level: CapHoc) {
    setCapHoc((prev) =>
      prev.includes(level) ? prev.filter((l) => l !== level) : [...prev, level],
    );
    setError("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenMon.trim()) {
      setError("Vui lòng nhập tên môn học.");
      return;
    }
    if (capHoc.length === 0) {
      setError("Vui lòng chọn ít nhất một cấp học áp dụng.");
      return;
    }
    if (
      capHoc.includes(CapHoc.TIEU_HOC) &&
      nhomMon !== NhomMon.NANG_KHIEU_KY_NANG
    ) {
      setError(
        "Cấp Tiểu học chỉ áp dụng cho nhóm Năng khiếu & Kỹ năng (TT 29/2024).",
      );
      return;
    }

    try {
      if (subject) {
        const updated = await updateMutation.mutateAsync({
          id: subject.id,
          data: {
            tenMon: tenMon.trim(),
            nhomMon,
            capHoc,
            moTa: moTa.trim() || undefined,
            trangThai: active
              ? TrangThaiMonHoc.DANG_SU_DUNG
              : TrangThaiMonHoc.NGUNG_SU_DUNG,
          },
        });
        await queryClient.invalidateQueries({
          queryKey: getSubjectsFindAllQueryKey(),
        });
        onDone(`Đã cập nhật môn ${updated.ma} — ${updated.tenMon}`);
      } else {
        const created = await createMutation.mutateAsync({
          data: {
            tenMon: tenMon.trim(),
            nhomMon,
            capHoc,
            moTa: moTa.trim() || undefined,
          },
        });
        await queryClient.invalidateQueries({
          queryKey: getSubjectsFindAllQueryKey(),
        });
        onDone(`Đã thêm môn ${created.ma} — ${created.tenMon}`);
      }
    } catch (err) {
      setError(extractApiError(err, "Không thể lưu môn học.").message);
    }
  }

  async function onConfirmedDelete() {
    if (!subject) return;
    setError("");
    try {
      await removeMutation.mutateAsync({ id: subject.id });
      await queryClient.invalidateQueries({
        queryKey: getSubjectsFindAllQueryKey(),
      });
      onDone(`Đã xóa môn ${subject.ma} — ${subject.tenMon}`);
    } catch (err) {
      const parsed = extractApiError(err, "Không thể xóa môn học.");
      setConfirmDelete(false);
      if (parsed.statusCode === 409) {
        setError(
          `${parsed.message} Hãy bỏ chọn "Đang dùng" và lưu để chuyển sang Ngừng dùng.`,
        );
      } else {
        setError(parsed.message);
      }
    }
  }

  return (
    <Modal
      title={subject ? `Cập nhật môn ${subject.ma}` : "Thêm môn học mới"}
      onClose={onClose}
      disableClose={busy}
    >
      {confirmDelete && subject ? (
        <div className="flex flex-col gap-4">
          <Notice tone="warning">
            Bạn có chắc chắn muốn xóa môn <strong>{subject.tenMon}</strong> ({subject.ma})? Nếu môn học đã từng gắn với yêu cầu hoặc gia sư, hệ thống sẽ từ chối xóa để bảo toàn dữ liệu lịch sử.
          </Notice>
          <div className="flex justify-end gap-2.5">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
            >
              Quay lại
            </Button>
            <Button
              variant="destructive"
              isLoading={removeMutation.isPending}
              onClick={onConfirmedDelete}
            >
              Xác nhận xóa môn
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {error && <Notice tone="error">{error}</Notice>}

          <Field
            variant="dialog"
            label="Tên môn học *"
            value={tenMon}
            placeholder="Ví dụ: Tiếng Nhật"
            onChange={(e) => {
              setTenMon(e.target.value);
              setError("");
            }}
          />

          <SelectField
            label="Nhóm môn *"
            value={nhomMon}
            onChange={(e) => {
              setNhomMon(e.target.value as NhomMon);
              setError("");
            }}
          >
            {ALL_NHOM_MON.map((g) => (
              <option key={g} value={g}>
                {NHOM_MON_LABEL[g]}
              </option>
            ))}
          </SelectField>

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-[#172b4d]">
              Cấp học áp dụng *
            </span>
            <div className="flex flex-wrap gap-2">
              {ALL_CAP_HOC.map((level) => {
                const checked = capHoc.includes(level);
                return (
                  <label
                    key={level}
                    className="flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] px-3 py-1.5 text-xs font-medium text-[#33465c]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCapHoc(level)}
                      className="size-4 accent-[#116f7c]"
                    />
                    {CAP_HOC_LABEL[level]}
                  </label>
                );
              })}
            </div>
          </div>

          <Field
            variant="dialog"
            label="Mô tả (không bắt buộc)"
            value={moTa}
            placeholder="Ví dụ: Ngoại ngữ áp dụng từ cấp THCS"
            onChange={(e) => setMoTa(e.target.value)}
          />

          {subject && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#33465c]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="size-4 accent-[#116f7c]"
              />
              Đang sử dụng (bỏ chọn để tạm ngừng nhận yêu cầu mới cho môn này)
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e3e8f0] pt-4">
            <div>
              {subject && (
                <Button
                  type="button"
                  variant="destructive-outline"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  Xóa môn
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <Button variant="secondary" onClick={onClose} disabled={busy}>
                Hủy
              </Button>
              <Button
                type="submit"
                isLoading={createMutation.isPending || updateMutation.isPending}
              >
                Lưu môn học
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
