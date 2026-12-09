import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  BenNghi,
  HuongXuLyPhanDoi,
  LoaiBuoiHoc,
  PhanHoiXacNhanPhuHuynh,
  TrangThaiBuoiHoc,
  TrangThaiBuoiHocDieuChinh,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { ConfirmSessionDto } from './confirm-session.dto.js';
import { CreateMakeupSessionDto } from './create-makeup-session.dto.js';
import { RecordAttendanceDto } from './record-attendance.dto.js';
import { ReportLeaveDto } from './report-leave.dto.js';
import { ResolveDisputeDto } from './resolve-dispute.dto.js';
import { ListSessionsQueryDto } from './session.dto.js';
import { UpdateSessionStatusDto } from './update-session-status.dto.js';

/** Giống ValidationPipe toàn cục trong main.ts. */
async function loi<T extends object>(
  cls: new () => T,
  body: unknown,
): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((e) => e.property);
}

describe('ListSessionsQueryDto', () => {
  it('nhận query rỗng và ép kiểu chuỗi số sang số nguyên', async () => {
    expect(await loi(ListSessionsQueryDto, {})).toEqual([]);
    const dto = plainToInstance(ListSessionsQueryDto, {
      lopHocId: '12',
      giaSuId: '16',
      hocVienId: '5',
      tuNgay: '2026-12-01',
      denNgay: '2026-12-01',
      loai: LoaiBuoiHoc.THUONG,
      trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      search: '  BH000201  ',
      page: '2',
      pageSize: '10',
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors).toEqual([]);
    expect(dto.lopHocId).toBe(12);
    expect(dto.giaSuId).toBe(16);
    expect(dto.hocVienId).toBe(5);
    expect(dto.search).toBe('BH000201');
  });

  it('chặn denNgay < tuNgay, ngày không tồn tại và enum sai', async () => {
    expect(
      await loi(ListSessionsQueryDto, {
        tuNgay: '2026-12-10',
        denNgay: '2026-12-09',
      }),
    ).toEqual(['denNgay']);
    expect(await loi(ListSessionsQueryDto, { tuNgay: '2026-02-30' })).toEqual([
      'tuNgay',
    ]);
    expect(
      await loi(ListSessionsQueryDto, {
        tuNgay: '2026-12-01T00:00:00Z',
      }),
    ).toEqual(['tuNgay']);
    expect(await loi(ListSessionsQueryDto, { loai: 'KHONG_TON_TAI' })).toEqual([
      'loai',
    ]);
    expect(await loi(ListSessionsQueryDto, { lopHocId: '0' })).toEqual([
      'lopHocId',
    ]);
  });
});

describe('RecordAttendanceDto', () => {
  const hopLe = {
    noiDungDaDay: 'Ôn tập phương trình bậc hai',
    diemDanh: [
      { hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT, ghiChu: 'Tốt' },
    ],
  };

  it('nhận dữ liệu hợp lệ và chuẩn hóa chuỗi rỗng/khoảng trắng về null cho trường tùy chọn', async () => {
    const dto = plainToInstance(RecordAttendanceDto, {
      noiDungDaDay: '  Ôn tập phương trình  ',
      baiTap: '   ',
      nhanXet: null,
      diemDanh: [
        {
          hocVienId: 5,
          trangThai: TrangThaiDiemDanh.CO_MAT,
          ghiChu: '   ',
        },
      ],
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors).toEqual([]);
    expect(dto.noiDungDaDay).toBe('Ôn tập phương trình');
    expect(dto.baiTap).toBeNull();
    expect(dto.nhanXet).toBeNull();
    expect(dto.diemDanh[0]?.ghiChu).toBeNull();
  });

  it('chặn noiDungDaDay rỗng, chỉ khoảng trắng hoặc vượt 2000 ký tự Unicode', async () => {
    expect(
      await loi(RecordAttendanceDto, { ...hopLe, noiDungDaDay: '   ' }),
    ).toEqual(['noiDungDaDay']);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        noiDungDaDay: '😀'.repeat(2000),
      }),
    ).toEqual([]);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        noiDungDaDay: '😀'.repeat(2001),
      }),
    ).toEqual(['noiDungDaDay']);
  });

  it('chặn baiTap/nhanXet/ghiChu vượt độ dài tối đa', async () => {
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        baiTap: 'a'.repeat(2001),
      }),
    ).toEqual(['baiTap']);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        diemDanh: [
          {
            hocVienId: 5,
            trangThai: TrangThaiDiemDanh.CO_MAT,
            ghiChu: 'a'.repeat(501),
          },
        ],
      }),
    ).toEqual(['diemDanh']);
  });

  it('chặn diemDanh rỗng, > 20 phần tử, trùng hocVienId hoặc phần tử không phải plain object', async () => {
    expect(await loi(RecordAttendanceDto, { ...hopLe, diemDanh: [] })).toEqual([
      'diemDanh',
    ]);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        diemDanh: Array.from({ length: 21 }, (_, idx) => ({
          hocVienId: idx + 1,
          trangThai: TrangThaiDiemDanh.CO_MAT,
        })),
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        diemDanh: [
          { hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT },
          { hocVienId: 5, trangThai: TrangThaiDiemDanh.VANG_CO_PHEP },
        ],
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(RecordAttendanceDto, {
        ...hopLe,
        diemDanh: [['khong-phai-object']],
      }),
    ).toEqual(['diemDanh']);
  });
});

