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
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Roshan Patil' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'roshan@societymanagement.example' })
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @ApiPropertyOptional({ example: '9876543210' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password!: string;

  @ApiProperty({ example: 'resident' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  roleName!: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Required when creating non-super_admin users as Super Admin.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  societyId?: number;
}
