import {
  CapHoc,
  GioiTinh,
  HinhThucDay,
  LoaiHoSoNangLuc,
  TrangThaiGiaSu,
  TrangThaiHoSoNangLuc,
  type TutorDetailDto,
  type TutorDto,
} from "@/api/generated/model";

export const TRANG_THAI_GIA_SU_LABEL: Record<TrangThaiGiaSu, string> = {
  CHO_DUYET: "Chờ duyệt",
  DANG_HOAT_DONG: "Đang hoạt động",
  TAM_NGUNG: "Tạm ngưng",
  NGUNG_HOP_TAC: "Ngừng hợp tác",
  BI_TU_CHOI: "Bị từ chối",
};

export const TRANG_THAI_GIA_SU_DOT: Record<TrangThaiGiaSu, string> = {
  CHO_DUYET: "bg-[#b4690e]",
  DANG_HOAT_DONG: "bg-[#116f7c]",
  TAM_NGUNG: "bg-[#64748b]",
  NGUNG_HOP_TAC: "bg-[#475569]",
  BI_TU_CHOI: "bg-[#c63636]",
};

export const TRANG_THAI_GIA_SU_BADGE: Record<TrangThaiGiaSu, string> = {
  CHO_DUYET: "bg-[#fff7de] text-[#80520b] border-[#f3dfa2]",
  DANG_HOAT_DONG: "bg-[#ddf2f4] text-[#116f7c] border-[#bce8ee]",
  TAM_NGUNG: "bg-slate-100 text-slate-700 border-slate-200",
  NGUNG_HOP_TAC: "bg-slate-100 text-slate-600 border-slate-200",
  BI_TU_CHOI: "bg-[#fdeeee] text-[#9f2424] border-[#f6caca]",
};

export const HINH_THUC_DAY_LABEL: Record<HinhThucDay, string> = {
  TAI_NHA: "Tại nhà",
  ONLINE: "Trực tuyến",
  CA_HAI: "Tại nhà · Trực tuyến",
};

export const CAP_HOC_SHORT_LABEL: Record<CapHoc, string> = {
  TIEU_HOC: "Lớp 1–5",
  THCS: "Lớp 6–9",
  THPT: "Lớp 10–12",
  DAI_HOC: "Đại học",
  NGUOI_DI_LAM: "Người đi làm",
};

export const GIOI_TINH_LABEL: Record<GioiTinh, string> = {
  NAM: "Nam",
  NU: "Nữ",
};

export const KHU_VUC_SUGGESTIONS = [
  "Bình Thạnh",
  "Phú Nhuận",
  "Gò Vấp",
  "Quận 1",
  "Quận 3",
  "Tân Bình",
  "Thủ Đức",
] as const;

export const DAY_COLUMNS = [
  { thu: 1, label: "T2", fullLabel: "Thứ 2" },
  { thu: 2, label: "T3", fullLabel: "Thứ 3" },
  { thu: 3, label: "T4", fullLabel: "Thứ 4" },
  { thu: 4, label: "T5", fullLabel: "Thứ 5" },
  { thu: 5, label: "T6", fullLabel: "Thứ 6" },
  { thu: 6, label: "T7", fullLabel: "Thứ 7" },
  { thu: 7, label: "CN", fullLabel: "Chủ nhật" },
] as const;

export const STANDARD_TIME_SLOTS = [
  { gioBatDau: "17:00", gioKetThuc: "18:30", label: "17:00–18:30" },
  { gioBatDau: "18:30", gioKetThuc: "20:00", label: "18:30–20:00" },
  { gioBatDau: "20:00", gioKetThuc: "21:30", label: "20:00–21:30" },
] as const;

export function formatTutorSubjectsSummary(tutor: Pick<TutorDto, "monDay">): string {
  if (!tutor.monDay || tutor.monDay.length === 0) return "Chưa khai báo môn";
  const first = tutor.monDay[0];
  const levels = first.capHoc.map((c) => CAP_HOC_SHORT_LABEL[c] ?? c).join(", ");
  const extra = tutor.monDay.length > 1 ? ` (+${tutor.monDay.length - 1})` : "";
  return `${first.tenMon}${levels ? ` · ${levels}` : ""}${extra}`;
}

