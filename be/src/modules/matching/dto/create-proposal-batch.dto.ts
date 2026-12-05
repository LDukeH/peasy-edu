import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  Min,
} from 'class-validator';

/** NV điều phối gửi một đợt đề xuất cho phụ huynh (Mục 6.3). */
export class CreateProposalBatchDto {
  @ApiProperty({
    description: 'id yêu cầu đang ở trạng thái DANG_TIM_GS',
    type: 'integer',
    example: 12,
  })
  @IsInt()
  @Min(1)
  yeuCauId: number;

  @ApiProperty({
    description:
      'id gia sư theo thứ tự ưu tiên: phần tử đầu là thứ tự 1. Số lượng tối đa kiểm theo tham số de_xuat_so_ho_so_toi_da (mặc định 3); mỗi gia sư phải còn đủ tiêu chí cứng tại thời điểm gửi.',
    type: 'array',
    items: { type: 'integer', minimum: 1 },
    minItems: 1,
    uniqueItems: true,
    example: [16, 3, 7],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  giaSuIds: number[];
}
