import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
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
@Roles('super_admin', 'society_admin')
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

  @Get('reports')
  @ApiOperation({
    summary: 'Get multi-society global financial reports (Super Admin)',
  })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({
    name: 'report',
    required: false,
    enum: [
      'monthly_finance',
      'billing',
      'collection',
      'outstanding',
      'expense',
      'income',
      'income_vs_expense',
    ],
  })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'month', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'buildingId', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Returns report data & totals.' })
  getReport(
    @Query('societyId') societyId?: string,
    @Query('report') report?: string,
    @Query('year') year?: string,
    @Query('month') month?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('buildingId') buildingId?: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
  ) {
    const parsedSocietyId = societyId ? Number(societyId) : undefined;
    const parsedYear = year ? Number(year) : undefined;
    const parsedBuildingId = buildingId ? Number(buildingId) : undefined;
    return this.billingService.getReport({
      societyId:
        parsedSocietyId && Number.isFinite(parsedSocietyId)
          ? parsedSocietyId
          : undefined,
      report,
      year: parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined,
      month: month || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      buildingId:
        parsedBuildingId && Number.isFinite(parsedBuildingId)
          ? parsedBuildingId
          : undefined,
      status: status || undefined,
      category: category || undefined,
    });
  }

  @Get('bills/:id/print')
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiOperation({ summary: 'Render printable HTML bill using category-specific template' })
  printBill(@Param('id', ParseIntPipe) id: number) {
    return this.billingService.getPrintableBillHtml(id);
  }
}
