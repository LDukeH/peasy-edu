import type {
  TutorCandidatesDto,
  TutorChangePreviewDto,
  PreviewTutorChangeDto,
  RecordTutorSelectionDto,
  TutorSelectionDto,
  ConfirmTutorChangeDto,
} from "@/api/generated/model";
import { themNgay, type LopRecord, type LopState, timXungDot } from "./data";
import { capNhatDoiGiaSuMau } from "./store";

// Minh họa cùng mốc thời gian với bộ dữ liệu lớp tháng 11/2026.
export function doiGiaSuMau(lop: LopRecord, state: LopState, userId: number) {
  const minhHoa = lop.ma === "LP00815";
  const phuHuynh = { id: 1, hoTen: lop.phuHuynhTen };
  const ungVien = [
    {
      id: 21,
      ma: "GS00021",
      hoTen: "Trần Quốc Bảo",
      khopLich: true,
      soLopDangDay: 4,
      soLopToiDa: 5,
    },
    {
      id: 32,
      ma: "GS00032",
      hoTen: "Lê Minh Tuấn",
      khopLich: true,
      soLopDangDay: 4,
      soLopToiDa: 5,
    },
    {
      id: 31,
      ma: "GS00031",
      hoTen: "Đỗ Bảo Ngọc",
      khopLich: false,
      soLopDangDay: 4,
      soLopToiDa: 5,
    },
  ].filter((g) => g.ma !== lop.giaSuMa && g.hoTen !== lop.giaSuTen);
  const last =
    lop.luaChonGiaSu ??
    (minhHoa
      ? {
          id: 1,
          phanCongCuId: 1,
          giaSuMoiId: 21,
          phuHuynhId: 1,
          tenPhuHuynh: phuHuynh.hoTen,
          nguoiGhiNhanId: userId,
          ngayCuoi: "2026-11-30",
          thoiDiem: "2026-11-27T10:15:00+07:00",
        }
      : null);
  const candidates = async (ngayCuoi: string): Promise<TutorCandidatesDto> => ({
    phanCongCuId: 1,
    giaSuCu: { id: 0, ma: lop.giaSuMa, hoTen: lop.giaSuTen },
    ngayHieuLuc: themNgay(ngayCuoi, 1),
    phuHuynh: phuHuynh.hoTen ? [phuHuynh] : [],
    ungVien,
    lichCoDinh: lop.lich.map((l) => ({
      thu: l.thu,
      gioBatDau: l.gioBd,
      gioKetThuc: l.gioKt,
    })),
    luaChon: last?.ngayCuoi === ngayCuoi ? last : null,
  });
  const selection = async (
    dto: RecordTutorSelectionDto,
  ): Promise<TutorSelectionDto> => {
    const luaChonGiaSu = {
      ...dto,
      id: (last?.id ?? 0) + 1,
      tenPhuHuynh: phuHuynh.hoTen,
      nguoiGhiNhanId: userId,
      thoiDiem: new Date().toISOString(),
    };
    capNhatDoiGiaSuMau(lop.ma, { luaChonGiaSu });
    return luaChonGiaSu;
  };
  const preview = async (
    dto: PreviewTutorChangeDto,
  ): Promise<TutorChangePreviewDto> => {
    const { ngayHieuLuc, luaChon } = await candidates(dto.ngayCuoi);
    const gs = ungVien.find((g) => g.id === dto.giaSuMoiId)!;
    const lyDoChan: string[] = [];
    if (!gs.khopLich) lyDoChan.push("Gia sư cần đổi lịch cố định.");
    if (dto.thuLaoMoiBuoi > lop.hocPhiBuoi)
      lyDoChan.push("Thù lao vượt học phí mỗi buổi.");
    if (luaChon?.giaSuMoiId !== gs.id)
      lyDoChan.push("Chưa ghi nhận lựa chọn của phụ huynh.");
    const buoiHoc = state.buoi
      .filter(
        (b) =>
          b.lopMa === lop.ma &&
          b.trangThai === "SAP_TOI" &&
          b.ngay >= ngayHieuLuc,
      )
      .map((b) => {
        const xd = timXungDot(
          { ...b, diaDiem: lop.diaDiem },
          { giaSuMa: gs.ma, hocVienMa: lop.hocVienMa },
          state.buoi,
          state.lop,
        );
        const thoiGianBatDau = b.ngay + "T" + b.gioBd + ":00+07:00",
          thoiGianKetThuc = b.ngay + "T" + b.gioKt + ":00+07:00";
        if (xd) lyDoChan.push("Trùng lịch với lớp " + xd.lopMa);
        return {
          id: b.so,
          ma: b.ma,
          thoiGianBatDau,
          thoiGianKetThuc,
          xungDot: xd
            ? [
                {
                  doiTuong: xd.vi,
                  doiTuongId: 0,
                  tenDoiTuong: xd.vi === "GIA_SU" ? gs.hoTen : lop.hocVienTen,
                  buoiHocId: null,
                  maBuoiHoc: xd.buoi.ma,
                  lopHocId: null,
                  maLopHoc: xd.lopMa,
                  thoiGianDeXuatBatDau: thoiGianBatDau,
                  thoiGianDeXuatKetThuc: thoiGianKetThuc,
                  thoiGianTrungBatDau: null,
                  thoiGianTrungKetThuc: null,
                },
              ]
            : [],
        };
      });
    return {
      ngayHieuLuc,
      phienBan: "demo",
      coTheXacNhan: !lyDoChan.length,
      lyDoChan,
      buoiHoc,
      canhBao: [],
      luaChon,
    };
  };
  const confirm = async (dto: ConfirmTutorChangeDto) => {
    const result = await preview(dto);
    if (!result.coTheXacNhan || result.luaChon?.id !== dto.luaChonId)
      throw new Error("Lựa chọn đã thay đổi");
    const ten = ungVien.find((g) => g.id === dto.giaSuMoiId)!.hoTen;
    capNhatDoiGiaSuMau(lop.ma, {
      doiGiaSu: {
        ten,
        ngay: result.ngayHieuLuc,
        soBuoi: result.buoiHoc.length,
      },
    });
    return {
      phanCongCuId: 1,
      phanCongMoiId: 2,
      ngayHieuLuc: result.ngayHieuLuc,
      soBuoiDaChuyen: result.buoiHoc.length,
    };
  };
  return { candidates, selection, preview, confirm };
}
