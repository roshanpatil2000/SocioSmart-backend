import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * Login payload supporting either registered email address or phone number.
 */
export class LoginDto {
  @ApiProperty({
    example: 'superadmin@societymanagement.example',
    description: 'Registered email address or mobile number',
  })
  @IsString()
  @IsNotEmpty({ message: 'Email or phone number is required.' })
  identifier!: string;

  @ApiProperty({
    example: 'your-password',
    description: 'Account password',
  })
  @IsString()
  @IsNotEmpty({ message: 'Password is required.' })
  @MinLength(6, { message: 'Password must be at least 6 characters.' })
  password!: string;
}
