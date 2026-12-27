"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  classTutorChangeCandidates,
  classTutorChangeSelection,
  classTutorChangePreview,
  classTutorChangeConfirm,
  getClassesFindAllQueryKey,
  getClassesFindOneQueryKey,
  getSessionsFindAllQueryKey,
} from "@/api/generated/peasyApi";
import type {
  ConfirmTutorChangeDto,
  PreviewTutorChangeDto,
  RecordTutorSelectionDto,
  TutorCandidatesDto,
} from "@/api/generated/model";
import { laNgayHopLe } from "@/lib/lop/data";
import { extractApiError } from "@/lib/api-error";

export function apiDoiGiaSu(id: number) {
  return {
    candidates: (ngayCuoi: string) =>
      classTutorChangeCandidates(id, { ngayCuoi }),
    selection: (dto: RecordTutorSelectionDto) =>
      classTutorChangeSelection(id, dto),
    preview: (dto: PreviewTutorChangeDto) => classTutorChangePreview(id, dto),
    confirm: (dto: ConfirmTutorChangeDto) => classTutorChangeConfirm(id, dto),
  };
}

export function useDoiGiaSu(
  id: number,
  ma: string,
  api: ReturnType<typeof apiDoiGiaSu>,
  min: string,
  mau: boolean,
) {
  const client = useQueryClient();
  const router = useRouter();
  const [ngayCuoi, setNgay] = useState(mau ? "2026-11-30" : min);
  const [lyDo, setLyDo] = useState(
    mau
      ? "Gia sư thay đổi lịch cá nhân, cần người phù hợp khung giờ hiện tại."
      : "",
  );
  const [tamChon, setTamChon] = useState<number>();
  const [tien, setTien] = useState(mau ? "180000" : "");
  const [daNhap, setDaNhap] = useState(tien);
  useEffect(() => {
    const t = setTimeout(() => setDaNhap(tien), 350);
    return () => clearTimeout(t);
  }, [tien]);
  const thuLaoMoiBuoi = Number(tien);
  const tienHopLe =
    Number.isInteger(thuLaoMoiBuoi) &&
    thuLaoMoiBuoi >= 1000 &&
    thuLaoMoiBuoi <= 2147483647;
  const ngayHopLe =
    ngayCuoi >= min && ngayCuoi < "9999-12-31" && laNgayHopLe(ngayCuoi);
  const key = ["doi-gia-su", ma, id];
  const listKey = [...key, "ung-vien", ngayCuoi];
  const list = useQuery({
    queryKey: listKey,
    queryFn: () => api.candidates(ngayCuoi),
    enabled: ngayHopLe,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const data = ngayHopLe && !list.error ? list.data : undefined;
  const luaChon = data?.luaChon;
  const gs = data?.ungVien.find(
    (g) => g.id === (tamChon ?? luaChon?.giaSuMoiId),
  );
  const ph = data?.phuHuynh.length === 1 ? data.phuHuynh[0] : undefined;
  const daChon = !!gs && luaChon?.giaSuMoiId === gs.id;
  const input =
    data && gs && tienHopLe && tien === daNhap
      ? {
          ngayCuoi,
          phanCongCuId: data.phanCongCuId,
          giaSuMoiId: gs.id,
          thuLaoMoiBuoi,
        }
      : null;
  const check = useQuery({
    queryKey: [...key, "kiem-tra", input, luaChon?.id],
    queryFn: () => api.preview(input!),
    enabled: !!input,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const result =
    input && !check.isFetching && !check.error ? check.data : undefined;
  const record = useMutation({
    mutationFn: api.selection,
    onSuccess: (choice) => {
      client.setQueryData<TutorCandidatesDto>(listKey, (old) =>
        old ? { ...old, luaChon: choice } : old,
      );
      setTamChon(undefined);
    },
  });
  const save = useMutation({
    mutationFn: api.confirm,
    onSuccess: async () => {
      if (!mau) {
        await Promise.all(
          [
            getClassesFindAllQueryKey(),
            getClassesFindOneQueryKey(id),
            getSessionsFindAllQueryKey(),
          ].map((queryKey) => client.invalidateQueries({ queryKey })),
        );
      }
      router.replace("/dieu-phoi/lop/" + encodeURIComponent(ma));
    },
  });
  const busy = save.isPending || save.isSuccess || record.isPending;
  const canSave = !!(
    result?.coTheXacNhan &&
    daChon &&
    result.luaChon?.id === luaChon?.id &&
    lyDo.trim() &&
    !busy &&
    !list.isFetching &&
    !save.error &&
    !record.error
  );
  function reset() {
    record.reset();
    save.reset();
  }
  function reload() {
    reset();
    void client.invalidateQueries({ queryKey: key });
    if (!mau)
      void client.invalidateQueries({
        queryKey: getClassesFindOneQueryKey(id),
      });
  }
  function chon(giaSuMoiId: number) {
    reset();
    setTamChon(giaSuMoiId);
    if (!mau) setTien("");
  }
  function doiNgay(v: string) {
    reset();
    setNgay(v);
    setTamChon(undefined);
    if (!mau) setTien("");
  }
  function ghiNhan() {
    if (data && ph && gs?.khopLich && !busy && !daChon)
      record.mutate({
        phanCongCuId: data.phanCongCuId,
        ngayCuoi,
        giaSuMoiId: gs.id,
        phuHuynhId: ph.id,
      });
  }
  function xacNhan() {
    if (canSave && input && result?.luaChon)
      save.mutate({
        ...input,
        lyDo: lyDo.trim(),
        luaChonId: result.luaChon.id,
        phienBan: result.phienBan,
      });
  }
  function doiLyDo(v: string) {
    if (save.error && extractApiError(save.error).statusCode !== 409)
      save.reset();
    setLyDo(v);
  }
  function doiTien(v: string) {
    if (save.error && extractApiError(save.error).statusCode !== 409)
      save.reset();
    setTien(v);
  }
  return {
    ngayCuoi,
    doiNgay,
    ngayHopLe,
    lyDo,
    setLyDo: doiLyDo,
    tien,
    setTien: doiTien,
    tienHopLe,
    list,
    data,
    gs,
    ph,
    chon,
    daChon,
    ghiNhan,
    result,
    check,
    record,
    save,
    busy,
    canSave,
    xacNhan,
    reload,
  };
}
