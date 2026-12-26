import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({ example: 'Roshan Patil' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'admin@societymanagement.example' })
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @ApiPropertyOptional({ example: '+91 98000 00000', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({
    description: 'Required when changing email address or phone number.',
  })
  @IsOptional()
  @IsString()
  currentPassword?: string;
}
