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
import { CreateUnitDto } from './dto/create-unit.dto.js';
import { UpdateUnitDto } from './dto/update-unit.dto.js';
import { UnitsService } from './units.service.js';

@ApiTags('Units')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('units')
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'List units/flats in a building' })
  @ApiQuery({ name: 'buildingId', required: true, type: Number })
  @ApiQuery({ name: 'wingId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Returns units ordered by floor and unit number.' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('buildingId', ParseIntPipe) buildingId: number,
    @Query('wingId', new ParseIntPipe({ optional: true })) wingId?: number,
  ) {
    return this.unitsService.findAll(user, buildingId, wingId);
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Create a unit/flat in a building' })
  @ApiResponse({ status: 201, description: 'Unit created.' })
  @ApiResponse({ status: 400, description: 'Wing does not belong to building.' })
  @ApiResponse({ status: 409, description: 'Unit number already exists in society.' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateUnitDto) {
    return this.unitsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Update a unit/flat' })
  @ApiResponse({ status: 200, description: 'Unit updated.' })
  @ApiResponse({ status: 404, description: 'Unit not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUnitDto,
  ) {
    return this.unitsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a unit/flat' })
  @ApiResponse({ status: 200, description: 'Unit deleted.' })
  @ApiResponse({ status: 404, description: 'Unit not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.unitsService.remove(user, id);
  }
}
