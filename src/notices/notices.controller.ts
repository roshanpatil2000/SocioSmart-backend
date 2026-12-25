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
import { NoticePriority } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateNoticeDto } from './dto/create-notice.dto.js';
import { UpdateNoticeDto } from './dto/update-notice.dto.js';
import { NoticesService } from './notices.service.js';

@ApiTags('Notices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notices')
export class NoticesController {
  constructor(private readonly noticesService: NoticesService) {}

  @Get()
  @Roles(
    'super_admin',
    'society_admin',
    'committee_member',
    'building_chairman',
    'resident',
  )
  @ApiOperation({ summary: 'List society notices (pinned first, newest first)' })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({ name: 'buildingId', required: false, type: Number })
  @ApiQuery({ name: 'priority', required: false, enum: NoticePriority })
  @ApiResponse({ status: 200, description: 'Returns notices with author and building.' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
    @Query('buildingId', new ParseIntPipe({ optional: true })) buildingId?: number,
    @Query('priority') priority?: NoticePriority,
  ) {
    return this.noticesService.findAll(user, societyId, buildingId, priority);
  }

  @Post()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'Publish a notice or circular' })
  @ApiResponse({ status: 201, description: 'Notice created.' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateNoticeDto) {
    return this.noticesService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'Update a notice' })
  @ApiResponse({ status: 200, description: 'Notice updated.' })
  @ApiResponse({ status: 404, description: 'Notice not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNoticeDto,
  ) {
    return this.noticesService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'Delete a notice' })
  @ApiResponse({ status: 200, description: 'Notice deleted.' })
  @ApiResponse({ status: 404, description: 'Notice not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.noticesService.remove(user, id);
  }
}
