import { HinhThucDay, TrangThaiGiaSu } from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { type KhungGio, phutTrongNgay } from '../../common/ngay-gio.js';

/**
 * Tiêu chí ghép gia sư (Mục 6.3, Bảng 16 – phạm vi MVP) viết dạng hàm thuần
 * để test không cần Nest/DB. Service chỉ nạp dữ liệu rồi gọi các hàm này.
 */

const PHUT_MOT_NGAY = 24 * 60;
const LECH_MUI_GIO_VN_MS = 7 * 60 * 60 * 1000;

/** Khoảng lặp hằng tuần [bd, kt), tính bằng phút trong ngày giờ Việt Nam; thu theo ISO. */
export interface KhoangTuan {
  thu: number;
  bd: number;
  kt: number;
}

/** Khoảng gia sư đã có lịch dạy; địa điểm dùng để xét đệm di chuyển. */
export interface KhoangBan extends KhoangTuan {
  hinhThuc: HinhThucHoc;
  diaDiem: string | null;
  /** Ngày cụ thể 'YYYY-MM-DD' (giờ VN) của buổi lẻ; không có = lặp hằng tuần. */
  ngay?: string;
}

export interface KhoangNgay extends KhoangTuan {
  ngay: string;
}

export interface NhuCauGhep {
  capHoc: CapHoc;
  hinhThuc: HinhThucHoc;
  diaChi: string | null;
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  khungGioMongMuon: KhungGio[];
  nganSachMoiBuoi: number | null;
  /** Ngày PH muốn bắt đầu ('YYYY-MM-DD'); null nếu bắt đầu sớm nhất có thể. */
  ngayMuonBatDau?: string | null;
  /** Thời điểm xét hiện tại; dùng để xác định tuần đầu tiên khi đối chiếu buổi lẻ. */
  bayGio?: Date;
}

export interface UngVienGhep {
  trangThai: TrangThaiGiaSu;
  /** Có tài khoản đăng nhập và không bị khóa (Bảng 15); không có thì không trả lời được lời mời. */
  taiKhoanHoatDong: boolean;
  daCoDeXuat: boolean;
  /** Các cấp gia sư dạy môn của yêu cầu; null nếu không dạy môn này. */
  capDayMon: readonly string[] | null;
  hinhThucDay: HinhThucDay;
  khuVucNhanDay: readonly string[];
  lichRanh: readonly KhoangTuan[];
  lichBan: readonly KhoangBan[];
  soLopDangDay: number;
  /** Giới hạn lớp riêng của gia sư; null thì dùng tham số chung. */
  soLopToiDaRieng: number | null;
}

export interface ThamSoXet {
  soLopToiDa: number;
  demPhut: number;
}

export interface KetQuaXet {
  /** Rỗng = đủ mọi tiêu chí cứng. */
  lyDoLoai: string[];
  khungGioKhop: KhungGio[];
  /** Khu vực nhận dạy khớp với địa điểm học; null khi ONLINE hoặc không khớp. */
  khuVuc: string | null;
  soLopToiDa: number;
}

// ---------- Khoảng thời gian ----------

/** Cột Json YeuCau.khungGioMongMuon, do RequestsService chuẩn hóa khi ghi. */
export function docKhungGio(json: unknown): KhungGio[] {
  return Array.isArray(json) ? (json as KhungGio[]) : [];
}

export function khoangTuanCuaKhung(khung: KhungGio): KhoangTuan {
  return {
    thu: khung.thu,
    bd: phutTrongNgay(khung.gioBatDau),
    kt: phutTrongNgay(khung.gioKetThuc),
  };
}

