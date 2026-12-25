import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBuildingDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Target society ID (required for Super Admin; ignored for Society Admin).',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  societyId?: number;

  @ApiProperty({ example: 'Tower A (Magnolia)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 14 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalFloors?: number;

  @ApiPropertyOptional({ example: 'Residential tower facing central park' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}
