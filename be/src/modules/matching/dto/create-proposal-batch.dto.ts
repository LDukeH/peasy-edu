import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  Min,
} from 'class-validator';

/** Số hồ sơ tối đa mỗi đợt (Mục 6.3; tham số de_xuat_so_ho_so_toi_da). */
export const SO_HO_SO_DE_XUAT_TOI_DA = 3;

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
      'id gia sư theo thứ tự ưu tiên: phần tử đầu là thứ tự 1. Mỗi gia sư phải còn đủ tiêu chí cứng tại thời điểm gửi.',
    type: 'array',
    items: { type: 'integer', minimum: 1 },
    minItems: 1,
    maxItems: SO_HO_SO_DE_XUAT_TOI_DA,
    uniqueItems: true,
    example: [16, 3, 7],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SO_HO_SO_DE_XUAT_TOI_DA)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  giaSuIds: number[];
}