export function congNgay(ngay: string, soNgay: number): string {
  const d = new Date(`${ngay}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + soNgay);
  return d.toISOString().slice(0, 10);
}

export function dauNgayVietNam(ngay: string): Date {
  return new Date(
    new Date(`${ngay}T00:00:00.000Z`).getTime() - LECH_MUI_GIO_VN_MS,
  );
}

function ngayGioVietNam(moc: Date): { ngay: string; phut: number } {
  const gioVn = new Date(moc.getTime() + LECH_MUI_GIO_VN_MS);
  return {
    ngay: gioVn.toISOString().slice(0, 10),
    phut: gioVn.getUTCHours() * 60 + gioVn.getUTCMinutes(),
  };
}

/** Buổi học cụ thể (UTC) → khoảng theo thứ và giờ Việt Nam; buổi qua nửa đêm được tách. */
export function khoangTuanCuaBuoi(batDau: Date, ketThuc: Date): KhoangTuan[] {
  const gioVn = new Date(batDau.getTime() + LECH_MUI_GIO_VN_MS);
  const bd = gioVn.getUTCHours() * 60 + gioVn.getUTCMinutes();
  const kt = bd + Math.round((ketThuc.getTime() - batDau.getTime()) / 60_000);
  const thu = gioVn.getUTCDay() || 7;
  if (kt <= PHUT_MOT_NGAY) return [{ thu, bd, kt }];
  return [
    { thu, bd, kt: PHUT_MOT_NGAY },
    { thu: (thu % 7) + 1, bd: 0, kt: kt - PHUT_MOT_NGAY },
  ];
}

/** Buổi học cụ thể (UTC) → khoảng kèm ngày lịch Việt Nam ('YYYY-MM-DD'). */
export function khoangNgayCuaBuoi(batDau: Date, ketThuc: Date): KhoangNgay[] {
  const { ngay } = ngayGioVietNam(batDau);
  return khoangTuanCuaBuoi(batDau, ketThuc).map((k, i) => ({
    ...k,
    ngay: i === 0 ? ngay : congNgay(ngay, i),
  }));
}

/** Nối các khung chạm mép hoặc chồng nhau cùng thứ; kết quả sắp theo thứ rồi giờ. */
export function gopKhoangRanh(khoang: readonly KhoangTuan[]): KhoangTuan[] {
  const daGop: KhoangTuan[] = [];
  const daSap = [...khoang].sort((a, b) => a.thu - b.thu || a.bd - b.bd);
  for (const k of daSap) {
    const cuoi = daGop.at(-1);
    if (cuoi && cuoi.thu === k.thu && k.bd <= cuoi.kt) {
      cuoi.kt = Math.max(cuoi.kt, k.kt);
    } else {
      daGop.push({ thu: k.thu, bd: k.bd, kt: k.kt });
    }
  }
  return daGop;
}

/** Mỗi lớp tối đa 1 buổi/ngày (Mục 6.5) nên hai khung cùng thứ chỉ tính một buổi. */
export function soNgayKhac(khung: readonly { thu: number }[]): number {
  return new Set(khung.map((k) => k.thu)).size;
}

/** Ngày đầu tiên khung giờ có thể diễn ra tính từ max(hôm nay, ngayMuonBatDau). */
function ngayDauTienCuaKhung(
  khung: KhoangTuan,
  nhuCau: Pick<NhuCauGhep, 'thoiLuongPhut' | 'ngayMuonBatDau' | 'bayGio'>,
): string | null {
  const homNay = nhuCau.bayGio ? ngayGioVietNam(nhuCau.bayGio) : null;
  const ngayMongMuon = nhuCau.ngayMuonBatDau ?? null;
  const ngayTu =
    homNay && ngayMongMuon
      ? ngayMongMuon > homNay.ngay
        ? ngayMongMuon
        : homNay.ngay
      : (ngayMongMuon ?? homNay?.ngay ?? null);
  if (!ngayTu) return null;

  const thuNgayTu = new Date(`${ngayTu}T00:00:00.000Z`).getUTCDay() || 7;
  let lechNgay = (khung.thu - thuNgayTu + 7) % 7;
  if (
    lechNgay === 0 &&
    homNay &&
    ngayTu === homNay.ngay &&
    khung.kt - Math.max(khung.bd, homNay.phut) < nhuCau.thoiLuongPhut
  ) {
    lechNgay = 7;
  }
  return congNgay(ngayTu, lechNgay);
}

function truKhoang(
  cacKhoang: readonly { bd: number; kt: number }[],
  camBd: number,
  camKt: number,
): { bd: number; kt: number }[] {
  if (camKt <= camBd) return [...cacKhoang];
  const ketQua: { bd: number; kt: number }[] = [];
  for (const { bd, kt } of cacKhoang) {
    if (camKt <= bd || camBd >= kt) {
      ketQua.push({ bd, kt });
      continue;
    }
    if (camBd > bd) ketQua.push({ bd, kt: camBd });
    if (camKt < kt) ketQua.push({ bd: camKt, kt });
  }
  return ketQua;
}

/**
 * Các khung mong muốn gia sư dạy được: tồn tại cửa sổ con dài thoiLuongPhut nằm
 * trong (khung ∩ lịch rảnh) và ngoài mọi khoảng bận đã mở rộng đệm di chuyển
 * (Mục 6.5, Bảng 17). Buổi lẻ chỉ xét trên ngày thực tế của tuần bắt đầu.
 */
function timKhungDayDuoc(
  nhuCau: NhuCauGhep,
  giaSu: Pick<UngVienGhep, 'lichRanh' | 'lichBan'>,
  demPhut: number,
): KhungGio[] {
  const ranh = gopKhoangRanh(giaSu.lichRanh);
  return nhuCau.khungGioMongMuon.filter((khungGio) => {
    const k = khoangTuanCuaKhung(khungGio);
    if (k.kt - k.bd < nhuCau.thoiLuongPhut) return false;
    const ngayKhung = ngayDauTienCuaKhung(k, nhuCau);
    let conTrong = ranh
      .filter((r) => r.thu === k.thu)
      .map((r) => ({ bd: Math.max(k.bd, r.bd), kt: Math.min(k.kt, r.kt) }))
      .filter((w) => w.kt - w.bd >= nhuCau.thoiLuongPhut);
    if (conTrong.length === 0) return false;

    for (const b of giaSu.lichBan) {
      if (b.thu !== k.thu) continue;
      if (b.ngay !== undefined && ngayKhung !== null && b.ngay !== ngayKhung) {
        continue;
      }
      const canDem =
        nhuCau.hinhThuc === HinhThucHoc.TAI_NHA &&
        b.hinhThuc === HinhThucHoc.TAI_NHA &&
        chuanHoaDiaDanh(nhuCau.diaChi ?? '') !==
          chuanHoaDiaDanh(b.diaDiem ?? '');
      const dem = canDem ? demPhut : 0;
      conTrong = truKhoang(conTrong, b.bd - dem, b.kt + dem);
    }
    return conTrong.some((w) => w.kt - w.bd >= nhuCau.thoiLuongPhut);
  });
}

// ---------- Hình thức, khu vực ----------

function hinhThucKhop(hinhThuc: HinhThucHoc, day: HinhThucDay): boolean {
  return day === HinhThucDay.CA_HAI || (day as string) === (hinhThuc as string);
}

/** Các hình thức dạy nhận được hình thức học của yêu cầu (lọc sơ bộ ở DB). */
export function hinhThucDayPhuHop(hinhThuc: HinhThucHoc): HinhThucDay[] {
  return Object.values(HinhThucDay).filter((d) => hinhThucKhop(hinhThuc, d));
}

/** "P. Bình Thạnh" → "phuong binh thanh": bỏ dấu, viết thường, mở rộng P./Q./TP. */
function chuanHoaDiaDanh(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\bp\./g, 'phuong ')
    .replace(/\bq\./g, 'quan ')
    .replace(/\btp\./g, 'tp ')
    .replace(/\bthanh pho\b/g, 'tp')
    .replace(/\bthi (xa|tran)\b/g, 'thi$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const TIEN_TO_HANH_CHINH = new Set([
  'phuong',
  'xa',
  'thixa',
  'thitran',
  'quan',
  'huyen',
  'tp',
]);
/** Từ được phép đứng ngay sau tên khu vực trong cùng một đoạn địa chỉ. */
const TU_KET_THUC = new Set([...TIEN_TO_HANH_CHINH, 'tphcm', 'hcm', 'tinh']);

function doanThuocKhuVuc(doan: string, khuVuc: string): boolean {
  const tuDoan = chuanHoaDiaDanh(doan).split(' ');
  const tuKhuVuc = chuanHoaDiaDanh(khuVuc).split(' ');
  const coTienTo = tuKhuVuc.length > 1 && TIEN_TO_HANH_CHINH.has(tuKhuVuc[0]);
  const ten = coTienTo ? tuKhuVuc.slice(1) : tuKhuVuc;
  const tenLaSo = ten.length === 1 && /^\d+$/.test(ten[0]);

  return tuDoan.some((_, i) => {
    if (!ten.every((tu, j) => tuDoan[i + j] === tu)) return false;
    const truoc = tuDoan[i - 1];
    const sau = tuDoan[i + ten.length];
    // Có tiền tố ("Phường Bình Thạnh", "Quận 1") hoặc tên là số thì phải khớp đúng tiền tố.
    const truocHopLe =
      coTienTo || tenLaSo
        ? coTienTo && truoc === tuKhuVuc[0]
        : truoc === undefined || TIEN_TO_HANH_CHINH.has(truoc);
    // "Tân Sơn" không được khớp "Tân Sơn Nhì".
    const sauHopLe = sau === undefined || TU_KET_THUC.has(sau);
    return truocHopLe && sauHopLe;
  });
}

/** Khu vực nhận dạy đầu tiên chứa địa chỉ học; địa chỉ phân đoạn bằng dấu phẩy. */
export function khuVucKhop(
  diaChi: string | null,
  khuVucNhanDay: readonly string[],
): string | null {
  if (!diaChi?.trim()) return null;
  const cacDoan = diaChi.split(',');
  return (
    khuVucNhanDay.find(
      (kv) =>
        chuanHoaDiaDanh(kv) !== '' &&
        cacDoan.some((doan) => doanThuocKhuVuc(doan, kv)),
    ) ?? null
  );
}

// ---------- Tiêu chí cứng ----------

export function xetTieuChiCung(
  nhuCau: NhuCauGhep,
  ungVien: UngVienGhep,
  thamSo: ThamSoXet,
): KetQuaXet {
  const lyDoLoai: string[] = [];
  const taiNha = nhuCau.hinhThuc === HinhThucHoc.TAI_NHA;
  const khuVuc = taiNha
    ? khuVucKhop(nhuCau.diaChi, ungVien.khuVucNhanDay)
    : null;
  const soLopToiDa = ungVien.soLopToiDaRieng ?? thamSo.soLopToiDa;
  const khungGioKhop = timKhungDayDuoc(nhuCau, ungVien, thamSo.demPhut);

  if (ungVien.trangThai !== TrangThaiGiaSu.DANG_HOAT_DONG) {
    lyDoLoai.push('không còn hoạt động');
  }
  if (!ungVien.taiKhoanHoatDong) lyDoLoai.push('tài khoản không hoạt động');
  if (ungVien.daCoDeXuat) lyDoLoai.push('đã có đề xuất ở yêu cầu này');
  if (!ungVien.capDayMon?.includes(nhuCau.capHoc)) {
    lyDoLoai.push('không dạy môn này ở cấp học của yêu cầu');
  }
  if (!hinhThucKhop(nhuCau.hinhThuc, ungVien.hinhThucDay)) {
    lyDoLoai.push('không nhận hình thức học này');
  }
  if (taiNha && khuVuc === null) {
    lyDoLoai.push('địa điểm học ngoài khu vực nhận dạy');
  }
  if (soNgayKhac(khungGioKhop) < nhuCau.soBuoiMoiTuan) {
    lyDoLoai.push('không đủ khung giờ dạy được');
  }
  if (ungVien.soLopDangDay >= soLopToiDa) {
    lyDoLoai.push('đã đủ số lớp tối đa');
  }
  return { lyDoLoai, khungGioKhop, khuVuc, soLopToiDa };
}

/**
 * Kiểm tra lại lúc gia sư NHAN: phải khai báo tài khoản nhận thù lao và còn đủ
 * toàn bộ tiêu chí cứng (trừ daCoDeXuat vì chính đề xuất này đang được nhận).
 * Trả về thông báo lỗi, null nếu nhận được.
 */
export function kiemTraNhanLop(
  nhuCau: NhuCauGhep,
  giaSu: Omit<UngVienGhep, 'daCoDeXuat'> & { coTaiKhoanNganHang: boolean },
  thamSo: ThamSoXet,
): string | null {
  if (!giaSu.coTaiKhoanNganHang) {
    return 'Bạn cần khai báo tài khoản nhận thù lao trước khi nhận lớp';
  }
  const { lyDoLoai } = xetTieuChiCung(
    nhuCau,
    { ...giaSu, daCoDeXuat: false },
    thamSo,
  );
  if (lyDoLoai.length > 0) {
    return `Không thể nhận lớp: ${lyDoLoai.join('; ')}`;
  }
  return null;
}

// ---------- Tiêu chí mềm và điểm ----------

/** Thù lao tính từ ngân sách = ngân sách × (1 − tỷ lệ phí dịch vụ). */
function thuLaoTuNganSach(nganSach: number, phiDichVuPhanTram: number): number {
  return (nganSach * (100 - phiDichVuPhanTram)) / 100;
}

export function vuotNganSach(
  nganSachMoiBuoi: number | null,
  thuLaoMongMuon: number | null,
  phiDichVuPhanTram: number,
): boolean | null {
  if (nganSachMoiBuoi === null || thuLaoMongMuon === null) return null;
  return thuLaoMongMuon > thuLaoTuNganSach(nganSachMoiBuoi, phiDichVuPhanTram);
}

export const DIEM_TRUNG_TINH = 50;
const SO_LOP_KINH_NGHIEM_TOI_DA = 5;

function diemThuLao(
  nganSachMoiBuoi: number,
  thuLaoMongMuon: number | null,
  phiDichVuPhanTram: number,
): number {
  if (thuLaoMongMuon === null) return DIEM_TRUNG_TINH;
  const nguong = thuLaoTuNganSach(nganSachMoiBuoi, phiDichVuPhanTram);
  if (thuLaoMongMuon <= nguong) return 100;
  if (nguong <= 0) return 0;
  const phanTramVuot = ((thuLaoMongMuon - nguong) / nguong) * 100;
  return Math.max(0, 100 - 2 * phanTramVuot);
}

/**
 * Điểm xếp hạng rút gọn cho MVP (Đức chốt 01/12): giữ tỷ lệ 25 : 15 : 10 của
 * Bảng 16 cho ba tiêu chí đã có dữ liệu → kinh nghiệm 50%, thù lao 30%, còn
 * trống lớp 20%. Yêu cầu không có ngân sách thì bỏ phần thù lao và chia lại.
 */
export function tinhDiemPhuHop(duLieu: {
  /** Số lớp đã/đang dạy cùng môn, cùng cấp. */
  soLopCungMonCap: number;
  soLopDangDay: number;
  soLopToiDa: number;
  nganSachMoiBuoi: number | null;
  thuLaoMongMuon: number | null;
  phiDichVuPhanTram: number;
}): number {
  const { soLopDangDay, soLopToiDa, nganSachMoiBuoi } = duLieu;
  const kinhNghiem =
    DIEM_TRUNG_TINH +
    10 * Math.min(duLieu.soLopCungMonCap, SO_LOP_KINH_NGHIEM_TOI_DA);
  const conTrong =
    soLopToiDa > 0
      ? Math.max(0, ((soLopToiDa - soLopDangDay) / soLopToiDa) * 100)
      : 0;
  const thanhPhan = [
    { diem: kinhNghiem, trongSo: 50 },
    { diem: conTrong, trongSo: 20 },
  ];
  if (nganSachMoiBuoi !== null) {
    thanhPhan.push({
      diem: diemThuLao(
        nganSachMoiBuoi,
        duLieu.thuLaoMongMuon,
        duLieu.phiDichVuPhanTram,
      ),
      trongSo: 30,
    });
  }
  const tongTrongSo = thanhPhan.reduce((t, p) => t + p.trongSo, 0);
  const tong = thanhPhan.reduce((t, p) => t + p.diem * p.trongSo, 0);
  // Cột diemPhuHop Decimal(5,2).
  return Math.round((tong / tongTrongSo) * 100) / 100;
}
