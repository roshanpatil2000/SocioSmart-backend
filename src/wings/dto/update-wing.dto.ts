import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateWingDto {
  @ApiProperty({ example: 'Wing A2' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;
}
