import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateBuildingAssignmentDto {
  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buildingId!: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Optional wing ID. Omit or set null to assign the entire building.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  wingId?: number | null;

  @ApiPropertyOptional({ example: 'Chairman' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  designation?: string;
}
