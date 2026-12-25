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
import { CreateResidentDto } from './dto/create-resident.dto.js';
import { UpdateResidentDto } from './dto/update-resident.dto.js';
import { ResidentsService } from './residents.service.js';

@ApiTags('Residents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('residents')
export class ResidentsController {
  constructor(private readonly residentsService: ResidentsService) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'List residents linked to units in a society' })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({ name: 'buildingId', required: false, type: Number })
  @ApiQuery({ name: 'unitId', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Returns resident links with safe user and unit details.',
  })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
    @Query('buildingId', new ParseIntPipe({ optional: true })) buildingId?: number,
    @Query('unitId', new ParseIntPipe({ optional: true })) unitId?: number,
  ) {
    return this.residentsService.findAll(user, societyId, buildingId, unitId);
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Link a society user to a unit as owner or tenant' })
  @ApiResponse({ status: 201, description: 'Resident link created.' })
  @ApiResponse({ status: 400, description: 'User does not belong to society.' })
  @ApiResponse({ status: 404, description: 'User or unit not found.' })
  @ApiResponse({
    status: 409,
    description: 'User is already linked to this unit.',
  })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateResidentDto,
  ) {
    return this.residentsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Update a resident link' })
  @ApiResponse({ status: 200, description: 'Resident link updated.' })
  @ApiResponse({ status: 404, description: 'Resident link not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateResidentDto,
  ) {
    return this.residentsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a resident link' })
  @ApiResponse({ status: 200, description: 'Resident link deleted.' })
  @ApiResponse({ status: 404, description: 'Resident link not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.residentsService.remove(user, id);
  }
}
