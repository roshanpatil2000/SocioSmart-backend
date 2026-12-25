import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateBuildingAssignmentDto {
  @ApiPropertyOptional({
    example: 2,
    nullable: true,
    description: 'Wing ID inside the same building, or null for the entire building.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  wingId?: number | null;

  @ApiPropertyOptional({ example: 'Co-Chairman' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  designation?: string;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';
}
