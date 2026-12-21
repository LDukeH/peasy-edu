import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsISO8601,
  IsOptional,
  Matches,
  ValidateBy,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import {
  LoaiDongLop,
  NhomBuoiQuyetToan,
  NhomLyDoDongLop,
  NhomLyDoTamDung,
  TrangThaiLopHoc,
} from '../../../common/enums/lop-hoc.enum.js';
import { ClassSessionSummaryDto } from './class-session-summary.dto.js';

export const LY_DO_VONG_DOI_LOP_TOI_DA = 500;

/** Nhóm lý do được phép theo từng cách đóng lớp (sơ đồ B2, Bảng 25). */
export const NHOM_LY_DO_THEO_LOAI_DONG: Readonly<
  Record<LoaiDongLop, readonly NhomLyDoDongLop[]>
> = {
  [LoaiDongLop.KET_THUC]: [
    NhomLyDoDongLop.DAT_MUC_TIEU,
    NhomLyDoDongLop.HET_KE_HOACH,
  ],
  [LoaiDongLop.HUY]: [
    NhomLyDoDongLop.PHU_HUYNH_DUNG,
    NhomLyDoDongLop.GIA_SU_THOI,
    NhomLyDoDongLop.VI_PHAM,
    NhomLyDoDongLop.QUA_HAN_TAM_DUNG,
  ],
};

const catKhoangTrang = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

function LyDoCoNoiDung(batBuoc: boolean): PropertyDecorator {
  return ValidateBy({
    name: batBuoc ? 'lyDoBatBuoc' : 'ghiChuTuyChon',
    validator: {
      validate(value: unknown) {
        if (value === undefined) return !batBuoc;
        if (typeof value !== 'string') return false;
        const len = Array.from(value).length;
        return len >= 1 && len <= LY_DO_VONG_DOI_LOP_TOI_DA;
      },
      defaultMessage: (args) =>
        `${args?.property ?? 'lyDo'} phải là chuỗi có nội dung, tối đa ${LY_DO_VONG_DOI_LOP_TOI_DA} ký tự`,
    },
  });
}

function NhomLyDoKhopLoaiDong(): PropertyDecorator {
  return ValidateBy({
    name: 'nhomLyDoKhopLoaiDong',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { loai?: unknown } | undefined;
        const loai = dto?.loai as LoaiDongLop | undefined;
        const hopLe = loai ? NHOM_LY_DO_THEO_LOAI_DONG[loai] : undefined;
        return hopLe !== undefined && hopLe.includes(value as NhomLyDoDongLop);
      },
      defaultMessage: () =>
        'nhomLyDo không khớp loai: KET_THUC nhận DAT_MUC_TIEU/HET_KE_HOACH; HUY nhận PHU_HUYNH_DUNG/GIA_SU_THOI/VI_PHAM/QUA_HAN_TAM_DUNG',
    },
  });
}

/** Trường ngày YYYY-MM-DD bắt buộc. */
function NgayBatBuoc(ten: string): PropertyDecorator {
  return (target, key) => {
    Matches(NGAY_YYYY_MM_DD, { message: `${ten} phải có dạng YYYY-MM-DD` })(
      target,
      key,
    );
    IsISO8601({ strict: true })(target, key);
  };
}

/** Trường ngày YYYY-MM-DD tùy chọn (bỏ trường = dùng mặc định). */
function NgayTuyChon(ten: string): PropertyDecorator {
  return (target, key) => {
    IsOptional()(target, key);
    NgayBatBuoc(ten)(target, key);
  };
}

// ───────────────────────────── Tạm dừng ─────────────────────────────

/** Query cho GET /classes/:id/pause-preview. */
export class PausePreviewQueryDto {
  @ApiProperty({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description: 'Ngày bắt đầu tạm dừng (giờ Việt Nam), không trước hôm nay',
    example: '2026-12-22',
  })
  @NgayBatBuoc('tuNgay')
  tuNgay: string;

  @ApiProperty({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày dự kiến học lại (không tính vào thời gian tạm dừng). Số ngày tạm dừng = ngayHocLai − tuNgay, từ 1 đến lop_tam_dung_toi_da_ngay (mặc định 30)',
    example: '2027-01-05',
  })
  @NgayBatBuoc('ngayHocLai')
  ngayHocLai: string;
}

