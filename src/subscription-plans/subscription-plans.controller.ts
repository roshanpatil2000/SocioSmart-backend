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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto.js';
import { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto.js';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto.js';
import { SubscriptionPlansService } from './subscription-plans.service.js';

@ApiTags('Subscription Plans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('subscription-plans')
export class SubscriptionPlansController {
  constructor(
    private readonly subscriptionPlansService: SubscriptionPlansService,
  ) {}

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman')
  @ApiOperation({ summary: 'List all subscription plans (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns plans ordered by price.' })
  findAll() {
    return this.subscriptionPlansService.findAll();
  }

  @Get('societies')
  @Roles('super_admin', 'society_admin', 'committee_member', 'block_chairman')
  @ApiOperation({
    summary: 'List all societies with active subscription details',
  })
  @ApiResponse({ status: 200, description: 'Society subscription directory.' })
  listSocietySubscriptions() {
    return this.subscriptionPlansService.listSocietySubscriptions();
  }

  @Post('societies/assign')
  @ApiOperation({
    summary:
      'Assign, upgrade, downgrade, or renew a society subscription contract',
  })
  @ApiResponse({ status: 201, description: 'Subscription updated and logged.' })
  assignSubscription(
    @Body() dto: AssignSubscriptionDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.subscriptionPlansService.assignSubscription(dto, user.sub);
  }

  @Get('history')
  @ApiOperation({
    summary: 'List immutable subscription change history records',
  })
  @ApiResponse({ status: 200, description: 'Auditable subscription history.' })
  listHistory() {
    return this.subscriptionPlansService.listHistory();
  }

  @Post()
  @ApiOperation({ summary: 'Create a subscription plan (Super Admin only)' })
  @ApiResponse({ status: 201, description: 'Subscription plan created.' })
  @ApiResponse({ status: 409, description: 'Plan name or code already exists.' })
  create(@Body() dto: CreateSubscriptionPlanDto) {
    return this.subscriptionPlansService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a subscription plan (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Subscription plan updated.' })
  @ApiResponse({ status: 404, description: 'Plan not found.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSubscriptionPlanDto,
  ) {
    return this.subscriptionPlansService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a subscription plan (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Subscription plan deleted.' })
  @ApiResponse({ status: 404, description: 'Plan not found.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.subscriptionPlansService.remove(id);
  }
}
