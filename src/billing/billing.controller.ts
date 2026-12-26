import {
  Body,
  Controller,
  Get,
  Post,
  Put,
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
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { BillingService } from './billing.service.js';
import { SaveBhkRuleDto } from './dto/save-bhk-rule.dto.js';
import { SaveMaintenanceConfigDto } from './dto/save-maintenance-config.dto.js';

@ApiTags('Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Get multi-tenant society billing ledger & KPIs (Super Admin)',
  })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Returns billing summary.' })
  getSummary(@Query('societyId') societyId?: string) {
    const parsed = societyId ? Number(societyId) : undefined;
    return this.billingService.getSummary(
      parsed && Number.isFinite(parsed) ? parsed : undefined,
    );
  }

  @Post('bhk-rules')
  @ApiOperation({
    summary: 'Create or update a BHK maintenance rate rule for a society',
  })
  @ApiResponse({ status: 201, description: 'BHK rule saved.' })
  saveBhkRule(@Body() dto: SaveBhkRuleDto) {
    return this.billingService.saveBhkRule(dto);
  }

  @Put('maintenance-config')
  @ApiOperation({
    summary: 'Save flexible maintenance calculation config for a society',
  })
  @ApiResponse({ status: 200, description: 'Maintenance config saved.' })
  saveMaintenanceConfig(@Body() dto: SaveMaintenanceConfigDto) {
    return this.billingService.saveMaintenanceConfig(dto);
  }
}