/** Body cho POST /classes/:id/pause. */
export class PauseClassDto extends PausePreviewQueryDto {
  @ApiProperty({
    enum: NhomLyDoTamDung,
    enumName: 'NhomLyDoTamDung',
    example: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
  })
  @IsEnum(NhomLyDoTamDung)
  nhomLyDo: NhomLyDoTamDung;

  @ApiProperty({
    type: String,
    minLength: 1,
    maxLength: LY_DO_VONG_DOI_LOP_TOI_DA,
    description: 'Lý do tạm dừng (lưu LopHoc.lyDoTamDungHoacHuy và nhật ký)',
    example: 'Gia đình đi xa 14 ngày; đã thống nhất ngày dự kiến học lại.',
  })
  @Transform(catKhoangTrang)
  @LyDoCoNoiDung(true)
  lyDo: string;
}

/** Một buổi sẽ bị hủy khi tạm dừng. */
export class PauseCancelledSessionDto extends ClassSessionSummaryDto {
  @ApiProperty({
    description:
      'true: buổi nằm trong [tuNgay, ngayHocLai). false: buổi sau ngày học lại đã sinh sẵn, cũng chuyển HUY và được kích hoạt lại khi gọi POST /classes/:id/schedules/generate sau khi học lại',
    example: true,
  })
  trongThoiGianTamDung: boolean;
}

/** Phản hồi GET /classes/:id/pause-preview. */
export class PausePreviewDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-22' })
  tuNgay: string;

  @ApiProperty({ type: String, format: 'date', example: '2027-01-05' })
  ngayHocLai: string;

  @ApiProperty({ type: 'integer', example: 14 })
  soNgayTamDung: number;

  @ApiProperty({
    type: 'integer',
    description: 'Tham số lop_tam_dung_toi_da_ngay (Bảng 32)',
    example: 30,
  })
  soNgayToiDa: number;

  @ApiProperty({
    type: [PauseCancelledSessionDto],
    description:
      'Buổi CHUA_DIEN_RA (THUONG/HOC_BU) chưa bắt đầu, từ tuNgay trở đi, sắp theo giờ bắt đầu',
  })
  buoiSeHuy: PauseCancelledSessionDto[];
}

/** Thông tin đợt tạm dừng đang áp dụng (chỉ có khi lớp ở TAM_DUNG). */
export class ClassPauseInfoDto {
  @ApiProperty({
    enum: NhomLyDoTamDung,
    enumName: 'NhomLyDoTamDung',
    example: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
  })
  nhomLyDo: NhomLyDoTamDung;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Gia đình đi xa 14 ngày; đã thống nhất ngày dự kiến học lại.',
  })
  lyDo: string | null;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-22' })
  tuNgay: string;

  @ApiProperty({ type: String, format: 'date', example: '2027-01-05' })
  ngayHocLaiDuKien: string;

  @ApiProperty({
    type: 'integer',
    description: 'Số ngày tạm dừng dự kiến = ngayHocLaiDuKien − tuNgay',
    example: 14,
  })
  soNgayDuKien: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số ngày đã tạm dừng tính tới hôm nay (0 nếu chưa tới tuNgay)',
    example: 3,
  })
  soNgayDaTamDung: number;

  @ApiProperty({
    description: 'Hôm nay đã qua ngày dự kiến học lại mà lớp vẫn tạm dừng',
    example: false,
  })
  quaHanHocLai: boolean;

  @ApiProperty({
    description:
      'Đã tạm dừng quá lop_tam_dung_toi_da_ngay: điều phối liên hệ gia đình, có thể chuyển HUY (Bảng 21)',
    example: false,
  })
  quaHanToiDa: boolean;
}

/** Phản hồi POST /classes/:id/pause. */
export class PauseClassResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.TAM_DUNG,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({ type: ClassPauseInfoDto })
  tamDung: ClassPauseInfoDto;

  @ApiProperty({ type: 'integer', example: 4 })
  soBuoiDaHuy: number;
}

// ───────────────────────────── Học lại ─────────────────────────────

