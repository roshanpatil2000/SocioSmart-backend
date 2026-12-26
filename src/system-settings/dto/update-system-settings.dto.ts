import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSystemSettingsDto {
  @ApiPropertyOptional({ example: 'Smart Society Management. Simple. Secure. Connected.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  platformTagline?: string;

  @ApiPropertyOptional({ example: 'support@sociosmart.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  supportEmail?: string;

  @ApiPropertyOptional({ example: 'INR (₹)' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  defaultCurrency?: string;
}