export function formatDateShortVN(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

/**
 * Dữ liệu mẫu chuẩn hóa khớp với thiết kế Figma để hiển thị ngay khi chạy demo / offline
 * hoặc khi API trả về danh sách trống ở môi trường mock.
 */
export const MOCK_TUTORS_LIST: TutorDto[] = [
  {
    id: 36,
    ma: "UV-036",
    hoTen: "Vũ Ngọc Hân",
    ngaySinh: "2000-08-15",
    gioiTinh: GioiTinh.NU,
    soDienThoai: "0903826154",
    email: "han.vu@email.com",
    anhChanDung: "tutors/uv-036/chan-dung.jpg",
    trinhDo: "Sinh viên",
    truongDaoTao: "ĐH Sư phạm TP.HCM",
    chuyenNganh: "Sư phạm Toán",
    hinhThucDay: HinhThucDay.CA_HAI,
    khuVucNhanDay: ["Bình Thạnh", "Phú Nhuận"],
    thuLaoMongMuon: 200000,
    monDay: [{ id: 1, monHocId: 1, maMon: "TOAN", tenMon: "Toán", capHoc: [CapHoc.THCS] }],
    trangThai: TrangThaiGiaSu.CHO_DUYET,
    ngayUngTuyen: "2026-10-26T09:15:00Z",
  },
  {
    id: 35,
    ma: "UV-035",
    hoTen: "Lê Đức Minh",
    ngaySinh: "1999-03-11",
    gioiTinh: GioiTinh.NAM,
    soDienThoai: "0912445781",
    email: "minh.le@email.com",
    anhChanDung: "tutors/uv-035/chan-dung.jpg",
    trinhDo: "Cử nhân",
    truongDaoTao: "ĐH Khoa học Tự nhiên",
    chuyenNganh: "Vật lý",
    hinhThucDay: HinhThucDay.TAI_NHA,
    khuVucNhanDay: ["Phú Nhuận"],
    thuLaoMongMuon: 250000,
    monDay: [{ id: 2, monHocId: 2, maMon: "LY", tenMon: "Vật lý", capHoc: [CapHoc.THPT] }],
    trangThai: TrangThaiGiaSu.CHO_DUYET,
    ngayUngTuyen: "2026-10-26T08:40:00Z",
  },
  {
    id: 34,
    ma: "UV-034",
    hoTen: "Phạm Khánh Linh",
    ngaySinh: "1998-11-22",
    gioiTinh: GioiTinh.NU,
    soDienThoai: "0934889120",
    email: "linh.pham@email.com",
    anhChanDung: "tutors/uv-034/chan-dung.jpg",
    trinhDo: "Cử nhân",
    truongDaoTao: "ĐH Sư phạm TP.HCM",
    chuyenNganh: "Sư phạm Tiếng Anh",
    hinhThucDay: HinhThucDay.CA_HAI,
    khuVucNhanDay: ["Gò Vấp"],
    thuLaoMongMuon: 240000,
    monDay: [
      {
        id: 3,
        monHocId: 3,
        maMon: "ANH",
        tenMon: "Tiếng Anh",
        capHoc: [CapHoc.THCS, CapHoc.THPT],
      },
    ],
    trangThai: TrangThaiGiaSu.CHO_DUYET,
    ngayUngTuyen: "2026-10-25T15:20:00Z",
  },
  {
    id: 18,
    ma: "GS00018",
    hoTen: "Nguyễn Minh Anh",
    ngaySinh: "1998-05-14",
    gioiTinh: GioiTinh.NU,
    soDienThoai: "0902345678",
    email: "minhanh.nguyen@email.com",
    anhChanDung: "tutors/gs00018/chan-dung.jpg",
    trinhDo: "Cử nhân",
    truongDaoTao: "ĐH Sư phạm TP.HCM",
    chuyenNganh: "Sư phạm Toán",
    hinhThucDay: HinhThucDay.CA_HAI,
    khuVucNhanDay: ["Bình Thạnh", "Phú Nhuận"],
    thuLaoMongMuon: 250000,
    monDay: [{ id: 1, monHocId: 1, maMon: "TOAN", tenMon: "Toán", capHoc: [CapHoc.THCS] }],
    trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
    ngayUngTuyen: "2024-08-10T09:00:00Z",
  },
  {
    id: 33,
    ma: "UV-033",
    hoTen: "Nguyễn Hải Yến",
    ngaySinh: "1997-09-02",
    gioiTinh: GioiTinh.NU,
    soDienThoai: "0971223984",
    email: "yen.nguyen@email.com",
    anhChanDung: "tutors/uv-033/chan-dung.jpg",
    trinhDo: "Cử nhân",
    truongDaoTao: "ĐH KHXH&NV TP.HCM",
    chuyenNganh: "Ngữ văn",
    hinhThucDay: HinhThucDay.TAI_NHA,
    khuVucNhanDay: ["Bình Thạnh"],
    thuLaoMongMuon: 230000,
    monDay: [{ id: 4, monHocId: 4, maMon: "VAN", tenMon: "Ngữ văn", capHoc: [CapHoc.THCS] }],
    trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
    ngayUngTuyen: "2026-10-25T10:15:00Z",
  },
  {
    id: 32,
    ma: "UV-032",
    hoTen: "Đỗ Thành Long",
    ngaySinh: "1996-02-19",
    gioiTinh: GioiTinh.NAM,
    soDienThoai: "0988776541",
    email: "long.do@email.com",
    anhChanDung: "tutors/uv-032/chan-dung.jpg",
    trinhDo: "Thạc sĩ",
    truongDaoTao: "ĐH Bách Khoa TP.HCM",
    chuyenNganh: "Vật lý kỹ thuật",
    hinhThucDay: HinhThucDay.CA_HAI,
    khuVucNhanDay: ["Tân Bình"],
    thuLaoMongMuon: 280000,
    monDay: [{ id: 2, monHocId: 2, maMon: "LY", tenMon: "Vật lý", capHoc: [CapHoc.THPT] }],
    trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
    ngayUngTuyen: "2026-10-24T11:30:00Z",
  },
  {
    id: 30,
    ma: "UV-030",
    hoTen: "Bùi Thanh Tâm",
    ngaySinh: "2001-07-08",
    gioiTinh: GioiTinh.NU,
    soDienThoai: "0906112345",
    email: "tam.bui@email.com",
    anhChanDung: "tutors/uv-030/chan-dung.jpg",
    trinhDo: "Sinh viên",
    truongDaoTao: "ĐH Sài Gòn",
    chuyenNganh: "Giáo dục Tiểu học",
    hinhThucDay: HinhThucDay.TAI_NHA,
    khuVucNhanDay: ["Phú Nhuận"],
    thuLaoMongMuon: 180000,
    monDay: [{ id: 5, monHocId: 1, maMon: "TOAN", tenMon: "Toán", capHoc: [CapHoc.TIEU_HOC] }],
    trangThai: TrangThaiGiaSu.BI_TU_CHOI,
    ngayUngTuyen: "2026-10-22T14:00:00Z",
  },
];

export const MOCK_TUTOR_DETAILS: Record<number, TutorDetailDto> = {
  36: {
    ...MOCK_TUTORS_LIST[0],
    soCccdDaChe: "079******042",
    zalo: null,
    choPhepTuKetNoi: true,
    anhCccdMatTruoc: "tutors/uv-036/cccd-truoc.pdf",
    anhCccdMatSau: "tutors/uv-036/cccd-sau.pdf",
    diaChi: "Phường 25, Bình Thạnh, TP.HCM",
    nienKhoa: "2022",
    donViCongTac: null,
    laGiaoVienCongLap: false,
    soLopToiDa: 5,
    gioiThieu:
      "Mong muốn đồng hành cùng học viên mất gốc, xây dựng nền tảng và phương pháp tự học. Có thể dạy thứ 2, 4, 6 từ 18:00–21:00.",
    kinhNghiem: "2 năm gia sư tại nhà",
    taiKhoanNganHang: null,
    ngayDuyet: null,
    nguoiDuyet: null,
    lyDoTuChoi: null,
    lichRanh: [
      { id: 1, thu: 1, gioBatDau: "18:30", gioKetThuc: "20:00" },
      { id: 2, thu: 3, gioBatDau: "18:30", gioKetThuc: "20:00" },
      { id: 3, thu: 5, gioBatDau: "18:30", gioKetThuc: "20:00" },
    ],
    hoSoNangLuc: [
      {
        id: 1,
        loai: LoaiHoSoNangLuc.BANG_TOT_NGHIEP,
        ten: "Bang_tot_nghiep.pdf",
        noiCap: "ĐH Sư phạm TP.HCM",
        ngayCap: "2024-06-15",
        ngayHetHan: null,
        tep: "tutors/uv-036/bang-tot-nghiep.pdf",
        trangThai: TrangThaiHoSoNangLuc.CHUA_XAC_MINH,
      },
      {
        id: 2,
        loai: LoaiHoSoNangLuc.CHUNG_CHI_KHAC,
        ten: "Bang_diem.pdf",
        noiCap: "ĐH Sư phạm TP.HCM",
        ngayCap: "2024-06-15",
        ngayHetHan: null,
        tep: "tutors/uv-036/bang-diem.pdf",
        trangThai: TrangThaiHoSoNangLuc.CHUA_XAC_MINH,
      },
    ],
  },
  18: {
    ...MOCK_TUTORS_LIST[3],
    soCccdDaChe: "079******128",
    zalo: "0902345678",
    choPhepTuKetNoi: true,
    anhCccdMatTruoc: "tutors/gs00018/cccd-truoc.pdf",
    anhCccdMatSau: "tutors/gs00018/cccd-sau.pdf",
    diaChi: "Phường 14, Bình Thạnh, TP.HCM",
    nienKhoa: "2016–2020",
    donViCongTac: null,
    laGiaoVienCongLap: false,
    soLopToiDa: 5,
    gioiThieu:
      "Tôi chia nhỏ bài toán, giúp học viên hiểu bản chất và tự giải thích cách làm. Mỗi buổi có mục tiêu rõ ràng và bài tập vừa sức.",
    kinhNghiem: "4 năm",
    taiKhoanNganHang: {
      nganHang: "Vietcombank",
      soTaiKhoanDaChe: "******7654",
      chuTaiKhoan: "Nguyễn Minh Anh",
    },
    ngayDuyet: "2024-08-12T10:00:00Z",
    nguoiDuyet: "Phạm Ngọc Linh",
    lyDoTuChoi: null,
    lichRanh: [
      { id: 101, thu: 2, gioBatDau: "17:00", gioKetThuc: "18:30" },
      { id: 102, thu: 4, gioBatDau: "17:00", gioKetThuc: "18:30" },
      { id: 103, thu: 5, gioBatDau: "17:00", gioKetThuc: "18:30" },
      { id: 104, thu: 6, gioBatDau: "17:00", gioKetThuc: "18:30" },
      { id: 105, thu: 6, gioBatDau: "18:30", gioKetThuc: "20:00" },
      { id: 106, thu: 1, gioBatDau: "20:00", gioKetThuc: "21:30" },
      { id: 107, thu: 2, gioBatDau: "20:00", gioKetThuc: "21:30" },
      { id: 108, thu: 3, gioBatDau: "20:00", gioKetThuc: "21:30" },
      { id: 109, thu: 4, gioBatDau: "20:00", gioKetThuc: "21:30" },
      { id: 110, thu: 6, gioBatDau: "20:00", gioKetThuc: "21:30" },
    ],
    hoSoNangLuc: [
      {
        id: 11,
        loai: LoaiHoSoNangLuc.BANG_TOT_NGHIEP,
        ten: "Bằng tốt nghiệp.pdf",
        noiCap: "ĐH Sư phạm TP.HCM",
        ngayCap: "2020-07-01",
        ngayHetHan: null,
        tep: "tutors/gs00018/bang-tot-nghiep.pdf",
        trangThai: TrangThaiHoSoNangLuc.DA_XAC_MINH,
      },
    ],
  },
};

export function getMockTutorDetail(id: number): TutorDetailDto {
  if (MOCK_TUTOR_DETAILS[id]) return MOCK_TUTOR_DETAILS[id];
  const base = MOCK_TUTORS_LIST.find((t) => t.id === id) ?? MOCK_TUTORS_LIST[0];
  return {
    ...base,
    soCccdDaChe: "079******999",
    zalo: null,
    choPhepTuKetNoi: true,
    anhCccdMatTruoc: `tutors/${base.ma.toLowerCase()}/cccd-truoc.pdf`,
    anhCccdMatSau: `tutors/${base.ma.toLowerCase()}/cccd-sau.pdf`,
    diaChi: `${base.khuVucNhanDay[0] ?? "Bình Thạnh"}, TP.HCM`,
    nienKhoa: "2021",
    donViCongTac: null,
    laGiaoVienCongLap: false,
    soLopToiDa: 5,
    gioiThieu: "Tận tâm, bám sát chương trình và rèn kỹ năng tự học cho học viên.",
    kinhNghiem: "3 năm gia sư",
    taiKhoanNganHang: null,
    ngayDuyet: base.trangThai === TrangThaiGiaSu.DANG_HOAT_DONG ? "2026-10-25T10:00:00Z" : null,
    nguoiDuyet: base.trangThai === TrangThaiGiaSu.DANG_HOAT_DONG ? "Phạm Ngọc Linh" : null,
    lyDoTuChoi:
      base.trangThai === TrangThaiGiaSu.BI_TU_CHOI
        ? "Minh chứng bằng cấp chưa rõ nét, vui lòng chụp lại bản gốc."
        : null,
    lichRanh: [
      { id: 201, thu: 2, gioBatDau: "18:30", gioKetThuc: "20:00" },
      { id: 202, thu: 4, gioBatDau: "18:30", gioKetThuc: "20:00" },
    ],
    hoSoNangLuc: [
      {
        id: 21,
        loai: LoaiHoSoNangLuc.BANG_TOT_NGHIEP,
        ten: "Bang_tot_nghiep.pdf",
        noiCap: base.truongDaoTao,
        ngayCap: "2023-06-15",
        ngayHetHan: null,
        tep: `tutors/${base.ma.toLowerCase()}/bang-tot-nghiep.pdf`,
        trangThai:
          base.trangThai === TrangThaiGiaSu.DANG_HOAT_DONG
            ? TrangThaiHoSoNangLuc.DA_XAC_MINH
            : TrangThaiHoSoNangLuc.CHUA_XAC_MINH,
      },
    ],
  };
}
