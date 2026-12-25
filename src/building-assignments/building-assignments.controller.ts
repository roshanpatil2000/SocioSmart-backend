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
import type { AuthUserPayload } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { BuildingAssignmentsService } from './building-assignments.service.js';
import { CreateBuildingAssignmentDto } from './dto/create-building-assignment.dto.js';
import { UpdateBuildingAssignmentDto } from './dto/update-building-assignment.dto.js';

@ApiTags('Building Assignments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('building-assignments')
export class BuildingAssignmentsController {
  constructor(
    private readonly buildingAssignmentsService: BuildingAssignmentsService,
  ) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({
    summary: 'List manager/chairman building and wing assignments',
  })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({ name: 'buildingId', required: false, type: Number })
  @ApiQuery({ name: 'userId', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Returns building/wing assignments with safe user details.',
  })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
    @Query('buildingId', new ParseIntPipe({ optional: true })) buildingId?: number,
    @Query('userId', new ParseIntPipe({ optional: true })) userId?: number,
  ) {
    return this.buildingAssignmentsService.findAll(
      user,
      societyId,
      buildingId,
      userId,
    );
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({
    summary: 'Assign a society user to a building or specific wing',
  })
  @ApiResponse({ status: 201, description: 'Building assignment created.' })
  @ApiResponse({
    status: 400,
    description: 'User not in society or wing does not belong to building.',
  })
  @ApiResponse({ status: 404, description: 'User or building not found.' })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateBuildingAssignmentDto,
  ) {
    return this.buildingAssignmentsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Update a building or wing assignment' })
  @ApiResponse({ status: 200, description: 'Building assignment updated.' })
  @ApiResponse({ status: 404, description: 'Building assignment not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBuildingAssignmentDto,
  ) {
    return this.buildingAssignmentsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a building or wing assignment' })
  @ApiResponse({ status: 200, description: 'Building assignment deleted.' })
  @ApiResponse({ status: 404, description: 'Building assignment not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.buildingAssignmentsService.remove(user, id);
  }
}
