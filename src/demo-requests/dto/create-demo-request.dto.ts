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

/**
 * Public lead payload submitted from the landing page demo request form.
 */
export class CreateDemoRequestDto {
  @ApiProperty({ example: 'Ramesh Sharma' })
  @IsString()
  @IsNotEmpty({ message: 'Full name is required.' })
  @MaxLength(100)
  contactPerson!: string;

  @ApiProperty({ example: 'Royal Palms CHS' })
  @IsString()
  @IsNotEmpty({ message: 'Society name is required.' })
  @MaxLength(150)
  societyName!: string;

  @ApiProperty({ example: '+91 98000 00000' })
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required.' })
  @MaxLength(25)
  phone!: string;

  @ApiProperty({ example: 'admin@society.com' })
  @IsEmail({}, { message: 'A valid email address is required.' })
  @MaxLength(120)
  email!: string;

  @ApiPropertyOptional({ example: 120 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  unitsCount?: number;

  @ApiPropertyOptional({ example: 'Mumbai' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'Interested in automated maintenance billing.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}
