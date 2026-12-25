import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateBuildingDto {
  @ApiPropertyOptional({ example: 'Tower A' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 16 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalFloors?: number;

  @ApiPropertyOptional({ example: 'Updated block description' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}
