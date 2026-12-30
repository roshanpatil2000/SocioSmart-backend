import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSocietyDto {
  @ApiProperty({ example: 'Green Valley Heights' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ example: 'Green Valley Heights Co-op. Housing Society Ltd.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  legalName?: string;

  @ApiPropertyOptional({ example: '+91 98200 11111' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  securityPhone?: string;

  @ApiProperty({ example: 'GVH-PUN' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code!: string;

  @ApiPropertyOptional({ example: 'MH/PUNE/HSG/2026/00123' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  registrationNo?: string;

  @ApiPropertyOptional({ example: 1, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  planId?: number | null;

  @ApiPropertyOptional({ example: 'Modern smart community living' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tagline?: string;

  @ApiProperty({ example: 'Survey 108, Baner-Pashan Link Road' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ example: 'Pune' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city!: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  state!: string;

  @ApiProperty({ example: '411045' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  pincode!: string;

  @ApiProperty({ example: '+91 98200 54321' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  contactNumber!: string;

  @ApiProperty({ example: 'office@greenvalley.example' })
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiPropertyOptional({ example: '₹' })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  currencySymbol?: string;

  @ApiPropertyOptional({
    description: 'JSON object storing Block Chairman module view permissions.',
  })
  @IsOptional()
  chairmanPermissions?: Record<string, boolean>;
}