describe('ConfirmSessionDto', () => {
  it('nhận DA_XAC_NHAN không kèm noiDungPhanDoi và PHAN_DOI kèm noiDungPhanDoi hợp lệ', async () => {
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
      }),
    ).toEqual([]);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
        noiDungPhanDoi: 'Gia sư kết thúc sớm 30 phút',
      }),
    ).toEqual([]);
  });

  it('chặn DA_XAC_NHAN gửi kèm noiDungPhanDoi (kể cả null/rỗng) và PHAN_DOI thiếu/ngắn', async () => {
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
        noiDungPhanDoi: 'Không được gửi',
      }),
    ).toEqual(['noiDungPhanDoi']);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
        noiDungPhanDoi: null,
      }),
    ).toEqual(['noiDungPhanDoi']);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
        noiDungPhanDoi: '',
      }),
    ).toEqual(['noiDungPhanDoi']);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
      }),
    ).toEqual(['noiDungPhanDoi']);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
        noiDungPhanDoi: '     ',
      }),
    ).toEqual(['noiDungPhanDoi']);
    expect(
      await loi(ConfirmSessionDto, {
        hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
        noiDungPhanDoi: 'Ngắn',
      }),
    ).toEqual(['noiDungPhanDoi']);
  });
});

describe('ReportLeaveDto', () => {
  it('nhận lyDoNghi hợp lệ có hoặc không có benNghi', async () => {
    expect(
      await loi(ReportLeaveDto, { lyDoNghi: 'Bị ốm cần nghỉ' }),
    ).toEqual([]);
    expect(
      await loi(ReportLeaveDto, {
        lyDoNghi: 'Gia sư bận việc gia đình',
        benNghi: BenNghi.GIA_SU,
      }),
    ).toEqual([]);
  });

  it('chặn lyDoNghi quá ngắn/rỗng hoặc benNghi sai enum / null', async () => {
    expect(await loi(ReportLeaveDto, { lyDoNghi: '  ab  ' })).toEqual([
      'lyDoNghi',
    ]);
    expect(
      await loi(ReportLeaveDto, {
        lyDoNghi: 'Học viên bận thi',
        benNghi: 'NHAN_VIEN',
      }),
    ).toEqual(['benNghi']);
    expect(
      await loi(ReportLeaveDto, {
        lyDoNghi: 'Bị ốm cần nghỉ',
        benNghi: null,
      }),
    ).toEqual(['benNghi']);
  });
});

describe('CreateMakeupSessionDto', () => {
  it('nhận ngay + gioBatDau có hoặc không có gioKetThuc', async () => {
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-12-12',
        gioBatDau: '18:00',
      }),
    ).toEqual([]);
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-12-12',
        gioBatDau: '18:00',
        gioKetThuc: '19:30',
      }),
    ).toEqual([]);
  });

  it('chặn ngày không tồn tại, gioKetThuc null hoặc gioKetThuc <= gioBatDau', async () => {
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-02-30',
        gioBatDau: '18:00',
      }),
    ).toEqual(['ngay']);
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-12-12',
        gioBatDau: '18:00',
        gioKetThuc: null,
      }),
    ).toEqual(['gioKetThuc']);
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-12-12',
        gioBatDau: '18:00',
        gioKetThuc: '18:00',
      }),
    ).toEqual(['gioKetThuc']);
    expect(
      await loi(CreateMakeupSessionDto, {
        ngay: '2026-12-12',
        gioBatDau: '18:00',
        gioKetThuc: '17:30',
      }),
    ).toEqual(['gioKetThuc']);
  });
});

