import { BadRequestException } from '@nestjs/common';

export interface KhungGio {
  thu: number;
  gioBatDau: string;
  gioKetThuc: string;
}

const GIO_PHUT = /^(\d{2}):(\d{2})$/;
const LECH_MUI_GIO_VN_MS = 7 * 60 * 60 * 1000;

/** 'HH:mm' → số phút từ 00:00. */
export function phutTrongNgay(gio: string): number {
  const khop = GIO_PHUT.exec(gio);
  if (!khop) throw new BadRequestException(`Giờ không hợp lệ: ${gio}`);
  return Number(khop[1]) * 60 + Number(khop[2]);
}

/** Cộng thêm số ngày dương/âm vào chuỗi 'YYYY-MM-DD'. */
export function congNgay(ngay: string, soNgay: number): string {
  const d = new Date(`${ngay}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + soNgay);
  return d.toISOString().slice(0, 10);
}

/** 00:00:00 giờ Việt Nam (+07:00) của ngày 'YYYY-MM-DD' → Date UTC. */
export function dauNgayVietNam(ngay: string): Date {
  return new Date(
    new Date(`${ngay}T00:00:00.000Z`).getTime() - LECH_MUI_GIO_VN_MS,
  );
}

/** Ngày 'YYYY-MM-DD' + giờ 'HH:mm' (giờ Việt Nam) → Date UTC. */
export function ngayGioVietNamSangDate(ngay: string, gio: string): Date {
  return new Date(dauNgayVietNam(ngay).getTime() + phutTrongNgay(gio) * 60_000);
}

/** Cột TIME(0) (Prisma đọc UTC 1970-01-01) → 'HH:mm'. */
export function timeSangChuoi(gio: Date): string {
  const h = String(gio.getUTCHours()).padStart(2, '0');
  const m = String(gio.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/** 'HH:mm' → Date 1970-01-01 UTC để ghi cột @db.Time(0). */
export function chuoiSangTime(gio: string): Date {
  const phut = phutTrongNgay(gio);
  const h = String(Math.floor(phut / 60)).padStart(2, '0');
  const m = String(phut % 60).padStart(2, '0');
  return new Date(`1970-01-01T${h}:${m}:00.000Z`);
}

/** Kỳ tháng 'YYYY-MM' theo giờ Việt Nam (dùng cho kyThuLao). */
export function kyThangTaiVietNam(moc: Date): string {
  return new Date(moc.getTime() + LECH_MUI_GIO_VN_MS).toISOString().slice(0, 7);
}

/** Cột DATE: 'YYYY-MM-DD' → Date 00:00 UTC, không lệch ngày theo múi giờ máy chủ. */
export function ngaySangDate(ngay: string): Date {
  return new Date(`${ngay}T00:00:00.000Z`);
}

export function dateSangNgay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Lùi kỳ tháng 'YYYY-MM' đi soThang tháng. */
export function luiKyThang(kyThang: string, soThang: number): string {
  const [nam, thang] = kyThang.split('-').map(Number);
  return new Date(Date.UTC(nam, thang - 1 - soThang, 1))
    .toISOString()
    .slice(0, 7);
}

/** Khoảng [tu, den) của kỳ tháng 'YYYY-MM' theo giờ Việt Nam. */
export function khoangKyThang(kyThang: string): { tu: Date; den: Date } {
  const [nam, thang] = kyThang.split('-').map(Number);
  return {
    tu: new Date(Date.UTC(nam, thang - 1, 1) - LECH_MUI_GIO_VN_MS),
    den: new Date(Date.UTC(nam, thang, 1) - LECH_MUI_GIO_VN_MS),
  };
}

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function homNayTaiVietNam(bayGio = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(bayGio);
}

/** Tính tuổi theo cặp chuỗi ngày YYYY-MM-DD (ngày sinh và ngày hiện tại). */
export function tinhTuoi(ngaySinh: string, homNay: string): number {
  const [namSinh, thangSinh, ngayS] = ngaySinh.split('-').map(Number);
  const [namNay, thangNay, ngayN] = homNay.split('-').map(Number);
  const chuaToiSinhNhat =
    thangNay < thangSinh || (thangNay === thangSinh && ngayN < ngayS);
  return namNay - namSinh - (chuaToiSinhNhat ? 1 : 0);
}

function tenThu(thu: number): string {
  return thu === 7 ? 'Chủ nhật' : `Thứ ${thu + 1}`;
}

/**
 * Giờ kết thúc phải sau giờ bắt đầu; các khung cùng thứ không chồng nhau.
 * Hai khung chạm mép (18:00–19:30 và 19:30–21:00) được phép.
 */
export function kiemTraKhungGio(khungGio: readonly KhungGio[]): void {
  const theoThu = new Map<number, { bd: number; kt: number; nhan: string }[]>();
  for (const khung of khungGio) {
    const bd = phutTrongNgay(khung.gioBatDau);
    const kt = phutTrongNgay(khung.gioKetThuc);
    const nhan = `${tenThu(khung.thu)} ${khung.gioBatDau}–${khung.gioKetThuc}`;
    if (kt <= bd) {
      throw new BadRequestException(
        `Khung ${nhan}: giờ kết thúc phải sau giờ bắt đầu`,
      );
    }
    const dsThu = theoThu.get(khung.thu) ?? [];
    dsThu.push({ bd, kt, nhan });
    theoThu.set(khung.thu, dsThu);
  }
  for (const dsThu of theoThu.values()) {
    dsThu.sort((a, b) => a.bd - b.bd);
    for (let i = 1; i < dsThu.length; i += 1) {
      if (dsThu[i].bd < dsThu[i - 1].kt) {
        throw new BadRequestException(
          `Khung giờ bị chồng nhau: ${dsThu[i - 1].nhan} và ${dsThu[i].nhan}`,
        );
      }
    }
  }
}

// Khoảng hiệu lực [từ ngày, đến ngày) của phân công.
export function dangHieuLuc(ngay = ngaySangDate(homNayTaiVietNam())) {
  return {
    hieuLucTuNgay: { lte: ngay },
    OR: [{ hieuLucDenNgay: null }, { hieuLucDenNgay: { gt: ngay } }],
  };
}
