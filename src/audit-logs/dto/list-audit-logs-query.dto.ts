import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListAuditLogsQueryDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Filter audit logs by society ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  societyId?: number;

  @ApiPropertyOptional({
    example: 50,
    description: 'Maximum number of records to return (1–200, default 50)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