describe('UpdateSessionStatusDto', () => {
  it('nhận 4 trạng thái đích hợp lệ với benNghi đúng điều kiện', async () => {
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.HUY,
        lyDo: 'Hủy buổi theo yêu cầu phụ huynh',
      }),
    ).toEqual([]);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA,
        lyDo: 'Mở lại buổi do nhập nhầm trạng thái',
      }),
    ).toEqual([]);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.NGHI_CO_PHEP,
        lyDo: 'Điều phối cập nhật nghỉ có phép cho học viên',
        benNghi: BenNghi.HOC_VIEN,
      }),
    ).toEqual([]);
  });

  it('chặn DA_DIEN_RA / CHO_XAC_NHAN, thiếu hoặc thừa benNghi (kể cả null) và lyDo ngắn', async () => {
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
        lyDo: 'Cố chuyển trực tiếp sang đã diễn ra',
      }),
    ).toEqual(['trangThai']);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHoc.CHO_XAC_NHAN,
        lyDo: 'Cố chuyển sang chờ xác nhận',
      }),
    ).toEqual(['trangThai']);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.NGHI_KHONG_PHEP,
        lyDo: 'Thiếu bên nghỉ khi chuyển sang nghỉ không phép',
      }),
    ).toEqual(['benNghi']);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.HUY,
        lyDo: 'Hủy buổi nhưng lại gửi kèm bên nghỉ',
        benNghi: BenNghi.GIA_SU,
      }),
    ).toEqual(['benNghi']);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.HUY,
        lyDo: 'Hủy buổi nhưng gửi benNghi null',
        benNghi: null,
      }),
    ).toEqual(['benNghi']);
    expect(
      await loi(UpdateSessionStatusDto, {
        trangThai: TrangThaiBuoiHocDieuChinh.HUY,
        lyDo: 'Ngắn',
      }),
    ).toEqual(['lyDo']);
  });
});

describe('ResolveDisputeDto', () => {
  it('nhận GIU_NGUYEN không kèm diemDanh và DIEU_CHINH_DIEM_DANH kèm diemDanh hợp lệ', async () => {
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.GIU_NGUYEN,
        lyDoXuLy: 'Đã đối chiếu hai bên, giữ nguyên kết quả điểm danh',
      }),
    ).toEqual([]);
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
        lyDoXuLy: 'Điều chỉnh học viên sang vắng có phép theo xác minh',
        diemDanh: [
          {
            hocVienId: 5,
            trangThai: TrangThaiDiemDanh.VANG_CO_PHEP,
            ghiChu: 'Đã báo trước 15 giờ',
          },
        ],
      }),
    ).toEqual([]);
  });

  it('chặn GIU_NGUYEN kèm diemDanh, DIEU_CHINH_DIEM_DANH thiếu/rỗng/trùng hocVienId và lyDoXuLy ngắn', async () => {
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.GIU_NGUYEN,
        lyDoXuLy: 'Giữ nguyên nhưng gửi thừa điểm danh',
        diemDanh: [{ hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT }],
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
        lyDoXuLy: 'Điều chỉnh nhưng thiếu mảng điểm danh',
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
        lyDoXuLy: 'Điều chỉnh nhưng mảng điểm danh rỗng',
        diemDanh: [],
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
        lyDoXuLy: 'Điều chỉnh nhưng trùng học viên',
        diemDanh: [
          { hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT },
          { hocVienId: 5, trangThai: TrangThaiDiemDanh.VANG_CO_PHEP },
        ],
      }),
    ).toEqual(['diemDanh']);
    expect(
      await loi(ResolveDisputeDto, {
        huongXuLy: HuongXuLyPhanDoi.GIU_NGUYEN,
        lyDoXuLy: 'Ngắn',
      }),
    ).toEqual(['lyDoXuLy']);
  });
});