/** Body cho POST /classes/:id/resume. */
export class ResumeClassDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày học lại thực tế, không trước hôm nay; bỏ trường = hôm nay',
    example: '2027-01-05',
  })
  @NgayTuyChon('ngayHocLai')
  ngayHocLai?: string;

  @ApiPropertyOptional({
    type: String,
    minLength: 1,
    maxLength: LY_DO_VONG_DOI_LOP_TOI_DA,
    description: 'Ghi chú khi học lại (ví dụ: phụ huynh đã thanh toán nợ)',
    example: 'Phụ huynh đã thanh toán phiếu quá hạn.',
  })
  @Transform(catKhoangTrang)
  @LyDoCoNoiDung(false)
  ghiChu?: string;
}

/** Phản hồi POST /classes/:id/resume. */
export class ResumeClassResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.DANG_HOC,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({ type: String, format: 'date', example: '2027-01-05' })
  ngayHocLai: string;

  @ApiProperty({
    description:
      'Lớp còn lịch cố định đang hiệu lực và phân công chính: FE gọi tiếp POST /classes/:id/schedules/generate với tuNgay = ngayHocLai. false: điều chỉnh lịch cố định (PUT /classes/:id/schedules) trước',
    example: true,
  })
  coTheSinhBuoi: boolean;
}

// ───────────────────────────── Kết thúc / Hủy ─────────────────────────────

/** Query cho GET /classes/:id/closure-preview. */
export class ClosurePreviewQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    pattern: NGAY_YYYY_MM_DD.source,
    description:
      'Ngày học cuối để quyết toán, không sau max(hôm nay, ngayHocCuoiGoiY): gợi ý có thể là buổi tương lai đã ghi nghỉ không phép. Bỏ trường = ngayHocCuoiGoiY, không có thì hôm nay',
    example: '2026-12-19',
  })
  @NgayTuyChon('ngayHocCuoi')
  ngayHocCuoi?: string;
}

/** Body cho POST /classes/:id/close. */
export class CloseClassDto extends ClosurePreviewQueryDto {
  @ApiProperty({
    enum: LoaiDongLop,
    enumName: 'LoaiDongLop',
    description: 'KET_THUC chỉ từ DANG_HOC; HUY từ DANG_HOC hoặc TAM_DUNG',
    example: LoaiDongLop.HUY,
  })
  @IsEnum(LoaiDongLop)
  loai: LoaiDongLop;

  @ApiProperty({
    enum: NhomLyDoDongLop,
    enumName: 'NhomLyDoDongLop',
    description:
      'KET_THUC: DAT_MUC_TIEU, HET_KE_HOACH. HUY: PHU_HUYNH_DUNG, GIA_SU_THOI, VI_PHAM, QUA_HAN_TAM_DUNG',
    example: NhomLyDoDongLop.PHU_HUYNH_DUNG,
  })
  @NhomLyDoKhopLoaiDong()
  nhomLyDo: NhomLyDoDongLop;

  @ApiProperty({
    type: String,
    minLength: 1,
    maxLength: LY_DO_VONG_DOI_LOP_TOI_DA,
    description:
      'Diễn giải lý do (lưu LopHoc.lyDoTamDungHoacHuy, PhanCong.lyDoKetThuc và nhật ký)',
    example: 'Phụ huynh đề nghị dừng lớp để điều chỉnh kế hoạch học tập.',
  })
  @Transform(catKhoangTrang)
  @LyDoCoNoiDung(true)
  lyDo: string;
}

/** Một dòng trong bảng "Quyết toán đến buổi cuối". */
export class ClosureSettlementGroupDto {
  @ApiProperty({
    enum: NhomBuoiQuyetToan,
    enumName: 'NhomBuoiQuyetToan',
    example: NhomBuoiQuyetToan.DA_DIEN_RA,
  })
  nhom: NhomBuoiQuyetToan;

  @ApiProperty({ type: 'integer', example: 7 })
  soBuoi: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Hệ số học phí % danh nghĩa của nhóm theo Bảng 18 (điểm danh từng học viên vẫn quyết định số tiền)',
    example: 100,
  })
  heSoHocPhi: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Học phí tạm tính (VND) của các buổi trong nhóm chưa vào phiếu đã phát hành',
    example: 2_100_000,
  })
  hocPhi: number;
}

