import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BillingCycle } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { SubscriptionPlansService } from './subscription-plans.service.js';

function createMocks() {
  const prisma = {
    subscriptionPlan: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    society: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    subscription: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
    },
    subscriptionHistory: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const service = new SubscriptionPlansService(
    prisma as unknown as PrismaService,
  );
  return { prisma, service };
}

describe('SubscriptionPlansService', () => {
  it('throws ConflictException when plan code already exists', async () => {
    const { prisma, service } = createMocks();
    prisma.subscriptionPlan.findFirst.mockResolvedValue({
      id: 1,
      name: 'Starter',
      code: 'STARTER',
    });

    await expect(
      service.create({
        name: 'New Starter',
        code: 'starter',
        price: 999,
        billingCycle: BillingCycle.monthly,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when updating a missing plan', async () => {
    const { prisma, service } = createMocks();
    prisma.subscriptionPlan.findUnique.mockResolvedValue(null);

    await expect(
      service.update(999, { status: 'inactive' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an existing subscription plan', async () => {
    const { prisma, service } = createMocks();
    prisma.subscriptionPlan.findUnique.mockResolvedValue({ id: 2 });
    prisma.subscriptionPlan.delete.mockResolvedValue({ id: 2 });

    await expect(service.remove(2)).resolves.toEqual({ deleted: true, id: 2 });
  });

  it('rejects assigning a disabled plan to a society', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue({
      id: 1,
      name: 'Acme CHS',
      code: 'ACME',
    });
    prisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: 2,
      name: 'Legacy Plan',
      isEnabled: false,
      price: 999,
      priceYearly: 9990,
    });

    await expect(
      service.assignSubscription({ societyId: 1, planId: 2, durationMonths: 12 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('classifies Enterprise (unlimited maxUnits=null) to Starter (60) as downgrade', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue({
      id: 1,
      name: 'Shanti Laxmi CHS',
      code: 'SL-BOI',
    });
    prisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: 2,
      name: 'Starter Community',
      isEnabled: true,
      maxUnits: 60,
      price: 999,
      priceYearly: 9990,
    });

    const tx = {
      subscription: {
        findFirst: vi.fn().mockResolvedValue({
          id: 10,
          planId: 4,
          endDate: new Date('2027-12-25T00:00:00.000Z'),
          plan: {
            id: 4,
            name: 'Enterprise Township',
            maxUnits: null,
            price: 9999,
          },
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        create: vi.fn().mockResolvedValue({ id: 11 }),
      },
      society: {
        update: vi.fn().mockResolvedValue({ id: 1 }),
      },
      subscriptionHistory: {
        create: vi.fn().mockResolvedValue({ id: 99 }),
      },
    };
    prisma.$transaction.mockImplementation((cb: (client: typeof tx) => unknown) =>
      cb(tx),
    );

    await service.assignSubscription({
      societyId: 1,
      planId: 2,
      durationMonths: 12,
    });

    expect(tx.subscriptionHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          changeType: 'downgrade',
        }),
      }),
    );
  });
});
