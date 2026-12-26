import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class SaveMaintenanceConfigDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  societyId!: number;

  @ApiProperty({ enum: ['flat', 'bhk_type', 'per_sqft', 'custom_unit'] })
  @IsIn(['flat', 'bhk_type', 'per_sqft', 'custom_unit'])
  mode!: 'flat' | 'bhk_type' | 'per_sqft' | 'custom_unit';

  @ApiPropertyOptional({ example: 600 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  flatOwnerAmount?: number;

  @ApiPropertyOptional({ example: 650 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  flatTenantAmount?: number;

  @ApiPropertyOptional({ example: 2.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  ratePerSqft?: number;

  @ApiPropertyOptional({ enum: ['none', 'fixed', 'percent'] })
  @IsOptional()
  @IsIn(['none', 'fixed', 'percent'])
  tenantSurchargeType?: 'none' | 'fixed' | 'percent';

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tenantSurchargeValue?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  latePenaltyEnabled?: boolean;

  @ApiPropertyOptional({ enum: ['fixed', 'percent'] })
  @IsOptional()
  @IsIn(['fixed', 'percent'])
  latePenaltyType?: 'fixed' | 'percent';

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  latePenaltyValue?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  gracePeriodDays?: number;

  @ApiPropertyOptional({
    example: '[{"name":"Sinking Fund","amount":200,"enabled":true}]',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  extraChargesJson?: string | null;
}
