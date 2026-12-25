import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillingCycle } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSubscriptionPlanDto {
  @ApiProperty({ example: 'Pro Society' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({ example: 'PRO-MONTHLY' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code!: string;

  @ApiPropertyOptional({ example: 'Best for medium and large societies.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ example: 2999 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ example: 29990 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceYearly?: number;

  @ApiPropertyOptional({ example: 'Black Friday Sale', nullable: true })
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

  @ApiPropertyOptional({ example: '2026-11-25T00:00:00.000Z', nullable: true })
  @IsOptional()
  @IsDateString()
  offerStartsAt?: string | null;

  @ApiPropertyOptional({ example: '2026-12-01T23:59:59.000Z', nullable: true })
  @IsOptional()
  @IsDateString()
  offerEndsAt?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @ApiPropertyOptional({ enum: BillingCycle, default: BillingCycle.monthly })
  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @ApiPropertyOptional({ example: 250 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxUnits?: number | null;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxBuildings?: number | null;

  @ApiPropertyOptional({ example: 'Billing, Complaints, Notices, Audit Logs' })
  @IsOptional()
  @IsString()
  features?: string;
}
