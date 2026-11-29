import { BadRequestException } from '@nestjs/common';

export interface KhungGio {
  thu: number;
  gioBatDau: string;
  gioKetThuc: string;
}

const GIO_PHUT = /^(\d{2}):(\d{2})$/;

/** 'HH:mm' → số phút từ 00:00. */
export function phutTrongNgay(gio: string): number {
  const khop = GIO_PHUT.exec(gio);
  if (!khop) throw new BadRequestException(`Giờ không hợp lệ: ${gio}`);
  return Number(khop[1]) * 60 + Number(khop[2]);
}

/** Cột DATE: 'YYYY-MM-DD' → Date 00:00 UTC, không lệch ngày theo múi giờ máy chủ. */
export function ngaySangDate(ngay: string): Date {
  return new Date(`${ngay}T00:00:00.000Z`);
}

export function dateSangNgay(date: Date): string {
  return date.toISOString().slice(0, 10);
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
