import { ApiPropertyOptional } from '@nestjs/swagger';
import { UnitStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateUnitDto {
  @ApiPropertyOptional({ example: 'A-102' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  unitNumber?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  floor?: number;

  @ApiPropertyOptional({ example: '3BHK' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiPropertyOptional({ example: 1450 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  squareFeet?: number;

  @ApiPropertyOptional({ example: 3500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyMaintenance?: number;

  @ApiPropertyOptional({ enum: UnitStatus })
  @IsOptional()
  @IsEnum(UnitStatus)
  status?: UnitStatus;

  @ApiPropertyOptional({
    enum: ['owner_occupied', 'tenant_occupied', 'vacant'],
  })
  @IsOptional()
  @IsIn(['owner_occupied', 'tenant_occupied', 'vacant'])
  occupancyStatus?: 'owner_occupied' | 'tenant_occupied' | 'vacant';
}
