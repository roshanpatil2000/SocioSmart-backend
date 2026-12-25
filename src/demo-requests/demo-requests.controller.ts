import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { DemoRequestsService } from './demo-requests.service.js';
import { CreateDemoRequestDto } from './dto/create-demo-request.dto.js';
import { UpdateDemoRequestDto } from './dto/update-demo-request.dto.js';

@ApiTags('Demo Requests')
@Controller('demo-requests')
export class DemoRequestsController {
  constructor(private readonly demoRequestsService: DemoRequestsService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a public demo request lead (5/hour per IP)' })
  @ApiResponse({ status: 201, description: 'Demo request saved with pending status.' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP.' })
  async create(@Body() dto: CreateDemoRequestDto) {
    return this.demoRequestsService.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all demo requests (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns demo requests newest first.' })
  async findAll() {
    return this.demoRequestsService.findAll();
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update demo request status or notes (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Demo request updated.' })
  @ApiResponse({ status: 404, description: 'Demo request not found.' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDemoRequestDto,
  ) {
    return this.demoRequestsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a demo request (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Demo request deleted.' })
  @ApiResponse({ status: 404, description: 'Demo request not found.' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.demoRequestsService.remove(id);
  }
}
