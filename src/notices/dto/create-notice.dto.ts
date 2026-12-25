import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NoticePriority } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateNoticeDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Required for Super Admin requests.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  societyId?: number;

  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description: 'Optional building ID. Omit for a society-wide notice.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buildingId?: number | null;

  @ApiProperty({ example: 'Water Tank Cleaning Schedule' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  title!: string;

  @ApiProperty({ example: 'Water supply will be paused Sunday 9 AM to 1 PM.' })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({ enum: NoticePriority, default: NoticePriority.normal })
  @IsOptional()
  @IsEnum(NoticePriority)
  priority?: NoticePriority;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string | null;
}
