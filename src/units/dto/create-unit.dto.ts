import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UnitStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateUnitDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buildingId!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  wingId?: number;

  @ApiProperty({ example: 'A-101' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  unitNumber!: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  floor?: number;

  @ApiPropertyOptional({ example: '2BHK' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiPropertyOptional({ example: 1050 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  squareFeet?: number;

  @ApiPropertyOptional({ example: 2500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyMaintenance?: number;

  @ApiPropertyOptional({ enum: UnitStatus, default: UnitStatus.vacant })
  @IsOptional()
  @IsEnum(UnitStatus)
  status?: UnitStatus;

  @ApiPropertyOptional({
    enum: ['owner_occupied', 'tenant_occupied', 'vacant'],
    default: 'vacant',
  })
  @IsOptional()
  @IsIn(['owner_occupied', 'tenant_occupied', 'vacant'])
  occupancyStatus?: 'owner_occupied' | 'tenant_occupied' | 'vacant';
}
