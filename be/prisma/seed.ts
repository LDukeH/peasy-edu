import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import {
  bamHmac,
  docKhoa,
  maHoa,
} from '../src/common/bao-mat/ma-hoa-du-lieu.js';
import { maTiepTheo } from '../src/common/ma-nghiep-vu.js';
import { taoBanGhiNhatKy } from '../src/common/nhat-ky.js';
import {
  HanhDongDeXuat,
  LOAI_DOI_TUONG_DE_XUAT,
  maDeXuat,
} from '../src/modules/matching/quy-tac-de-xuat.js';
import { tinhDiemPhuHop } from '../src/modules/matching/quy-tac-ghep.js';
import {
  HanhDongYeuCau,
  LOAI_DOI_TUONG_YEU_CAU,
} from '../src/modules/requests/quy-tac-yeu-cau.js';
import { QUAN_HE_BAN_THAN } from '../src/modules/students/quy-tac-hoc-vien.js';
import {
  HanhDongGiaSu,
  LOAI_DOI_TUONG_GIA_SU,
  gioSangDate,
  maHoSoNangLuc,
  maLichRanh,
  maMonDay,
  ngaySangDate,
} from '../src/modules/tutors/quy-tac-gia-su.js';

try {
  process.loadEnvFile('.env');
} catch {
  // Staging/Production đặt biến môi trường trực tiếp, không có file .env.
}

const prisma = new PrismaClient();

const vaiTroMacDinh: Prisma.VaiTroCreateManyInput[] = [
  {
    ma: 'QUAN_LY',
    ten: 'Quản lý',
    moTa: 'Gộp Chủ trung tâm, Quản trị viên và Kế toán trong MVP.',
  },
  {
    ma: 'DIEU_PHOI',
    ten: 'Nhân viên điều phối',
    moTa: 'Tiếp nhận yêu cầu, ghép gia sư, xếp lớp và theo dõi buổi học.',
  },
  { ma: 'GIA_SU', ten: 'Gia sư', moTa: 'Gia sư đã có tài khoản.' },
  {
    ma: 'PHU_HUYNH',
    ten: 'Phụ huynh',
    moTa: 'Phụ huynh; học viên dùng chung nhóm giao diện này trong MVP.',
  },
];

// Các môn được nêu trong Báo cáo Lần 1, Mục 4.2.6.
const monHocMacDinh: Prisma.MonHocCreateManyInput[] = [
  {
    ma: 'MH01',
    ten: 'Toán',
    nhom: 'VAN_HOA',
    capHocApDung: ['THCS', 'THPT'],
  },
  {
    ma: 'MH02',
    ten: 'Ngữ văn',
    nhom: 'VAN_HOA',
    capHocApDung: ['THCS', 'THPT'],
  },
  {
    ma: 'MH03',
    ten: 'Tiếng Anh',
    nhom: 'NGOAI_NGU',
    capHocApDung: ['THCS', 'THPT', 'DAI_HOC', 'NGUOI_DI_LAM'],
  },
  {
    ma: 'MH04',
    ten: 'IELTS',
    nhom: 'LUYEN_THI',
    capHocApDung: ['THPT', 'DAI_HOC', 'NGUOI_DI_LAM'],
  },
  {
    ma: 'MH05',
    ten: 'Piano',
    nhom: 'NANG_KHIEU_KY_NANG',
    capHocApDung: ['TIEU_HOC', 'THCS', 'THPT', 'DAI_HOC', 'NGUOI_DI_LAM'],
  },
];

/** Mật khẩu lấy từ biến môi trường để repo không chứa tài khoản đăng nhập được. */
async function seedTaiKhoanMau() {
  const matKhau = process.env.SEED_MAT_KHAU_MAU;
  if (!matKhau) {
    console.log('Bỏ qua tài khoản mẫu vì chưa đặt SEED_MAT_KHAU_MAU.');
    return;
  }
  const matKhauHash = await bcrypt.hash(matKhau, 12);

  await prisma.taiKhoan.upsert({
    where: { tenDangNhap: 'quanly01' },
    update: {},
    create: {
      tenDangNhap: 'quanly01',
      matKhauHash,
      vaiTro: { connect: { ma: 'QUAN_LY' } },
      nhanVien: {
        create: {
          ma: 'NV001',
          hoTen: 'Quản lý Mẫu',
          soDienThoai: '0900000001',
          email: 'quanly01@peasy.test',
        },
      },
    },
  });
  await prisma.taiKhoan.upsert({
    where: { tenDangNhap: 'dieuphoi01' },
    update: {},
    create: {
      tenDangNhap: 'dieuphoi01',
      matKhauHash,
      vaiTro: { connect: { ma: 'DIEU_PHOI' } },
      nhanVien: {
        create: {
          ma: 'NV002',
          hoTen: 'Điều phối Mẫu',
          soDienThoai: '0900000002',
          email: 'dieuphoi01@peasy.test',
        },
      },
    },
  });
  await prisma.taiKhoan.upsert({
    where: { tenDangNhap: '0900000003' },
    update: {},
    create: {
      tenDangNhap: '0900000003',
      matKhauHash,
      vaiTro: { connect: { ma: 'PHU_HUYNH' } },
      phuHuynh: {
        create: {
          ma: 'PH00001',
          hoTen: 'Phụ huynh Mẫu',
          soDienThoai: '0900000003',
          zalo: '0900000003',
        },
      },
    },
  });
  console.log('Đã kiểm tra 3 tài khoản mẫu.');
}

type CapHocMau = 'TIEU_HOC' | 'THCS' | 'THPT' | 'DAI_HOC' | 'NGUOI_DI_LAM';
type GiayToMau = {
  loai: string;
  ten: string;
  noiCap: string;
  ngayCap: string;
  ngayHetHan?: string;
};

interface GiaSuMau {
  hoTen: string;
  ngaySinh: string;
  gioiTinh: 'NAM' | 'NU';
  trinhDo: string;
  truongDaoTao: string;
  chuyenNganh: string;
  nienKhoa: string;
  donViCongTac?: string;
  laGiaoVienCongLap?: boolean;
  hinhThucDay: 'TAI_NHA' | 'ONLINE' | 'CA_HAI';
  khuVucNhanDay: string[];
  thuLaoMongMuon: number;
  gioiThieu: string;
  kinhNghiem: string;
  /** [mã môn, cấp dạy] – mã theo monHocMacDinh. */
  monDay: [string, CapHocMau[]][];
  /** [thứ ISO 1 = Thứ Hai … 7 = Chủ nhật, giờ bắt đầu, giờ kết thúc]. */
  lichRanh: [number, string, string][];
  giayTo: GiayToMau[];
  trangThai: 'DANG_HOAT_DONG' | 'CHO_DUYET' | 'BI_TU_CHOI';
  choPhepTuKetNoi?: boolean;
  /** Ngày nộp hồ sơ (thoiDiemGhiNhanDongY), giờ Việt Nam 09:00. */
  ngayNop: string;
  nganHang?: string;
  lyDoTuChoi?: string;
}

const theSinhVien = (truong: string, ngayCap = '2023-09-05'): GiayToMau => ({
  loai: 'THE_SINH_VIEN',
  ten: 'Thẻ sinh viên',
  noiCap: truong,
  ngayCap,
  ngayHetHan: '2027-06-30',
});
const bangTotNghiep = (ten: string, truong: string, ngayCap: string): GiayToMau => ({
  loai: 'BANG_TOT_NGHIEP',
  ten,
  noiCap: truong,
  ngayCap,
});

const DH_SU_PHAM = 'ĐH Sư phạm TP.HCM';
const DH_KHTN = 'ĐH Khoa học Tự nhiên – ĐHQG TP.HCM';
const DH_KHXH = 'ĐH Khoa học Xã hội và Nhân văn – ĐHQG TP.HCM';
const NHAC_VIEN = 'Nhạc viện TP.HCM';

