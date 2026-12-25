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
  @ApiOperation({ summary: 'List all subscription plans (Super Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns plans ordered by price.' })
  findAll() {
    return this.subscriptionPlansService.findAll();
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
