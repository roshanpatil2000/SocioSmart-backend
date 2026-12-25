import { ConflictException, NotFoundException } from '@nestjs/common';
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
});
