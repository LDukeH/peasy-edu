import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsISO8601,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { NGAY_YYYY_MM_DD } from '../../../common/dto/ngay.js';
import { ClassTutorSummaryRefDto } from './class.dto.js';
import {
  ScheduleConflictItemDto,
  TravelBufferWarningDto,
} from './schedule-conflict.dto.js';

export class TutorChangeQueryDto {
  @ApiProperty({
    format: 'date',
    description: 'Ngày cuối gia sư cũ phụ trách, theo giờ Việt Nam',
  })
  @Matches(NGAY_YYYY_MM_DD)
  @IsISO8601({ strict: true })
  ngayCuoi: string;
}
class TutorChangeTargetDto extends TutorChangeQueryDto {
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) phanCongCuId: number;
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) giaSuMoiId: number;
}
export class RecordTutorSelectionDto extends TutorChangeTargetDto {
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) phuHuynhId: number;
}
export class PreviewTutorChangeDto extends TutorChangeTargetDto {
  @ApiProperty({ description: 'Mức đã thỏa thuận với gia sư mới (VND/buổi)' })
  @IsInt()
  @Min(1000)
  @Max(2147483647)
  thuLaoMoiBuoi: number;
}
export class ConfirmTutorChangeDto extends PreviewTutorChangeDto {
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) luaChonId: number;
  @ApiProperty() @Matches(/^[a-f0-9]{64}$/) phienBan: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(1000) lyDo: string;
}
export class TutorSelectionDto extends RecordTutorSelectionDto {
  @ApiProperty() id: number;
  @ApiProperty() tenPhuHuynh: string;
  @ApiProperty() nguoiGhiNhanId: number;
  @ApiProperty({ format: 'date-time' }) thoiDiem: string;
}
class ReplacementTutorDto extends ClassTutorSummaryRefDto {
  @ApiProperty() soLopDangDay: number;
  @ApiProperty() soLopToiDa: number;
  @ApiProperty() khopLich: boolean;
}
class ParentRefDto {
  @ApiProperty() id: number;
  @ApiProperty() hoTen: string;
}
class TutorChangeScheduleDto {
  @ApiProperty() thu: number;
  @ApiProperty() gioBatDau: string;
  @ApiProperty() gioKetThuc: string;
}
export class TutorCandidatesDto {
  @ApiProperty() phanCongCuId: number;
  @ApiProperty() giaSuCu: ClassTutorSummaryRefDto;
  @ApiProperty() ngayHieuLuc: string;
  @ApiProperty({ type: [ParentRefDto] }) phuHuynh: ParentRefDto[];
  @ApiProperty({ type: [TutorChangeScheduleDto] })
  lichCoDinh: TutorChangeScheduleDto[];
  @ApiProperty({ type: [ReplacementTutorDto] }) ungVien: ReplacementTutorDto[];
  @ApiProperty({ type: TutorSelectionDto, nullable: true })
  luaChon: TutorSelectionDto | null;
}
class TutorChangeSessionDto {
  @ApiProperty() id: number;
  @ApiProperty() ma: string;
  @ApiProperty() thoiGianBatDau: string;
  @ApiProperty() thoiGianKetThuc: string;
  @ApiProperty({ type: [ScheduleConflictItemDto] })
  xungDot: ScheduleConflictItemDto[];
}
export class TutorChangePreviewDto {
  @ApiProperty() ngayHieuLuc: string;
  @ApiProperty() phienBan: string;
  @ApiProperty() coTheXacNhan: boolean;
  @ApiProperty({ type: [String] }) lyDoChan: string[];
  @ApiProperty({ type: [TutorChangeSessionDto] })
  buoiHoc: TutorChangeSessionDto[];
  @ApiProperty({ type: [TravelBufferWarningDto] })
  canhBao: TravelBufferWarningDto[];
  @ApiProperty({ type: TutorSelectionDto, nullable: true })
  luaChon: TutorSelectionDto | null;
}
export class TutorChangeResultDto {
  @ApiProperty() phanCongCuId: number;
  @ApiProperty() phanCongMoiId: number;
  @ApiProperty() ngayHieuLuc: string;
  @ApiProperty() soBuoiDaChuyen: number;
}
