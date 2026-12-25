import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RespondTutorReviewDto {
  @ApiProperty({
    description: 'Phản hồi (không rỗng, tối đa 1000 ký tự, khoảng trắng hai đầu tự cắt)',
    maxLength: 1000,
    example: 'Cảm ơn phụ huynh đã gửi đánh giá, tôi sẽ tiếp tục cố gắng.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'phanHoi không được rỗng hoặc toàn khoảng trắng' })
  @MaxLength(1000)
  phanHoi: string;
}
