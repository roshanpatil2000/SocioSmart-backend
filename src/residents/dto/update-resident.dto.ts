import { ApiPropertyOptional } from '@nestjs/swagger';
import { OccupancyType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateResidentDto {
  @ApiPropertyOptional({ enum: OccupancyType })
  @IsOptional()
  @IsEnum(OccupancyType)
  occupancyType?: OccupancyType;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';

  @ApiPropertyOptional({ example: 'Rajesh Sharma' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string | null;

  @ApiPropertyOptional({ example: '+91 98200 12345' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  emergencyContactPhone?: string | null;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  familyCount?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  vehicleCount?: number;

  @ApiPropertyOptional({ example: 'Rajesh Sharma' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  ownerName?: string | null;

  @ApiPropertyOptional({ example: '+91 98200 12345' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  ownerPhone?: string | null;

  @ApiPropertyOptional({ example: 'Amit Patel' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  tenantName?: string | null;

  @ApiPropertyOptional({ example: '+91 98200 54321' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  tenantPhone?: string | null;

  @ApiPropertyOptional({ example: 'amit@example.com' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  tenantEmail?: string | null;

  @ApiPropertyOptional({ example: '2026-10-04' })
  @IsOptional()
  @IsString()
  moveInDate?: string | null;
}
