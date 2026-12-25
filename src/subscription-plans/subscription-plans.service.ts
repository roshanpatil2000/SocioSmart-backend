import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BillingCycle } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto.js';
import type { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto.js';

@Injectable()
export class SubscriptionPlansService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.subscriptionPlan.findMany({
      orderBy: [{ price: 'asc' }, { name: 'asc' }],
    });
  }

  async create(dto: CreateSubscriptionPlanDto) {
    const name = dto.name.trim();
    const code = dto.code.trim().toUpperCase();

    const duplicate = await this.prisma.subscriptionPlan.findFirst({
      where: {
        OR: [{ name }, { code }],
      },
      select: { id: true, name: true, code: true },
    });

    if (duplicate) {
      throw new ConflictException(
        duplicate.code === code
          ? `A plan with code "${code}" already exists.`
          : `A plan named "${name}" already exists.`,
      );
    }

    return this.prisma.subscriptionPlan.create({
      data: {
        name,
        code,
        description: dto.description?.trim() || null,
        price: dto.price,
        billingCycle: dto.billingCycle ?? BillingCycle.monthly,
        maxUnits: dto.maxUnits ?? null,
        maxBuildings: dto.maxBuildings ?? null,
        features: dto.features?.trim() || null,
        status: 'active',
      },
    });
  }

  async update(id: number, dto: UpdateSubscriptionPlanDto) {
    const existing = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Subscription plan #${id} not found.`);
    }

    const nextName = dto.name?.trim();
    if (nextName && nextName !== existing.name) {
      const duplicate = await this.prisma.subscriptionPlan.findUnique({
        where: { name: nextName },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException(
          `A plan named "${nextName}" already exists.`,
        );
      }
    }

    return this.prisma.subscriptionPlan.update({
      where: { id },
      data: {
        ...(nextName !== undefined && { name: nextName }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.billingCycle !== undefined && {
          billingCycle: dto.billingCycle,
        }),
        ...(dto.maxUnits !== undefined && { maxUnits: dto.maxUnits }),
        ...(dto.maxBuildings !== undefined && {
          maxBuildings: dto.maxBuildings,
        }),
        ...(dto.features !== undefined && {
          features: dto.features?.trim() || null,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Subscription plan #${id} not found.`);
    }

    await this.prisma.subscriptionPlan.delete({ where: { id } });

    return { deleted: true, id };
  }
}
