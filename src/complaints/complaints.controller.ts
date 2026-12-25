import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ComplaintPriority, ComplaintStatus } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ComplaintsService } from './complaints.service.js';
import { CreateComplaintDto } from './dto/create-complaint.dto.js';
import { UpdateComplaintDto } from './dto/update-complaint.dto.js';

@ApiTags('Complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Get()
  @Roles(
    'super_admin',
    'society_admin',
    'committee_member',
    'building_chairman',
    'resident',
  )
  @ApiOperation({
    summary: 'List complaints (residents only see their own submissions)',
  })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: ComplaintStatus })
  @ApiQuery({ name: 'priority', required: false, enum: ComplaintPriority })
  @ApiResponse({
    status: 200,
    description: 'Returns complaints newest first.',
  })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
    @Query('status') status?: ComplaintStatus,
    @Query('priority') priority?: ComplaintPriority,
  ) {
    return this.complaintsService.findAll(user, societyId, status, priority);
  }

  @Post()
  @Roles(
    'super_admin',
    'society_admin',
    'committee_member',
    'building_chairman',
    'resident',
  )
  @ApiOperation({ summary: 'Submit a new complaint' })
  @ApiResponse({ status: 201, description: 'Complaint submitted.' })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateComplaintDto,
  ) {
    return this.complaintsService.create(user, dto);
  }

  @Patch(':id')
  @Roles(
    'super_admin',
    'society_admin',
    'committee_member',
    'building_chairman',
  )
  @ApiOperation({ summary: 'Update complaint status, priority, assignee, or resolution' })
  @ApiResponse({ status: 200, description: 'Complaint updated.' })
  @ApiResponse({ status: 404, description: 'Complaint not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateComplaintDto,
  ) {
    return this.complaintsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a complaint' })
  @ApiResponse({ status: 200, description: 'Complaint deleted.' })
  @ApiResponse({ status: 404, description: 'Complaint not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.complaintsService.remove(user, id);
  }
}
