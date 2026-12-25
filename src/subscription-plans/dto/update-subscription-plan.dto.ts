import { ApiPropertyOptional } from '@nestjs/swagger';
import { BillingCycle } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateSubscriptionPlanDto {
  @ApiPropertyOptional({ example: 'Pro Society Plus' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ example: 'Updated tier description.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @ApiPropertyOptional({ example: 3499 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ example: 34990 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceYearly?: number;

  @ApiPropertyOptional({ example: 'Festive Season Offer', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  offerLabel?: string | null;

  @ApiPropertyOptional({ example: 799, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offerPriceMonthly?: number | null;

  @ApiPropertyOptional({ example: 7990, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offerPriceYearly?: number | null;

  @ApiPropertyOptional({ example: '2026-11-01T00:00:00.000Z', nullable: true })
  @IsOptional()
  @IsDateString()
  offerStartsAt?: string | null;

  @ApiPropertyOptional({ example: '2026-11-15T23:59:59.000Z', nullable: true })
  @IsOptional()
  @IsDateString()
  offerEndsAt?: string | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @ApiPropertyOptional({ enum: BillingCycle })
  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @ApiPropertyOptional({ example: 500, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxUnits?: number | null;

  @ApiPropertyOptional({ example: 20, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxBuildings?: number | null;

  @ApiPropertyOptional({ example: 'Billing, Complaints, Notices, Priority Support' })
  @IsOptional()
  @IsString()
  features?: string | null;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';
}
