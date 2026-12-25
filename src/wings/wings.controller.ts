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
import { CreateWingDto } from './dto/create-wing.dto.js';
import { UpdateWingDto } from './dto/update-wing.dto.js';
import { WingsService } from './wings.service.js';

@ApiTags('Wings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('wings')
export class WingsController {
  constructor(private readonly wingsService: WingsService) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'List wings inside a building' })
  @ApiQuery({ name: 'buildingId', required: true, type: Number })
  @ApiResponse({ status: 200, description: 'Returns wings with unit counts.' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('buildingId', ParseIntPipe) buildingId: number,
  ) {
    return this.wingsService.findAll(user, buildingId);
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Create a wing inside a building' })
  @ApiResponse({ status: 201, description: 'Wing created.' })
  @ApiResponse({ status: 409, description: 'Wing name already exists in building.' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateWingDto) {
    return this.wingsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Rename a wing' })
  @ApiResponse({ status: 200, description: 'Wing updated.' })
  @ApiResponse({ status: 404, description: 'Wing not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWingDto,
  ) {
    return this.wingsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a wing' })
  @ApiResponse({ status: 200, description: 'Wing deleted.' })
  @ApiResponse({ status: 404, description: 'Wing not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wingsService.remove(user, id);
  }
}
