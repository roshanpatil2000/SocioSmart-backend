import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UpdateSystemSettingsDto } from './dto/update-system-settings.dto.js';
import { SystemSettingsService } from './system-settings.service.js';

@ApiTags('System Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('system-settings')
export class SystemSettingsController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get global platform settings (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns platform settings.' })
  getSettings() {
    return this.systemSettingsService.getSettings();
  }

  @Patch()
  @ApiOperation({
    summary: 'Update global platform settings (Super Admin only)',
  })
  @ApiResponse({ status: 200, description: 'Platform settings updated.' })
  updateSettings(@Body() dto: UpdateSystemSettingsDto) {
    return this.systemSettingsService.updateSettings(dto);
  }
}
