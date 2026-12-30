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
import { BuildingsService } from './buildings.service.js';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';

@ApiTags('Buildings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('buildings')
export class BuildingsController {
  constructor(private readonly buildingsService: BuildingsService) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'List buildings for a society' })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Returns buildings with wing/unit counts.' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
  ) {
    return this.buildingsService.findAll(user, societyId);
  }

  @Get(':id')
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman')
  @ApiOperation({ summary: 'Get a single building/block by ID' })
  @ApiResponse({ status: 200, description: 'Returns building details with wing/unit counts.' })
  @ApiResponse({ status: 404, description: 'Building not found.' })
  findOne(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.buildingsService.findOne(user, id);
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Create a building/block in a society' })
  @ApiResponse({ status: 201, description: 'Building created.' })
  @ApiResponse({ status: 409, description: 'Building name already exists in society.' })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateBuildingDto,
  ) {
    return this.buildingsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Update a building/block' })
  @ApiResponse({ status: 200, description: 'Building updated.' })
  @ApiResponse({ status: 404, description: 'Building not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBuildingDto,
  ) {
    return this.buildingsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a building/block' })
  @ApiResponse({ status: 200, description: 'Building deleted.' })
  @ApiResponse({ status: 404, description: 'Building not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.buildingsService.remove(user, id);
  }
}
