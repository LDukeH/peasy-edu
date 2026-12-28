import { ApiProperty } from '@nestjs/swagger';

export class PendingTutorReviewDto {
  @ApiProperty({ type: 'integer', example: 7 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00007' })
  maLop: string;

  @ApiProperty({ example: 'Toán' })
  tenMon: string;

  @ApiProperty({ type: 'integer', example: 3 })
  giaSuId: number;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  tenGiaSu: string;

  @ApiProperty({ type: [String], example: ['Nguyễn Bảo An'] })
  tenHocVien: string[];
}

export class PendingTutorReviewListDto {
  @ApiProperty({
    description: 'Kỳ tháng đang được phụ huynh chấm điểm (tháng liền trước)',
    example: '2026-11',
  })
  kyThang: string;

  @ApiProperty({ type: [PendingTutorReviewDto] })
  items: PendingTutorReviewDto[];
}

export class TutorReviewDto {
  @ApiProperty({ type: 'integer', example: 1 })
  id: number;

  @ApiProperty({ example: 'DG00001' })
  ma: string;

  @ApiProperty({ type: 'integer', example: 7 })
  lopHocId: number;

  @ApiProperty({ example: 'LP00007' })
  maLop: string;

  @ApiProperty({ example: 'Toán' })
  tenMon: string;

  @ApiProperty({ type: 'integer', example: 3 })
  giaSuId: number;

  @ApiProperty({ example: 'Vũ Ngọc Hân' })
  tenGiaSu: string;

  @ApiProperty({ example: '2026-11' })
  kyThang: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  diemChuyenMon: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  diemPhuongPhap: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 5 })
  diemDungGio: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  diemThaiDo: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Gia sư nhiệt tình.',
  })
  nhanXet: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  thoiDiemGui: string;

  @ApiProperty({
    description: 'Hạn chỉnh sửa đánh giá (thoiDiemGui + hanSuaNgay ngày)',
    type: String,
    format: 'date-time',
  })
  hanSua: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  phanHoi: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  thoiDiemPhanHoi: string | null;
}

export class TutorReviewListDto {
  @ApiProperty({ type: [TutorReviewDto] })
  items: TutorReviewDto[];

  @ApiProperty({ type: 'integer', example: 10 })
  total: number;

  @ApiProperty({ type: 'integer', example: 1 })
  page: number;

  @ApiProperty({ type: 'integer', example: 20 })
  pageSize: number;
}
