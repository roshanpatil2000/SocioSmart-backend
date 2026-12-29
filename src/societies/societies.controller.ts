import {
  Body,
  Controller,
  Delete,
  Get,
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
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateSocietyDto } from './dto/create-society.dto.js';
import { UpdateSocietyDto } from './dto/update-society.dto.js';
import { SocietiesService } from './societies.service.js';

@ApiTags('Societies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('societies')
export class SocietiesController {
  constructor(private readonly societiesService: SocietiesService) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman', 'resident')
  @ApiOperation({ summary: 'List all societies (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns all societies newest first.' })
  findAll() {
    return this.societiesService.findAll();
  }

  @Get(':id')
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman', 'resident')
  @ApiOperation({ summary: 'Get a single society by ID (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns the society record.' })
  @ApiResponse({ status: 404, description: 'Society not found.' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.societiesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new society (Super Admin only)' })
  @ApiResponse({ status: 201, description: 'Society created.' })
  @ApiResponse({ status: 409, description: 'Society code already exists.' })
  create(@Body() dto: CreateSocietyDto) {
    return this.societiesService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a society (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Society updated.' })
  @ApiResponse({ status: 404, description: 'Society not found.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSocietyDto,
  ) {
    return this.societiesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a society (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Society deleted.' })
  @ApiResponse({ status: 404, description: 'Society not found.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.societiesService.remove(id);
  }
}
