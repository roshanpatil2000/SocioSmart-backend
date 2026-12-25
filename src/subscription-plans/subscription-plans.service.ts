import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BillingCycle } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AssignSubscriptionDto } from './dto/assign-subscription.dto.js';
import type { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto.js';
import type { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto.js';

type PlanOfferLike = {
  price: { toString(): string } | number;
  priceYearly: { toString(): string } | number;
  offerPriceMonthly: { toString(): string } | number | null;
  offerPriceYearly: { toString(): string } | number | null;
  offerStartsAt: Date | null;
  offerEndsAt: Date | null;
};

export function isPlanOfferActive(
  plan: PlanOfferLike,
  now: Date = new Date(),
): boolean {
  const hasMonthlyDiscount =
    plan.offerPriceMonthly !== null &&
    Number(plan.offerPriceMonthly) < Number(plan.price);
  const hasYearlyDiscount =
    plan.offerPriceYearly !== null &&
    Number(plan.offerPriceYearly) < Number(plan.priceYearly);

  if (!hasMonthlyDiscount && !hasYearlyDiscount) {
    return false;
  }

  if (plan.offerStartsAt && now.getTime() < plan.offerStartsAt.getTime()) {
    return false;
  }

  if (plan.offerEndsAt && now.getTime() > plan.offerEndsAt.getTime()) {
    return false;
  }

  return true;
}

@Injectable()
export class SubscriptionPlansService {
  constructor(private readonly prisma: PrismaService) {}

  private withOfferStatus<T extends PlanOfferLike>(plan: T) {
    return {
      ...plan,
      isOfferActive: isPlanOfferActive(plan),
    };
  }

  private validateOfferDates(startsAt?: Date | null, endsAt?: Date | null) {
    if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException(
        'Offer end date must be after the offer start date.',
      );
    }
  }

  async findAll() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      include: {
        societies: {
          select: { id: true, name: true, code: true, status: true },
          orderBy: { name: 'asc' },
        },
        _count: {
          select: { societies: true, subscriptions: true },
        },
      },
      orderBy: [{ price: 'asc' }, { name: 'asc' }],
    });
    return plans.map((plan) => this.withOfferStatus(plan));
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

    const priceYearly =
      dto.priceYearly !== undefined ? dto.priceYearly : Number(dto.price) * 10;

    const offerStartsAt = dto.offerStartsAt ? new Date(dto.offerStartsAt) : null;
    const offerEndsAt = dto.offerEndsAt ? new Date(dto.offerEndsAt) : null;
    this.validateOfferDates(offerStartsAt, offerEndsAt);

    const created = await this.prisma.subscriptionPlan.create({
      data: {
        name,
        code,
        description: dto.description?.trim() || null,
        price: dto.price,
        priceYearly,
        offerLabel: dto.offerLabel?.trim() || null,
        offerPriceMonthly: dto.offerPriceMonthly ?? null,
        offerPriceYearly: dto.offerPriceYearly ?? null,
        offerStartsAt,
        offerEndsAt,
        billingCycle: dto.billingCycle ?? BillingCycle.monthly,
        maxUnits: dto.maxUnits ?? null,
        maxBuildings: dto.maxBuildings ?? null,
        features: dto.features?.trim() || null,
        status: dto.isEnabled === false ? 'inactive' : 'active',
        isEnabled: dto.isEnabled ?? true,
      },
      include: {
        societies: {
          select: { id: true, name: true, code: true, status: true },
        },
        _count: {
          select: { societies: true, subscriptions: true },
        },
      },
    });
    return this.withOfferStatus(created);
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

    const nextIsEnabled = dto.isEnabled;
    const nextStatus =
      dto.status ??
      (nextIsEnabled !== undefined
        ? nextIsEnabled
          ? 'active'
          : 'inactive'
        : undefined);

    const nextOfferStartsAt =
      dto.offerStartsAt !== undefined
        ? dto.offerStartsAt
          ? new Date(dto.offerStartsAt)
          : null
        : existing.offerStartsAt;
    const nextOfferEndsAt =
      dto.offerEndsAt !== undefined
        ? dto.offerEndsAt
          ? new Date(dto.offerEndsAt)
          : null
        : existing.offerEndsAt;
    this.validateOfferDates(nextOfferStartsAt, nextOfferEndsAt);

    const updated = await this.prisma.subscriptionPlan.update({
      where: { id },
      data: {
        ...(nextName !== undefined && { name: nextName }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.priceYearly !== undefined && { priceYearly: dto.priceYearly }),
        ...(dto.offerLabel !== undefined && {
          offerLabel: dto.offerLabel?.trim() || null,
        }),
        ...(dto.offerPriceMonthly !== undefined && {
          offerPriceMonthly: dto.offerPriceMonthly,
        }),
        ...(dto.offerPriceYearly !== undefined && {
          offerPriceYearly: dto.offerPriceYearly,
        }),
        ...(dto.offerStartsAt !== undefined && {
          offerStartsAt: nextOfferStartsAt,
        }),
        ...(dto.offerEndsAt !== undefined && {
          offerEndsAt: nextOfferEndsAt,
        }),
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
        ...(nextStatus !== undefined && { status: nextStatus }),
        ...(nextIsEnabled !== undefined && { isEnabled: nextIsEnabled }),
      },
      include: {
        societies: {
          select: { id: true, name: true, code: true, status: true },
        },
        _count: {
          select: { societies: true, subscriptions: true },
        },
      },
    });
    return this.withOfferStatus(updated);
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

  async listSocietySubscriptions() {
    const societies = await this.prisma.society.findMany({
      select: {
        id: true,
        name: true,
        code: true,
        city: true,
        state: true,
        status: true,
        planId: true,
        plan: {
          select: { id: true, name: true, code: true },
        },
        subscriptions: {
          where: { status: 'active' },
          orderBy: { id: 'desc' },
          take: 1,
          include: {
            plan: {
              select: {
                id: true,
                name: true,
                code: true,
                price: true,
                priceYearly: true,
                maxUnits: true,
              },
            },
          },
        },
      },
      orderBy: { id: 'asc' },
    });

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    return societies.map((soc) => {
      const activeSub = soc.subscriptions[0] ?? null;
      let daysLeft: number | null = null;
      let subscriptionStatus: 'active' | 'expiring_soon' | 'expired' | 'none' =
        'none';

      if (activeSub) {
        const end = new Date(activeSub.endDate);
        end.setUTCHours(0, 0, 0, 0);
        daysLeft = Math.floor(
          (end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (daysLeft < 0) {
          subscriptionStatus = 'expired';
        } else if (daysLeft <= 30) {
          subscriptionStatus = 'expiring_soon';
        } else {
          subscriptionStatus = 'active';
        }
      }

      return {
        id: soc.id,
        name: soc.name,
        code: soc.code,
        city: soc.city,
        state: soc.state,
        status: soc.status,
        subscriptionId: activeSub?.id ?? null,
        plan: activeSub?.plan ?? soc.plan ?? null,
        startDate: activeSub?.startDate ?? null,
        endDate: activeSub?.endDate ?? null,
        billingCycle: activeSub?.billingCycle ?? null,
        durationMonths: activeSub?.customMonths ?? null,
        price: activeSub?.price ?? null,
        daysLeft,
        subscriptionStatus,
      };
    });
  }

  async assignSubscription(
    dto: AssignSubscriptionDto,
    actorUserId?: number | null,
  ) {
    const society = await this.prisma.society.findUnique({
      where: { id: dto.societyId },
      select: { id: true, name: true, code: true },
    });
    if (!society) {
      throw new NotFoundException(`Society #${dto.societyId} not found.`);
    }

    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: dto.planId },
    });
    if (!plan) {
      throw new NotFoundException(`Subscription plan #${dto.planId} not found.`);
    }

    if (!plan.isEnabled) {
      throw new BadRequestException(
        `The plan "${plan.name}" is currently disabled. New assignments to disabled plans are not allowed.`,
      );
    }

    const durationMonths = Math.min(Math.max(dto.durationMonths ?? 12, 1), 120);

    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
    startDate.setUTCHours(0, 0, 0, 0);

    let endDate: Date;
    if (dto.endDate) {
      endDate = new Date(dto.endDate);
      endDate.setUTCHours(0, 0, 0, 0);
      if (endDate.getTime() <= startDate.getTime()) {
        throw new BadRequestException('End date must be after start date.');
      }
    } else {
      endDate = new Date(startDate);
      endDate.setUTCMonth(endDate.getUTCMonth() + durationMonths);
    }

    const offerActive = isPlanOfferActive(plan);
    const monthlyPrice =
      offerActive &&
      plan.offerPriceMonthly !== null &&
      Number(plan.offerPriceMonthly) < Number(plan.price)
        ? Number(plan.offerPriceMonthly)
        : Number(plan.price);
    const yearlyPrice =
      offerActive &&
      plan.offerPriceYearly !== null &&
      Number(plan.offerPriceYearly) < Number(plan.priceYearly)
        ? Number(plan.offerPriceYearly)
        : Number(plan.priceYearly);
    const computedPrice =
      dto.price !== undefined && dto.price >= 0
        ? dto.price
        : durationMonths === 12
          ? yearlyPrice > 0
            ? yearlyPrice
            : monthlyPrice * 12
          : durationMonths === 1
            ? monthlyPrice
            : monthlyPrice * durationMonths;

    const billingCycle =
      durationMonths === 12
        ? 'yearly'
        : durationMonths === 1
          ? 'monthly'
          : 'custom';

    return this.prisma.$transaction(async (tx) => {
      const currentSub = await tx.subscription.findFirst({
        where: { societyId: society.id, status: 'active' },
        orderBy: { id: 'desc' },
        include: {
          plan: {
            select: { id: true, name: true, maxUnits: true, price: true },
          },
        },
      });

      let changeType = 'initial';
      if (currentSub) {
        if (currentSub.planId !== plan.id) {
          const currMaxUnits = currentSub.plan.maxUnits ?? 0;
          const newMaxUnits = plan.maxUnits ?? 0;
          const currPrice = Number(currentSub.plan.price);
          if (newMaxUnits > currMaxUnits || monthlyPrice > currPrice) {
            changeType = 'upgrade';
          } else {
            changeType = 'downgrade';
          }
        } else if (endDate.getTime() > currentSub.endDate.getTime()) {
          changeType = 'renewal';
        } else {
          changeType = 'duration_adjustment';
        }
      }

      await tx.subscription.updateMany({
        where: { societyId: society.id, status: 'active' },
        data: { status: 'cancelled' },
      });

      const created = await tx.subscription.create({
        data: {
          societyId: society.id,
          planId: plan.id,
          startDate,
          endDate,
          status: 'active',
          billingCycle,
          customMonths: durationMonths,
          price: computedPrice,
        },
        include: {
          plan: { select: { id: true, name: true, code: true } },
          society: { select: { id: true, name: true, code: true } },
        },
      });

      await tx.society.update({
        where: { id: society.id },
        data: { planId: plan.id },
      });

      const auditNote =
        dto.notes?.trim() ||
        `Subscription ${changeType.replace('_', ' ')} configured by Master Administrator`;

      await tx.subscriptionHistory.create({
        data: {
          societyId: society.id,
          previousPlanId: currentSub?.planId ?? null,
          newPlanId: plan.id,
          previousStartDate: currentSub?.startDate ?? null,
          previousEndDate: currentSub?.endDate ?? null,
          newStartDate: startDate,
          newEndDate: endDate,
          durationMonths,
          priceApplied: computedPrice,
          billingCycle,
          changeType,
          performedByUserId: actorUserId ?? null,
          notes: auditNote,
        },
      });

      return created;
    });
  }

  async listHistory() {
    return this.prisma.subscriptionHistory.findMany({
      include: {
        society: { select: { id: true, name: true, code: true } },
        previousPlan: { select: { id: true, name: true, code: true } },
        newPlan: { select: { id: true, name: true, code: true } },
        performedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