/** 15 gia sư: 12 đang hoạt động, 2 chờ duyệt, 1 bị từ chối; đủ 5 môn mẫu, mọi cấp học. */
const giaSuMau: GiaSuMau[] = [
  {
    hoTen: 'Nguyễn Minh Khoa',
    ngaySinh: '2004-03-12',
    gioiTinh: 'NAM',
    trinhDo: 'Sinh viên',
    truongDaoTao: DH_KHTN,
    chuyenNganh: 'Toán học',
    nienKhoa: '2022–2026',
    hinhThucDay: 'CA_HAI',
    khuVucNhanDay: ['Bình Thạnh', 'Phú Nhuận'],
    thuLaoMongMuon: 180000,
    gioiThieu: 'Giảng chậm, chắc từng dạng bài, giao bài tập về nhà có chữa.',
    kinhNghiem: '2 năm kèm Toán lớp 8–10',
    monDay: [['MH01', ['THCS', 'THPT']]],
    lichRanh: [
      [1, '18:00', '21:00'],
      [3, '18:00', '21:00'],
      [5, '18:00', '21:00'],
    ],
    giayTo: [theSinhVien(DH_KHTN, '2022-09-05')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-01',
    nganHang: 'Vietcombank',
  },
  {
    hoTen: 'Trần Thu Hà',
    ngaySinh: '2003-11-02',
    gioiTinh: 'NU',
    trinhDo: 'Sinh viên',
    truongDaoTao: DH_SU_PHAM,
    chuyenNganh: 'Sư phạm Ngữ văn',
    nienKhoa: '2021–2025',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Gò Vấp', 'Phú Nhuận'],
    thuLaoMongMuon: 170000,
    gioiThieu: 'Rèn cách lập dàn ý và viết đoạn nghị luận.',
    kinhNghiem: 'Ôn thi vào lớp 10 môn Văn cho 6 học sinh',
    monDay: [['MH02', ['THCS', 'THPT']]],
    lichRanh: [
      [2, '18:30', '20:30'],
      [4, '18:30', '20:30'],
      [6, '08:00', '11:00'],
    ],
    giayTo: [bangTotNghiep('Bằng Cử nhân Sư phạm Ngữ văn', DH_SU_PHAM, '2025-07-20')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-03',
    nganHang: 'Techcombank',
  },
  {
    hoTen: 'Lê Quốc Bảo',
    ngaySinh: '1999-06-25',
    gioiTinh: 'NAM',
    trinhDo: 'Cử nhân',
    truongDaoTao: DH_KHXH,
    chuyenNganh: 'Ngôn ngữ Anh',
    nienKhoa: '2017–2021',
    hinhThucDay: 'ONLINE',
    khuVucNhanDay: [],
    thuLaoMongMuon: 300000,
    gioiThieu: 'Tập trung Speaking và Writing, có lộ trình theo band mục tiêu.',
    kinhNghiem: '4 năm dạy IELTS online',
    monDay: [
      ['MH03', ['THCS', 'THPT', 'DAI_HOC']],
      ['MH04', ['THPT', 'DAI_HOC', 'NGUOI_DI_LAM']],
    ],
    lichRanh: [
      [1, '19:30', '21:30'],
      [2, '19:30', '21:30'],
      [3, '19:30', '21:30'],
      [4, '19:30', '21:30'],
      [5, '19:30', '21:30'],
    ],
    giayTo: [
      bangTotNghiep('Bằng Cử nhân Ngôn ngữ Anh', DH_KHXH, '2021-08-10'),
      {
        loai: 'CHUNG_CHI_NGOAI_NGU',
        ten: 'IELTS Academic 8.0',
        noiCap: 'IDP Việt Nam',
        ngayCap: '2025-03-15',
        ngayHetHan: '2027-03-15',
      },
    ],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-05',
    nganHang: 'ACB',
  },
  {
    hoTen: 'Phạm Ngọc Ánh',
    ngaySinh: '1992-01-18',
    gioiTinh: 'NU',
    trinhDo: 'Giáo viên',
    truongDaoTao: DH_SU_PHAM,
    chuyenNganh: 'Sư phạm Toán',
    nienKhoa: '2010–2014',
    donViCongTac: 'THCS Nguyễn Du',
    laGiaoVienCongLap: true,
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Tân Bình'],
    thuLaoMongMuon: 250000,
    gioiThieu: 'Chỉ nhận học sinh ngoài trường đang công tác (TT 29/2024).',
    kinhNghiem: '10 năm dạy Toán THCS',
    monDay: [['MH01', ['THCS']]],
    lichRanh: [
      [6, '14:00', '17:00'],
      [7, '08:00', '11:00'],
    ],
    giayTo: [
      bangTotNghiep('Bằng Cử nhân Sư phạm Toán', DH_SU_PHAM, '2014-07-15'),
      {
        loai: 'XAC_NHAN_NOI_CONG_TAC',
        ten: 'Giấy xác nhận công tác',
        noiCap: 'THCS Nguyễn Du',
        ngayCap: '2026-09-01',
      },
    ],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-08',
    nganHang: 'BIDV',
  },
  {
    hoTen: 'Võ Hoàng Long',
    ngaySinh: '2002-09-09',
    gioiTinh: 'NAM',
    trinhDo: 'Sinh viên',
    truongDaoTao: NHAC_VIEN,
    chuyenNganh: 'Biểu diễn Piano',
    nienKhoa: '2020–2026',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Bình Thạnh', 'Thủ Đức'],
    thuLaoMongMuon: 220000,
    gioiThieu: 'Dạy piano cơ bản đến nâng cao, luyện thi chứng chỉ ABRSM.',
    kinhNghiem: '3 năm dạy piano cho thiếu nhi',
    monDay: [['MH05', ['TIEU_HOC', 'THCS', 'THPT']]],
    lichRanh: [
      [2, '17:00', '19:00'],
      [4, '17:00', '19:00'],
      [7, '14:00', '18:00'],
    ],
    giayTo: [theSinhVien(NHAC_VIEN, '2020-09-10')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-10',
    nganHang: 'Vietcombank',
  },
  {
    hoTen: 'Đặng Thùy Linh',
    ngaySinh: '1996-04-30',
    gioiTinh: 'NU',
    trinhDo: 'Thạc sĩ',
    truongDaoTao: DH_KHXH,
    chuyenNganh: 'Lý luận và phương pháp dạy học tiếng Anh',
    nienKhoa: '2019–2021',
    hinhThucDay: 'CA_HAI',
    khuVucNhanDay: ['Phú Nhuận', 'Bình Thạnh'],
    thuLaoMongMuon: 350000,
    gioiThieu: 'Luyện IELTS 6.5+ cho học sinh THPT và người đi làm.',
    kinhNghiem: '6 năm giảng dạy tại trung tâm Anh ngữ',
    monDay: [
      ['MH04', ['THPT', 'DAI_HOC', 'NGUOI_DI_LAM']],
      ['MH03', ['DAI_HOC', 'NGUOI_DI_LAM']],
    ],
    lichRanh: [
      [1, '19:00', '21:00'],
      [3, '19:00', '21:00'],
      [6, '09:00', '12:00'],
    ],
    giayTo: [
      bangTotNghiep('Bằng Thạc sĩ Lý luận và PPDH tiếng Anh', DH_KHXH, '2021-12-20'),
      {
        loai: 'CHUNG_CHI_NGOAI_NGU',
        ten: 'IELTS Academic 8.5',
        noiCap: 'British Council',
        ngayCap: '2025-06-01',
        ngayHetHan: '2027-06-01',
      },
    ],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-13',
    nganHang: 'MB Bank',
  },
  {
    hoTen: 'Bùi Gia Huy',
    ngaySinh: '2004-12-01',
    gioiTinh: 'NAM',
    trinhDo: 'Sinh viên',
    truongDaoTao: 'ĐH Bách khoa – ĐHQG TP.HCM',
    chuyenNganh: 'Khoa học Máy tính',
    nienKhoa: '2022–2026',
    hinhThucDay: 'ONLINE',
    khuVucNhanDay: [],
    thuLaoMongMuon: 200000,
    gioiThieu: 'Ôn thi THPT môn Toán, chữa đề theo cấu trúc mới.',
    kinhNghiem: 'Thủ khoa đầu vào khối A00, 1 năm dạy online',
    monDay: [['MH01', ['THPT']]],
    lichRanh: [
      [2, '20:00', '22:00'],
      [4, '20:00', '22:00'],
      [6, '20:00', '22:00'],
    ],
    giayTo: [theSinhVien('ĐH Bách khoa – ĐHQG TP.HCM', '2022-09-05')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-16',
  },
  {
    hoTen: 'Hoàng Mai Anh',
    ngaySinh: '2003-07-14',
    gioiTinh: 'NU',
    trinhDo: 'Sinh viên',
    truongDaoTao: DH_SU_PHAM,
    chuyenNganh: 'Sư phạm Tiếng Anh',
    nienKhoa: '2021–2025',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Gò Vấp', 'Tân Bình'],
    thuLaoMongMuon: 170000,
    gioiThieu: 'Củng cố ngữ pháp và từ vựng theo sách giáo khoa.',
    kinhNghiem: '2 năm kèm Tiếng Anh THCS',
    monDay: [['MH03', ['THCS', 'THPT']]],
    lichRanh: [
      [1, '17:30', '19:30'],
      [3, '17:30', '19:30'],
      [5, '17:30', '19:30'],
    ],
    giayTo: [bangTotNghiep('Bằng Cử nhân Sư phạm Tiếng Anh', DH_SU_PHAM, '2025-07-20')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-19',
    nganHang: 'VietinBank',
  },
  {
    hoTen: 'Ngô Đức Thịnh',
    ngaySinh: '1998-02-20',
    gioiTinh: 'NAM',
    trinhDo: 'Cử nhân',
    truongDaoTao: DH_KHXH,
    chuyenNganh: 'Văn học',
    nienKhoa: '2016–2020',
    hinhThucDay: 'ONLINE',
    khuVucNhanDay: [],
    thuLaoMongMuon: 190000,
    gioiThieu: 'Đọc hiểu và nghị luận văn học cho học sinh THPT.',
    kinhNghiem: '3 năm dạy Văn online',
    monDay: [['MH02', ['THCS', 'THPT']]],
    lichRanh: [
      [6, '19:00', '21:00'],
      [7, '19:00', '21:00'],
    ],
    giayTo: [bangTotNghiep('Bằng Cử nhân Văn học', DH_KHXH, '2020-08-01')],
    trangThai: 'DANG_HOAT_DONG',
    choPhepTuKetNoi: false,
    ngayNop: '2026-10-22',
    nganHang: 'Sacombank',
  },
  {
    hoTen: 'Lý Bảo Ngọc',
    ngaySinh: '1994-10-05',
    gioiTinh: 'NU',
    trinhDo: 'Giáo viên',
    truongDaoTao: NHAC_VIEN,
    chuyenNganh: 'Sư phạm Âm nhạc',
    nienKhoa: '2012–2016',
    donViCongTac: 'Trung tâm Âm nhạc Hòa Âm',
    laGiaoVienCongLap: false,
    hinhThucDay: 'CA_HAI',
    khuVucNhanDay: ['Bến Thành', 'Phú Nhuận'],
    thuLaoMongMuon: 280000,
    gioiThieu: 'Dạy piano mọi lứa tuổi, từ trẻ em đến người đi làm.',
    kinhNghiem: '9 năm dạy piano',
    monDay: [['MH05', ['TIEU_HOC', 'THCS', 'THPT', 'DAI_HOC', 'NGUOI_DI_LAM']]],
    lichRanh: [
      [1, '15:00', '18:00'],
      [3, '15:00', '18:00'],
    ],
    giayTo: [
      bangTotNghiep('Bằng Cử nhân Sư phạm Âm nhạc', NHAC_VIEN, '2016-07-01'),
      {
        loai: 'CHUNG_CHI_SU_PHAM',
        ten: 'Chứng chỉ nghiệp vụ sư phạm',
        noiCap: DH_SU_PHAM,
        ngayCap: '2017-05-10',
      },
    ],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-25',
    nganHang: 'Vietcombank',
  },
  {
    hoTen: 'Trương Khánh Vy',
    ngaySinh: '2004-05-22',
    gioiTinh: 'NU',
    trinhDo: 'Sinh viên',
    truongDaoTao: 'ĐH Kinh tế TP.HCM',
    chuyenNganh: 'Tài chính – Ngân hàng',
    nienKhoa: '2022–2026',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Bình Thạnh', 'Thủ Đức'],
    thuLaoMongMuon: 160000,
    gioiThieu: 'Kèm Toán và Tiếng Anh THCS, theo sát bài trên lớp.',
    kinhNghiem: '1 năm kèm học sinh lớp 6–7',
    monDay: [
      ['MH01', ['THCS']],
      ['MH03', ['THCS']],
    ],
    lichRanh: [
      [2, '18:00', '20:00'],
      [4, '18:00', '20:00'],
      [6, '14:00', '16:00'],
    ],
    giayTo: [theSinhVien('ĐH Kinh tế TP.HCM')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-10-28',
  },
  {
    hoTen: 'Phan Tuấn Kiệt',
    ngaySinh: '1995-08-08',
    gioiTinh: 'NAM',
    trinhDo: 'Thạc sĩ',
    truongDaoTao: DH_KHTN,
    chuyenNganh: 'Toán ứng dụng',
    nienKhoa: '2018–2020',
    hinhThucDay: 'CA_HAI',
    khuVucNhanDay: ['Tân Bình', 'Phú Nhuận'],
    thuLaoMongMuon: 320000,
    gioiThieu: 'Luyện thi chuyên Toán, học sinh giỏi THCS và THPT.',
    kinhNghiem: '7 năm luyện thi chuyên',
    monDay: [['MH01', ['THCS', 'THPT']]],
    lichRanh: [
      [1, '19:00', '21:00'],
      [2, '19:00', '21:00'],
      [3, '19:00', '21:00'],
      [4, '19:00', '21:00'],
    ],
    giayTo: [bangTotNghiep('Bằng Thạc sĩ Toán ứng dụng', DH_KHTN, '2020-11-30')],
    trangThai: 'DANG_HOAT_DONG',
    ngayNop: '2026-11-02',
    nganHang: 'Techcombank',
  },
  {
    hoTen: 'Đỗ Thanh Tâm',
    ngaySinh: '2005-01-27',
    gioiTinh: 'NU',
    trinhDo: 'Sinh viên',
    truongDaoTao: DH_SU_PHAM,
    chuyenNganh: 'Sư phạm Ngữ văn',
    nienKhoa: '2023–2027',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Gò Vấp'],
    thuLaoMongMuon: 150000,
    gioiThieu: 'Kèm Văn THCS, luyện chữ và chính tả.',
    kinhNghiem: 'Chưa có kinh nghiệm dạy kèm',
    monDay: [['MH02', ['THCS']]],
    lichRanh: [
      [6, '08:00', '10:00'],
      [7, '08:00', '10:00'],
    ],
    giayTo: [theSinhVien(DH_SU_PHAM, '2023-09-05')],
    trangThai: 'CHO_DUYET',
    ngayNop: '2026-11-24',
  },
  {
    hoTen: 'Mai Phương Thảo',
    ngaySinh: '2000-12-12',
    gioiTinh: 'NU',
    trinhDo: 'Cử nhân',
    truongDaoTao: 'ĐH Ngoại thương – Cơ sở II',
    chuyenNganh: 'Kinh tế đối ngoại',
    nienKhoa: '2018–2022',
    hinhThucDay: 'ONLINE',
    khuVucNhanDay: [],
    thuLaoMongMuon: 280000,
    gioiThieu: 'Luyện IELTS Reading và Listening.',
    kinhNghiem: '2 năm trợ giảng IELTS',
    monDay: [['MH04', ['THPT', 'DAI_HOC']]],
    lichRanh: [
      [1, '20:00', '22:00'],
      [3, '20:00', '22:00'],
      [5, '20:00', '22:00'],
    ],
    giayTo: [
      bangTotNghiep('Bằng Cử nhân Kinh tế đối ngoại', 'ĐH Ngoại thương', '2022-09-15'),
      {
        loai: 'CHUNG_CHI_NGOAI_NGU',
        ten: 'IELTS Academic 7.5',
        noiCap: 'IDP Việt Nam',
        ngayCap: '2025-10-20',
        ngayHetHan: '2027-10-20',
      },
    ],
    trangThai: 'CHO_DUYET',
    ngayNop: '2026-11-25',
  },
  {
    hoTen: 'Huỳnh Nhật Nam',
    ngaySinh: '2003-03-03',
    gioiTinh: 'NAM',
    trinhDo: 'Sinh viên',
    truongDaoTao: NHAC_VIEN,
    chuyenNganh: 'Piano',
    nienKhoa: '2021–2027',
    hinhThucDay: 'TAI_NHA',
    khuVucNhanDay: ['Bình Thạnh'],
    thuLaoMongMuon: 200000,
    gioiThieu: 'Dạy piano cơ bản cho học sinh THCS.',
    kinhNghiem: '1 năm',
    monDay: [['MH05', ['THCS']]],
    lichRanh: [[5, '18:00', '20:00']],
    giayTo: [theSinhVien(NHAC_VIEN, '2021-09-10')],
    trangThai: 'BI_TU_CHOI',
    ngayNop: '2026-11-10',
    lyDoTuChoi: 'Ảnh CCCD mặt sau bị mờ, vui lòng chụp lại và nộp hồ sơ mới',
  },
];

/** "Vũ Ngọc Hân" → "VU NGOC HAN" (tên chủ tài khoản ngân hàng). */
function khongDau(hoTen: string): string {
  return hoTen
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase();
}

/** Ngày YYYY-MM-DD lúc 09:00 giờ Việt Nam. */
const luc9GioSang = (ngay: string, congNgay = 0) =>
  new Date(Date.parse(`${ngay}T09:00:00+07:00`) + congNgay * 86_400_000);

/**
 * Gia sư mẫu: SĐT 09110000xx, CCCD 07920000xxxx, email giasuxx@peasy.test,
 * đăng nhập bằng SĐT + SEED_MAT_KHAU_MAU. Bỏ qua người đã có (theo SĐT) nên
 * chạy lại seed không tạo trùng. Cần khóa mã hóa giống máy chủ để API giải mã được.
 */
async function seedGiaSuMau() {
  const matKhau = process.env.SEED_MAT_KHAU_MAU;
  const khoaMaHoa = docKhoa(process.env.DATA_ENCRYPTION_KEY, 'DATA_ENCRYPTION_KEY');
  const khoaHmac = docKhoa(process.env.DATA_HMAC_KEY, 'DATA_HMAC_KEY');
  if (!matKhau || !khoaMaHoa || !khoaHmac) {
    console.log(
      'Bỏ qua gia sư mẫu vì chưa đặt đủ SEED_MAT_KHAU_MAU, DATA_ENCRYPTION_KEY, DATA_HMAC_KEY.',
    );
    return;
  }
  const matKhauHash = await bcrypt.hash(matKhau, 12);
  const monHoc = new Map(
    (await prisma.monHoc.findMany({ select: { id: true, ma: true } })).map(
      (mon) => [mon.ma, mon.id],
    ),
  );
  const nguoiDuyet = await prisma.nhanVien.findFirst({
    where: { taiKhoan: { tenDangNhap: 'dieuphoi01' } },
    select: { id: true, taiKhoanId: true },
  });

  let soTaoMoi = 0;
  for (const [i, mau] of giaSuMau.entries()) {
    const stt = String(i + 1).padStart(2, '0');
    const soDienThoai = `09110000${stt}`;
    const [daCoGiaSu, daCoTaiKhoan] = await Promise.all([
      prisma.giaSu.findUnique({ where: { soDienThoai }, select: { id: true } }),
      prisma.taiKhoan.findUnique({
        where: { tenDangNhap: soDienThoai },
        select: { id: true },
      }),
    ]);
    if (daCoGiaSu || daCoTaiKhoan) continue;

    const moiNhat = await prisma.giaSu.findFirst({
      where: { ma: { startsWith: 'GS' } },
      orderBy: { ma: 'desc' },
      select: { ma: true },
    });
    const ma = `GS${String(Number(moiNhat?.ma.slice(2) ?? 0) + 1).padStart(5, '0')}`;
    const soCccd = `07920000${String(i + 1).padStart(4, '0')}`;
    const daXuLy = mau.trangThai !== 'CHO_DUYET';
    const duocDuyet = mau.trangThai === 'DANG_HOAT_DONG';
    const ngayDuyet = daXuLy ? luc9GioSang(mau.ngayNop, 3) : null;

    await prisma.$transaction(async (tx) => {
      const giaSu = await tx.giaSu.create({
        data: {
          ma,
          hoTen: mau.hoTen,
          ngaySinh: ngaySangDate(mau.ngaySinh),
          gioiTinh: mau.gioiTinh,
          cccdMaHoa: maHoa(soCccd, khoaMaHoa),
          cccdHmac: bamHmac(soCccd, khoaHmac),
          anhCccdMatTruoc: `seed/gia-su/${ma}/cccd-mat-truoc.jpg`,
          anhCccdMatSau: `seed/gia-su/${ma}/cccd-mat-sau.jpg`,
          soDienThoai,
          email: `giasu${stt}@peasy.test`,
          zalo: soDienThoai,
          diaChi: `${mau.khuVucNhanDay[0] ?? 'Phú Nhuận'}, TP.HCM`,
          anhChanDung: `seed/gia-su/${ma}/chan-dung.jpg`,
          trinhDo: mau.trinhDo,
          truongDaoTao: mau.truongDaoTao,
          chuyenNganh: mau.chuyenNganh,
          nienKhoa: mau.nienKhoa,
          donViCongTac: mau.donViCongTac ?? null,
          laGiaoVienCongLap: mau.laGiaoVienCongLap ?? null,
          hinhThucDay: mau.hinhThucDay,
          khuVucNhanDay: mau.khuVucNhanDay,
          thuLaoMongMuon: mau.thuLaoMongMuon,
          gioiThieu: mau.gioiThieu,
          kinhNghiem: mau.kinhNghiem,
          trangThai: mau.trangThai,
          choPhepTuKetNoi: mau.choPhepTuKetNoi ?? true,
          dongYXuLyDuLieu: true,
          thoiDiemGhiNhanDongY: luc9GioSang(mau.ngayNop),
          taiKhoanNganHangMaHoa: mau.nganHang
            ? maHoa(
                JSON.stringify({
                  nganHang: mau.nganHang,
                  soTaiKhoan: `10${String(i + 1).padStart(8, '0')}`,
                  chuTaiKhoan: khongDau(mau.hoTen),
                }),
                khoaMaHoa,
              )
            : null,
          ...(daXuLy &&
            nguoiDuyet && { nguoiDuyet: { connect: { id: nguoiDuyet.id } } }),
          ngayDuyet,
          taiKhoan: {
            create: {
              tenDangNhap: soDienThoai,
              matKhauHash,
              vaiTro: { connect: { ma: 'GIA_SU' } },
            },
          },
          monDay: {
            create: mau.monDay.map(([maMon, capLop]) => {
              const monHocId = monHoc.get(maMon);
              if (!monHocId) throw new Error(`Thiếu môn ${maMon}, seed môn học trước`);
              return { ma: maMonDay(ma, maMon), monHocId, capLop };
            }),
          },
          lichRanh: {
            create: mau.lichRanh.map(([thu, gioBatDau, gioKetThuc]) => ({
              ma: maLichRanh(ma, { thu, gioBatDau, gioKetThuc }),
              thu,
              gioBatDau: gioSangDate(gioBatDau),
              gioKetThuc: gioSangDate(gioKetThuc),
            })),
          },
          hoSoNangLuc: {
            create: mau.giayTo.map((giayTo, j) => ({
              ma: maHoSoNangLuc(ma, j + 1),
              loai: giayTo.loai,
              ten: giayTo.ten,
              noiCap: giayTo.noiCap,
              ngayCap: ngaySangDate(giayTo.ngayCap),
              ngayHetHan: giayTo.ngayHetHan ? ngaySangDate(giayTo.ngayHetHan) : null,
              tep: `seed/gia-su/${ma}/giay-to-${j + 1}.jpg`,
              trangThai: duocDuyet ? 'DA_XAC_MINH' : 'CHUA_XAC_MINH',
              nguoiXacMinhId: duocDuyet ? (nguoiDuyet?.id ?? null) : null,
            })),
          },
        },
        select: { taiKhoanId: true },
      });

      // Lịch sử trạng thái giống luồng thật; lý do từ chối đọc từ bản ghi TU_CHOI.
      const nhatKy: Prisma.NhatKyThayDoiCreateManyInput[] = [
        {
          thoiDiem: luc9GioSang(mau.ngayNop),
          taiKhoanId: giaSu.taiKhoanId,
          hanhDong: HanhDongGiaSu.UNG_TUYEN,
          loaiDoiTuong: LOAI_DOI_TUONG_GIA_SU,
          maBanGhi: ma,
          truong: 'trangThai',
          giaTriMoi: 'CHO_DUYET',
        },
      ];
      if (ngayDuyet) {
        nhatKy.push({
          thoiDiem: ngayDuyet,
          taiKhoanId: nguoiDuyet?.taiKhoanId ?? null,
          hanhDong: duocDuyet ? HanhDongGiaSu.DUYET : HanhDongGiaSu.TU_CHOI,
          loaiDoiTuong: LOAI_DOI_TUONG_GIA_SU,
          maBanGhi: ma,
          truong: 'trangThai',
          giaTriCu: 'CHO_DUYET',
          giaTriMoi: mau.trangThai,
          lyDo: mau.lyDoTuChoi ?? null,
        });
      }
      await tx.nhatKyThayDoi.createMany({ data: nhatKy });
    });
    soTaoMoi += 1;
  }
  console.log(`Đã thêm ${soTaoMoi}/${giaSuMau.length} gia sư mẫu còn thiếu.`);
}

interface HoSoMau {
  /** SĐT gia sư mẫu 09110000xx (thứ tự trong giaSuMau). */
  giaSu: string;
  phuHuynh?: 'CHON' | 'TU_CHOI';
  giaSuTraLoi?: 'NHAN' | 'TU_CHOI';
  /** Lý do của bên từ chối. */
  lyDo?: string;
}

interface YeuCauMau {
  soDienThoai: string;
  /** Họ tên phụ huynh; bỏ trống = học viên thành niên tự đại diện. */
  phuHuynh?: string;
  hocVien: {
    hoTen: string;
    ngaySinh: string;
    capHoc: CapHocMau;
    khoiLop: string;
  };
  maMon: string;
  mucTieu: string;
  hinhThuc: 'TAI_NHA' | 'ONLINE';
  diaChi?: string;
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  khungGio: [number, string, string][];
  nganSachMoiBuoi: number;
  trangThai: 'DANG_TIM_GS' | 'DA_DE_XUAT' | 'DANG_HOC_THU';
  /** Đợt 1 theo thứ tự ưu tiên; rỗng = chưa gửi đợt nào. */
  dot1: HoSoMau[];
}

/** 5 yêu cầu ở các bước khác nhau của luồng ghép gia sư (sơ đồ B1). */
const yeuCauMau: YeuCauMau[] = [
  {
    // Chưa gửi đợt nào: gợi ý ra Trương Khánh Vy và Nguyễn Minh Khoa (vượt ngân sách).
    soDienThoai: '0912000001',
    phuHuynh: 'Đặng Kim Chi',
    hocVien: {
      hoTen: 'Đặng Gia Bảo',
      ngaySinh: '2013-05-20',
      capHoc: 'THCS',
      khoiLop: '8',
    },
    maMon: 'MH01',
    mucTieu: 'Lấy lại gốc hình học, chuẩn bị thi vào lớp 10',
    hinhThuc: 'TAI_NHA',
    diaChi: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    khungGio: [
      [1, '18:30', '20:00'],
      [2, '18:00', '19:30'],
      [3, '18:30', '20:00'],
      [4, '18:00', '19:30'],
    ],
    nganSachMoiBuoi: 200000,
    trangThai: 'DANG_TIM_GS',
    dot1: [],
  },
  {
    // Đợt 1 đủ 3 hồ sơ, phụ huynh chưa trả lời.
    soDienThoai: '0912000002',
    phuHuynh: 'Võ Thanh Tùng',
    hocVien: {
      hoTen: 'Võ Minh Khang',
      ngaySinh: '2010-02-11',
      capHoc: 'THPT',
      khoiLop: '11',
    },
    maMon: 'MH01',
    mucTieu: 'Nâng cao Toán 11, hướng tới kỳ thi tốt nghiệp',
    hinhThuc: 'ONLINE',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    khungGio: [
      [1, '19:30', '21:00'],
      [2, '20:00', '21:30'],
      [3, '19:30', '21:00'],
      [4, '20:00', '21:30'],
    ],
    nganSachMoiBuoi: 280000,
    trangThai: 'DA_DE_XUAT',
    dot1: [
      { giaSu: '0911000001' },
      { giaSu: '0911000007' },
      { giaSu: '0911000012' },
    ],
  },
  {
    // Phụ huynh đã chọn, lời mời đang chờ gia sư (hạn 24 giờ kể từ lúc seed).
    soDienThoai: '0912000003',
    phuHuynh: 'Bùi Ngọc Trâm',
    hocVien: {
      hoTen: 'Bùi Khánh Vy',
      ngaySinh: '2018-09-03',
      capHoc: 'TIEU_HOC',
      khoiLop: '3',
    },
    maMon: 'MH05',
    mucTieu: 'Làm quen đàn piano',
    hinhThuc: 'TAI_NHA',
    diaChi: '25 Võ Văn Ngân, Phường Thủ Đức, TP.HCM',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 60,
    khungGio: [
      [2, '17:30', '18:30'],
      [4, '17:30', '18:30'],
    ],
    nganSachMoiBuoi: 300000,
    trangThai: 'DA_DE_XUAT',
    dot1: [{ giaSu: '0911000005', phuHuynh: 'CHON' }],
  },
  {
    // Gia sư đã nhận: chờ nhân viên tạo lớp học thử qua /classes (W3-BE2).
    soDienThoai: '0912000004',
    phuHuynh: 'Phạm Hoài An',
    hocVien: {
      hoTen: 'Phạm Minh Thư',
      ngaySinh: '2012-07-15',
      capHoc: 'THCS',
      khoiLop: '9',
    },
    maMon: 'MH02',
    mucTieu: 'Ôn thi vào lớp 10 môn Ngữ văn',
    hinhThuc: 'TAI_NHA',
    diaChi: '45 Phan Văn Trị, Phường Gò Vấp, TP.HCM',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    khungGio: [
      [2, '18:30', '20:00'],
      [4, '18:30', '20:00'],
    ],
    nganSachMoiBuoi: 240000,
    trangThai: 'DANG_HOC_THU',
    dot1: [{ giaSu: '0911000002', phuHuynh: 'CHON', giaSuTraLoi: 'NHAN' }],
  },
  {
    // Gia sư từ chối nên YC về DANG_TIM_GS; gợi ý đợt 2 chỉ còn Lê Quốc Bảo.
    soDienThoai: '0912000005',
    hocVien: {
      hoTen: 'Lê Hoàng Nam',
      ngaySinh: '1998-12-01',
      capHoc: 'NGUOI_DI_LAM',
      khoiLop: 'IELTS 6.0',
    },
    maMon: 'MH04',
    mucTieu: 'Đạt IELTS 6.5 trong 6 tháng',
    hinhThuc: 'ONLINE',
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    khungGio: [
      [1, '19:30', '21:00'],
      [3, '19:30', '21:00'],
    ],
    nganSachMoiBuoi: 400000,
    trangThai: 'DANG_TIM_GS',
    dot1: [
      {
        giaSu: '0911000006',
        phuHuynh: 'CHON',
        giaSuTraLoi: 'TU_CHOI',
        lyDo: 'Trùng lịch công tác trong tháng 12',
      },
    ],
  },
];

/** Chuỗi trạng thái YC đã đi qua, để nhật ký giống luồng thật. */
function chuoiTrangThai(mau: YeuCauMau): string[] {
  const chuoi = ['MOI', 'DA_TU_VAN', 'DANG_TIM_GS'];
  if (mau.dot1.length > 0) chuoi.push('DA_DE_XUAT');
  if (chuoi.at(-1) !== mau.trangThai) chuoi.push(mau.trangThai);
  return chuoi;
}

/**
 * Yêu cầu và đợt đề xuất mẫu (W3-BE1): đăng nhập bằng SĐT 09120000xx +
 * SEED_MAT_KHAU_MAU. Bỏ qua SĐT đã có nên chạy lại seed không tạo trùng.
 */
async function seedYeuCauMau() {
  const matKhau = process.env.SEED_MAT_KHAU_MAU;
  const dieuPhoi = await prisma.nhanVien.findFirst({
    where: { taiKhoan: { tenDangNhap: 'dieuphoi01' } },
    select: { id: true, taiKhoanId: true },
  });
  if (!matKhau || !dieuPhoi) {
    console.log(
      'Bỏ qua yêu cầu mẫu vì chưa đặt SEED_MAT_KHAU_MAU hoặc thiếu tài khoản dieuphoi01.',
    );
    return;
  }
  const matKhauHash = await bcrypt.hash(matKhau, 12);
  const bayGio = Date.now();
  const ngayTruoc = (soNgay: number) => new Date(bayGio - soNgay * 86_400_000);

  let soTaoMoi = 0;
  for (const mau of yeuCauMau) {
    const { soDienThoai } = mau;
    const [trungTaiKhoan, trungPhuHuynh, monHoc, giaSu] = await Promise.all([
      prisma.taiKhoan.count({ where: { tenDangNhap: soDienThoai } }),
      prisma.phuHuynh.count({ where: { soDienThoai } }),
      prisma.monHoc.findUnique({ where: { ma: mau.maMon } }),
      prisma.giaSu.findMany({
        where: { soDienThoai: { in: mau.dot1.map((hoSo) => hoSo.giaSu) } },
        select: {
          id: true,
          ma: true,
          soDienThoai: true,
          taiKhoanId: true,
          thuLaoMongMuon: true,
        },
      }),
    ]);
    if (trungTaiKhoan + trungPhuHuynh > 0) continue;
    if (!monHoc || giaSu.length < mau.dot1.length) {
      console.log(
        `Bỏ qua yêu cầu mẫu ${soDienThoai} vì thiếu môn học hoặc gia sư mẫu.`,
      );
      continue;
    }

    await prisma.$transaction(
      async (tx) => {
        const moiNhat = { orderBy: { ma: 'desc' }, select: { ma: true } } as const;
        const [maPh, maHv, maYc] = [
          maTiepTheo('PH', 5, [(await tx.phuHuynh.findFirst(moiNhat))?.ma ?? 'PH0']),
          maTiepTheo('HV', 5, [(await tx.hocVien.findFirst(moiNhat))?.ma ?? 'HV0']),
          maTiepTheo('YC', 5, [(await tx.yeuCau.findFirst(moiNhat))?.ma ?? 'YC0']),
        ];

        const taiKhoan = await tx.taiKhoan.create({
          data: {
            tenDangNhap: soDienThoai,
            matKhauHash,
            vaiTro: { connect: { ma: 'PHU_HUYNH' } },
          },
        });
        const phuHuynh = mau.phuHuynh
          ? await tx.phuHuynh.create({
              data: {
                ma: maPh,
                hoTen: mau.phuHuynh,
                soDienThoai,
                zalo: soDienThoai,
                diaChi: mau.diaChi ?? null,
                kenhTiepNhan: 'WEBSITE',
                dongYXuLyDuLieu: true,
                thoiDiemGhiNhanDongY: ngayTruoc(5),
                taiKhoanId: taiKhoan.id,
              },
            })
          : null;
        const hocVien = await tx.hocVien.create({
          data: {
            ma: maHv,
            hoTen: mau.hocVien.hoTen,
            ngaySinh: ngaySangDate(mau.hocVien.ngaySinh),
            capHoc: mau.hocVien.capHoc,
            khoiLop: mau.hocVien.khoiLop,
            quanHeVoiNguoiDaiDien: phuHuynh ? 'Con' : QUAN_HE_BAN_THAN,
            phuHuynhId: phuHuynh?.id ?? null,
            soDienThoai: phuHuynh ? null : soDienThoai,
            zalo: phuHuynh ? null : soDienThoai,
            taiKhoanId: phuHuynh ? null : taiKhoan.id,
          },
        });
        const nguoiThanhToan = await tx.nguoiThanhToan.create({
          data: phuHuynh
            ? { phuHuynhId: phuHuynh.id }
            : { hocVienId: hocVien.id },
        });
        await tx.yeuCau.create({
          data: {
            ma: maYc,
            nguoiThanhToanId: nguoiThanhToan.id,
            monHocId: monHoc.id,
            nhanVienPhuTrachId: dieuPhoi.id,
            ngayTiepNhan: ngayTruoc(5),
            kenhTiepNhan: 'WEBSITE',
            capHoc: mau.hocVien.capHoc,
            khoiLop: mau.hocVien.khoiLop,
            mucTieu: mau.mucTieu,
            hinhThuc: mau.hinhThuc,
            diaChi: mau.diaChi ?? null,
            soBuoiMoiTuan: mau.soBuoiMoiTuan,
            thoiLuongPhut: mau.thoiLuongPhut,
            khungGioMongMuon: mau.khungGio.map(
              ([thu, gioBatDau, gioKetThuc]) => ({ thu, gioBatDau, gioKetThuc }),
            ),
            nganSachMoiBuoi: mau.nganSachMoiBuoi,
            trangThai: mau.trangThai,
            hocVien: { create: { hocVienId: hocVien.id } },
            deXuatGiaSu: {
              create: mau.dot1.map((hoSo, i) => {
                const gs = giaSu.find((g) => g.soDienThoai === hoSo.giaSu)!;
                return {
                  ma: maDeXuat(maYc, 1, i + 1),
                  giaSuId: gs.id,
                  dot: 1,
                  thuTu: i + 1,
                  diemPhuHop: tinhDiemPhuHop({
                    soLopCungMonCap: 0,
                    soLopDangDay: 0,
                    soLopToiDa: 5,
                    nganSachMoiBuoi: mau.nganSachMoiBuoi,
                    thuLaoMongMuon: gs.thuLaoMongMuon,
                    phiDichVuPhanTram: 20,
                  }),
                  thoiDiemGui: ngayTruoc(1),
                  hanPhanHoi: ngayTruoc(-1),
                  phanHoiPhuHuynh: hoSo.phuHuynh,
                  phanHoiGiaSu: hoSo.giaSuTraLoi,
                  lyDoPhuHuynh:
                    hoSo.phuHuynh === 'TU_CHOI' ? hoSo.lyDo : undefined,
                  lyDoGiaSu:
                    hoSo.giaSuTraLoi === 'TU_CHOI' ? hoSo.lyDo : undefined,
                };
              }),
            },
          },
        });

        const nhatKy = chuoiTrangThai(mau).map((trangThai, i, chuoi) =>
          taoBanGhiNhatKy({
            taiKhoanId: i === 0 ? taiKhoan.id : dieuPhoi.taiKhoanId,
            hanhDong:
              i === 0
                ? HanhDongYeuCau.TAO_MOI
                : HanhDongYeuCau.CHUYEN_TRANG_THAI,
            loaiDoiTuong: LOAI_DOI_TUONG_YEU_CAU,
            maBanGhi: maYc,
            truong: 'trangThai',
            giaTriCu: chuoi[i - 1],
            giaTriMoi: trangThai,
          }),
        );
        for (const [i, hoSo] of mau.dot1.entries()) {
          const gs = giaSu.find((g) => g.soDienThoai === hoSo.giaSu)!;
          const ghi = (
            taiKhoanId: number | null,
            hanhDong: string,
            truong: string,
            giaTriMoi: unknown,
            lyDo?: string,
          ) =>
            nhatKy.push(
              taoBanGhiNhatKy({
                taiKhoanId,
                hanhDong,
                loaiDoiTuong: LOAI_DOI_TUONG_DE_XUAT,
                maBanGhi: maDeXuat(maYc, 1, i + 1),
                truong,
                giaTriMoi,
                lyDo,
              }),
            );
          ghi(dieuPhoi.taiKhoanId, HanhDongDeXuat.GUI_DE_XUAT, 'giaSu', {
            ma: gs.ma,
          });
          if (hoSo.phuHuynh) {
            const chon = hoSo.phuHuynh === 'CHON';
            ghi(
              taiKhoan.id,
              chon
                ? HanhDongDeXuat.PHU_HUYNH_CHON
                : HanhDongDeXuat.PHU_HUYNH_TU_CHOI,
              'phanHoiPhuHuynh',
              hoSo.phuHuynh,
              chon ? undefined : hoSo.lyDo,
            );
          }
          if (hoSo.giaSuTraLoi) {
            ghi(
              gs.taiKhoanId,
              hoSo.giaSuTraLoi === 'NHAN'
                ? HanhDongDeXuat.GIA_SU_NHAN
                : HanhDongDeXuat.GIA_SU_TU_CHOI,
              'phanHoiGiaSu',
              hoSo.giaSuTraLoi,
              hoSo.lyDo,
            );
          }
        }
        await tx.nhatKyThayDoi.createMany({ data: nhatKy });
      },
      // Nhiều lệnh tuần tự qua DB từ xa, mặc định 5 giây có thể không đủ.
      { timeout: 20_000 },
    );
    soTaoMoi += 1;
  }
  console.log(`Đã thêm ${soTaoMoi}/${yeuCauMau.length} yêu cầu mẫu còn thiếu.`);
}

const thamSoMacDinh: Prisma.ThamSoNghiepVuCreateManyInput[] = [
  {
    ma: 'lop_so_hoc_vien_toi_da',
    giaTri: 4,
    donVi: 'học viên',
    moTa: 'Số học viên tối đa trong một lớp.',
  },
  {
    ma: 'gia_su_so_lop_hoat_dong_toi_da',
    giaTri: 5,
    donVi: 'lớp',
    moTa: 'Số lớp đang hoạt động tối đa của một gia sư.',
  },
  {
    ma: 'de_xuat_so_ho_so_toi_da',
    giaTri: 3,
    donVi: 'hồ sơ',
    moTa: 'Số hồ sơ gia sư tối đa trong mỗi lần đề xuất.',
  },
  {
    ma: 'gia_su_han_phan_hoi_loi_moi_gio',
    giaTri: 24,
    donVi: 'giờ',
    moTa: 'Hạn gia sư phản hồi lời mời.',
  },
  {
    ma: 'yeu_cau_han_tu_van_gio_lam_viec',
    giaTri: 24,
    donVi: 'giờ làm việc',
    moTa: 'Hạn tư vấn yêu cầu mới.',
  },
  {
    ma: 'tim_gia_su_han_noi_tieu_chi_ngay',
    giaTri: 7,
    donVi: 'ngày',
    moTa: 'Thời gian tìm gia sư trước khi đề nghị nới tiêu chí.',
  },
  {
    ma: 'hoc_thu_so_buoi',
    giaTri: 1,
    donVi: 'buổi',
    moTa: 'Số buổi học thử.',
  },
  {
    ma: 'hoc_thu_khong_dat_thu_lao_phan_tram',
    giaTri: 50,
    donVi: '%',
    moTa: 'Tỷ lệ thù lao gia sư cho buổi học thử không đạt.',
  },
  {
    ma: 'buoi_hoc_thoi_luong_phut',
    giaTri: [90, 120],
    donVi: 'phút',
    moTa: 'Các thời lượng mặc định của buổi học.',
  },
  {
    ma: 'lich_dem_di_chuyen_phut',
    giaTri: 30,
    donVi: 'phút',
    moTa: 'Khoảng đệm giữa hai buổi học tại nhà khác địa điểm.',
  },
  {
    ma: 'hoc_vien_bao_nghi_truoc_gio',
    giaTri: 12,
    donVi: 'giờ',
    moTa: 'Ngưỡng báo nghỉ trước của học viên.',
  },
  {
    ma: 'gia_su_bao_nghi_truoc_gio',
    giaTri: 24,
    donVi: 'giờ',
    moTa: 'Ngưỡng báo nghỉ trước của gia sư.',
  },
  {
    ma: 'hoc_vien_vang_khong_phep_phan_tram',
    giaTri: { hocPhi: 50, thuLao: 50 },
    donVi: '%',
    moTa: 'Tỷ lệ học phí và thù lao khi học viên vắng không phép.',
  },
  {
    ma: 'day_bu_han_ngay',
    giaTri: 14,
    donVi: 'ngày',
    moTa: 'Hạn dạy bù khi gia sư nghỉ.',
  },
  {
    ma: 'buoi_hoc_han_xu_ly_gio',
    giaTri: { giaSuCapNhat: 24, phuHuynhXacNhan: 48, nhanVienXacMinh: 72 },
    donVi: 'giờ',
    moTa: 'Hạn gia sư cập nhật, phụ huynh xác nhận và nhân viên xác minh buổi học.',
  },
  {
    ma: 'gia_su_cham_cap_nhat_nguong_vi_pham',
    giaTri: 3,
    donVi: 'lần/tháng',
    moTa: 'Ghi nhận vi phạm từ ngưỡng số lần cập nhật chậm trong tháng.',
  },
  {
    ma: 'lop_tam_dung_toi_da_ngay',
    giaTri: 30,
    donVi: 'ngày',
    moTa: 'Thời hạn tạm dừng lớp tối đa.',
  },
  {
    ma: 'gia_su_thoi_day_bao_truoc_ngay',
    giaTri: 7,
    donVi: 'ngày',
    moTa: 'Thời gian gia sư báo trước khi thôi dạy một lớp.',
  },
  {
    ma: 'thanh_toan_loai_ky',
    giaTri: 'THANG_DUONG_LICH',
    donVi: 'loại kỳ',
    moTa: 'Kỳ thanh toán tính theo tháng dương lịch.',
  },
  {
    ma: 'tai_chinh_lich_theo_thang',
    giaTri: { lapNhap: 1, phatHanhVaChot: 3, hanThanhToan: 10, chiThuLao: 15 },
    donVi: 'ngày trong tháng',
    moTa: 'Ngày lập nháp, ngày phát hành hoặc chốt, hạn thanh toán và ngày chi thù lao.',
  },
  {
    ma: 'cong_no_nhac_va_tam_dung',
    giaTri: { nhacNgayTrongThang: [11, 15], tamDungSauSoNgayQuaHan: 30 },
    donVi: 'ngày',
    moTa: 'Lịch nhắc nợ tự động và số ngày quá hạn trước khi tạm dừng lớp.',
  },
  {
    ma: 'phi_dich_vu_vi_du',
    giaTri: { phanTram: 20, chiLaViDu: true },
    donVi: '%',
    moTa: 'Tỷ lệ phí dịch vụ minh họa trong báo cáo, chờ nhóm chốt mức vận hành.',
  },
  {
    ma: 'danh_gia_khong_tot_diem_toi_da',
    giaTri: 2,
    donVi: 'điểm trên thang 5',
    moTa: 'Đánh giá bằng hoặc dưới ngưỡng này được xem là không tốt.',
  },
  {
    ma: 'gia_su_dieu_kien_gan_co',
    giaTri: { soThang: 3, trungBinhDuoi: 3.0, soDanhGiaKhongTotTu: 2 },
    donVi: 'tháng, điểm và lượt đánh giá',
    moTa: 'Gắn cờ khi điểm trung bình dưới ngưỡng hoặc số đánh giá không tốt đạt ngưỡng trong khoảng xét.',
  },
  {
    ma: 'gia_su_tam_ngung_nhan_lop_ngay',
    giaTri: 30,
    donVi: 'ngày',
    moTa: 'Thời gian tạm ngưng nhận lớp khi gia sư vi phạm.',
  },
  {
    ma: 'danh_gia_han_sua_ngay',
    giaTri: 7,
    donVi: 'ngày',
    moTa: 'Hạn sửa đánh giá.',
  },
  {
    ma: 'khieu_nai_han_xu_ly',
    giaTri: { phanHoiGio: 24, giaiQuyetNgayLamViec: 3 },
    donVi: 'giờ và ngày làm việc',
    moTa: 'Hạn phản hồi và hạn giải quyết khiếu nại.',
  },
  {
    ma: 'sinh_buoi_so_tuan_truoc',
    giaTri: 4,
    donVi: 'tuần',
    moTa: 'Số tuần sinh buổi học trước.',
  },
];

async function main() {
  const { count } = await prisma.thamSoNghiepVu.createMany({
    data: thamSoMacDinh.map((thamSo) => ({
      ...thamSo,
      moTa: `${thamSo.moTa} Nguồn: Báo cáo Lần 1, Phụ lục A, Bảng 32.`,
    })),
    skipDuplicates: true,
  });
  console.log(`Đã thêm ${count} tham số nghiệp vụ còn thiếu.`);

  const vaiTro = await prisma.vaiTro.createMany({
    data: vaiTroMacDinh,
    skipDuplicates: true,
  });
  console.log(`Đã thêm ${vaiTro.count} vai trò còn thiếu.`);

  const monHoc = await prisma.monHoc.createMany({
    data: monHocMacDinh,
    skipDuplicates: true,
  });
  console.log(`Đã thêm ${monHoc.count} môn học còn thiếu.`);

  await seedTaiKhoanMau();
  await seedGiaSuMau();
  await seedYeuCauMau();
  await seedLoiMoiKetNoiMau();
}

interface LoiMoiKetNoiMau {
  ma: string;
  loaiNguoiGui: 'PHU_HUYNH' | 'HOC_VIEN';
  soDienThoaiNguoiGui: string;
  soDienThoaiGiaSu: string;
  maMon: string;
  capLop: string;
  hinhThuc: 'TAI_NHA' | 'ONLINE';
  khungGioMongMuon: string;
  loiNhan: string;
  trangThai: 'DA_GUI' | 'DONG_Y' | 'TU_CHOI' | 'HET_HAN' | 'DA_HUY';
  guiTruocGio: number;
  phanHoiTruocGio?: number;
  lyDoTuChoi?: string;
}

/** 5 lời mời kết nối trực tiếp mẫu phủ đủ 5 trạng thái (KN00001..KN00005). */
const loiMoiKetNoiMau: LoiMoiKetNoiMau[] = [
  {
    ma: 'KN00001',
    loaiNguoiGui: 'PHU_HUYNH',
    soDienThoaiNguoiGui: '0912000001',
    soDienThoaiGiaSu: '0911000001',
    maMon: 'MH01',
    capLop: 'Lớp 8',
    hinhThuc: 'TAI_NHA',
    khungGioMongMuon: 'Tối Thứ 2, Thứ 4 (18:30–20:00)',
    loiNhan: 'Mong gia sư kèm củng cố hình học lớp 8 cho cháu.',
    trangThai: 'DA_GUI',
    guiTruocGio: 4,
  },
  {
    ma: 'KN00002',
    loaiNguoiGui: 'PHU_HUYNH',
    soDienThoaiNguoiGui: '0912000001',
    soDienThoaiGiaSu: '0911000008',
    maMon: 'MH03',
    capLop: 'Lớp 8',
    hinhThuc: 'TAI_NHA',
    khungGioMongMuon: 'Tối Thứ 3, Thứ 5 (18:00–19:30)',
    loiNhan: 'Cần gia sư kèm ngữ pháp và giao tiếp cơ bản.',
    trangThai: 'DONG_Y',
    guiTruocGio: 30,
    phanHoiTruocGio: 24,
  },
  {
    ma: 'KN00003',
    loaiNguoiGui: 'HOC_VIEN',
    soDienThoaiNguoiGui: '0912000005',
    soDienThoaiGiaSu: '0911000003',
    maMon: 'MH04',
    capLop: 'IELTS 6.5',
    hinhThuc: 'ONLINE',
    khungGioMongMuon: 'Tối Thứ 2, Thứ 4, Thứ 6 (20:00–21:30)',
    loiNhan: 'Mình muốn luyện Speaking & Writing mục tiêu 6.5.',
    trangThai: 'TU_CHOI',
    guiTruocGio: 40,
    phanHoiTruocGio: 32,
    lyDoTuChoi: 'Hiện lịch dạy buổi tối đã kín, hẹn bạn dịp khác.',
  },
  {
    ma: 'KN00004',
    loaiNguoiGui: 'PHU_HUYNH',
    soDienThoaiNguoiGui: '0912000002',
    soDienThoaiGiaSu: '0911000002',
    maMon: 'MH02',
    capLop: 'Lớp 11',
    hinhThuc: 'TAI_NHA',
    khungGioMongMuon: 'Chiều Thứ 7 (14:00–16:00)',
    loiNhan: 'Rèn kỹ năng viết nghị luận văn học.',
    trangThai: 'HET_HAN',
    guiTruocGio: 72,
  },
  {
    ma: 'KN00005',
    loaiNguoiGui: 'HOC_VIEN',
    soDienThoaiNguoiGui: '0912000005',
    soDienThoaiGiaSu: '0911000006',
    maMon: 'MH03',
    capLop: 'Người đi làm',
    hinhThuc: 'ONLINE',
    khungGioMongMuon: 'Sáng Thứ 7 (09:00–11:00)',
    loiNhan: 'Luyện tiếng Anh giao tiếp công việc.',
    trangThai: 'DA_HUY',
    guiTruocGio: 20,
    phanHoiTruocGio: 12,
  },
];

async function seedLoiMoiKetNoiMau() {
  const bayGio = Date.now();
  const gioTruoc = (soGio: number) => new Date(bayGio - soGio * 3_600_000);

  // Backfill zalo cho gia sư/phụ huynh/học viên mẫu đã tồn tại trước khi thêm cột zalo.
  const giaSuCanCapNhat = await prisma.giaSu.findMany({
    where: { soDienThoai: { startsWith: '09110000' }, zalo: null },
    select: { id: true, soDienThoai: true },
  });
  for (const gs of giaSuCanCapNhat) {
    await prisma.giaSu.update({
      where: { id: gs.id },
      data: {
        zalo: gs.soDienThoai,
        ...(gs.soDienThoai === '0911000009' && { choPhepTuKetNoi: false }),
      },
    });
  }
  const phuHuynhCanCapNhat = await prisma.phuHuynh.findMany({
    where: {
      OR: [
        { soDienThoai: '0900000003' },
        { soDienThoai: { startsWith: '09120000' } },
      ],
      zalo: null,
    },
    select: { id: true, soDienThoai: true },
  });
  for (const ph of phuHuynhCanCapNhat) {
    await prisma.phuHuynh.update({
      where: { id: ph.id },
      data: { zalo: ph.soDienThoai },
    });
  }
  const hocVienCanCapNhat = await prisma.hocVien.findMany({
    where: { soDienThoai: { startsWith: '09120000' }, zalo: null },
    select: { id: true, soDienThoai: true },
  });
  for (const hv of hocVienCanCapNhat) {
    await prisma.hocVien.update({
      where: { id: hv.id },
      data: { zalo: hv.soDienThoai },
    });
  }

  let soXuLy = 0;
  for (const mau of loiMoiKetNoiMau) {
    const [taiKhoan, giaSu, monHoc] = await Promise.all([
      prisma.taiKhoan.findUnique({
        where: { tenDangNhap: mau.soDienThoaiNguoiGui },
        select: {
          id: true,
          phuHuynh: { select: { id: true } },
          hocVien: { select: { id: true } },
        },
      }),
      prisma.giaSu.findUnique({
        where: { soDienThoai: mau.soDienThoaiGiaSu },
        select: { id: true },
      }),
      prisma.monHoc.findUnique({
        where: { ma: mau.maMon },
        select: { id: true },
      }),
    ]);

    const phuHuynhId =
      mau.loaiNguoiGui === 'PHU_HUYNH' ? (taiKhoan?.phuHuynh?.id ?? null) : null;
    const hocVienId =
      mau.loaiNguoiGui === 'HOC_VIEN' ? (taiKhoan?.hocVien?.id ?? null) : null;

    if (
      !taiKhoan ||
      !giaSu ||
      !monHoc ||
      (mau.loaiNguoiGui === 'PHU_HUYNH' && !phuHuynhId) ||
      (mau.loaiNguoiGui === 'HOC_VIEN' && !hocVienId)
    ) {
      console.log(
        `Bỏ qua lời mời kết nối mẫu ${mau.ma} vì thiếu tài khoản/hồ sơ/gia sư/môn học mẫu.`,
      );
      continue;
    }

    const thoiDiemGui = gioTruoc(mau.guiTruocGio);
    const hanPhanHoi = new Date(thoiDiemGui.getTime() + 48 * 3_600_000);
    const thoiDiemPhanHoi =
      mau.phanHoiTruocGio !== undefined ? gioTruoc(mau.phanHoiTruocGio) : null;
    const thoiDiemMoKhoa = mau.trangThai === 'DONG_Y' ? thoiDiemPhanHoi : null;

    await prisma.loiMoiKetNoi.upsert({
      where: { ma: mau.ma },
      update: {},
      create: {
        ma: mau.ma,
        nguoiGuiTaiKhoanId: taiKhoan.id,
        loaiNguoiGui: mau.loaiNguoiGui,
        phuHuynhId,
        hocVienId,
        giaSuId: giaSu.id,
        monHocId: monHoc.id,
        capLop: mau.capLop,
        hinhThuc: mau.hinhThuc,
        khungGioMongMuon: mau.khungGioMongMuon,
        loiNhan: mau.loiNhan,
        trangThai: mau.trangThai,
        thoiDiemGui,
        hanPhanHoi,
        thoiDiemPhanHoi,
        thoiDiemMoKhoa,
        lyDoTuChoi: mau.lyDoTuChoi ?? null,
        phiMoKhoa: 0,
      },
    });
    soXuLy += 1;
  }
  console.log(
    `Đã kiểm tra ${soXuLy}/${loiMoiKetNoiMau.length} lời mời kết nối trực tiếp mẫu.`,
  );
}

main()
  .catch((error) => {
    console.error('Lỗi khi seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
