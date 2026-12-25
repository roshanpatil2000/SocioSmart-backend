import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateWingDto {
  @ApiProperty({ example: 1, description: 'Building ID this wing belongs to.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buildingId!: number;

  @ApiProperty({ example: 'Wing A1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;
}
