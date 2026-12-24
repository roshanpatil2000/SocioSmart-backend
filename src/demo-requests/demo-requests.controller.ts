import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { DemoRequestsService } from './demo-requests.service.js';
import { CreateDemoRequestDto } from './dto/create-demo-request.dto.js';

@ApiTags('Demo Requests')
@Controller('demo-requests')
export class DemoRequestsController {
  constructor(private readonly demoRequestsService: DemoRequestsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a public demo request lead' })
  @ApiResponse({ status: 201, description: 'Demo request saved with pending status.' })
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
}