/** Phản hồi GET /classes/:id/closure-preview. */
export class ClosurePreviewDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.DANG_HOC,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({
    enum: LoaiDongLop,
    enumName: 'LoaiDongLop',
    isArray: true,
    description:
      'DANG_HOC → [KET_THUC, HUY]; TAM_DUNG → [HUY]; trạng thái khác → []',
    example: [LoaiDongLop.KET_THUC, LoaiDongLop.HUY],
  })
  loaiDongDuocPhep: LoaiDongLop[];

  @ApiProperty({ type: String, format: 'date', example: '2026-12-19' })
  ngayHocCuoi: string;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'Ngày của buổi DA_DIEN_RA / NGHI_KHONG_PHEP gần nhất (gợi ý điền sẵn)',
    example: '2026-12-19',
  })
  ngayHocCuoiGoiY: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    description: 'Ngày xử lý = hôm nay (giờ Việt Nam)',
    example: '2026-12-21',
  })
  ngayXuLy: string;

  @ApiProperty({
    type: [ClosureSettlementGroupDto],
    description: 'Luôn đủ 6 nhóm theo thứ tự cố định, kể cả nhóm 0 buổi',
  })
  nhomBuoi: ClosureSettlementGroupDto[];

  @ApiProperty({
    type: 'integer',
    description:
      'Tổng học phí tạm tính đến buổi cuối (VND); phiếu tháng vẫn theo quy tắc xác nhận 48 giờ',
    example: 2_100_000,
  })
  tongHocPhi: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Số buổi đến ngày học cuối đã nằm hết trong phiếu học phí đã phát hành (không tính lại)',
    example: 0,
  })
  soBuoiDaVaoPhieu: number;

  @ApiProperty({
    type: [ClassSessionSummaryDto],
    description:
      'Buổi chặn việc đóng lớp: CHO_XAC_NHAN, CHUA_DIEN_RA đã bắt đầu, buổi chưa diễn ra đến hết ngày học cuối, học thử chưa có kết quả, nghỉ không phép chưa rõ bên nghỉ, hoặc buổi đã diễn ra sau ngày học cuối',
  })
  buoiChuaChot: ClassSessionSummaryDto[];

  @ApiProperty({
    type: [ClassSessionSummaryDto],
    description:
      'Buổi CHUA_DIEN_RA chưa bắt đầu sau ngày học cuối, sẽ chuyển HUY',
  })
  buoiSeHuy: ClassSessionSummaryDto[];

  @ApiProperty({ example: true })
  coTheDong: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Lý do chưa đóng được lớp (null khi coTheDong = true)',
    example: null,
  })
  lyDoKhongTheDong: string | null;
}

/** Phản hồi POST /classes/:id/close. */
export class CloseClassResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00012' })
  maLopHoc: string;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    example: TrangThaiLopHoc.DANG_HOC,
  })
  trangThaiCu: TrangThaiLopHoc;

  @ApiProperty({
    enum: TrangThaiLopHoc,
    enumName: 'TrangThaiLopHoc',
    description: 'KET_THUC hoặc HUY',
    example: TrangThaiLopHoc.HUY,
  })
  trangThai: TrangThaiLopHoc;

  @ApiProperty({
    enum: NhomLyDoDongLop,
    enumName: 'NhomLyDoDongLop',
    example: NhomLyDoDongLop.PHU_HUYNH_DUNG,
  })
  nhomLyDo: NhomLyDoDongLop;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-19' })
  ngayHocCuoi: string;

  @ApiProperty({ type: 'integer', example: 2 })
  soBuoiDaHuy: number;

  @ApiProperty({
    type: 'integer',
    description: 'Số ghi danh chuyển DA_ROI',
    example: 1,
  })
  soGhiDanhDaDong: number;

  @ApiProperty({
    type: 'integer',
    description:
      'Tổng học phí tạm tính đến buổi cuối tại thời điểm đóng lớp (VND)',
    example: 2_100_000,
  })
  tongHocPhi: number;
}
