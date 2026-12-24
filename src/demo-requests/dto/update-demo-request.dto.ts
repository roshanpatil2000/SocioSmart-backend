import { ApiPropertyOptional } from '@nestjs/swagger';
import { DemoRequestStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Super Admin payload to update lead workflow status or internal notes.
 */
export class UpdateDemoRequestDto {
  @ApiPropertyOptional({ enum: DemoRequestStatus })
  @IsOptional()
  @IsEnum(DemoRequestStatus)
  status?: DemoRequestStatus;

  @ApiPropertyOptional({ example: 'Scheduled walkthrough for Friday 4 PM.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
