import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { SocietiesService } from './societies.service.js';

function createMocks() {
  const prisma = {
    society: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    subscriptionPlan: {
      findUnique: vi.fn(),
    },
  };
  const service = new SocietiesService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('SocietiesService', () => {
  it('throws NotFoundException when society does not exist', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when society code already exists', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue({ id: 1, code: 'GVH-PUN' });

    await expect(
      service.create({
        name: 'Green Valley',
        code: 'gvh-pun',
        address: '123 Road',
        city: 'Pune',
        state: 'MH',
        pincode: '411045',
        contactNumber: '9000000000',
        email: 'admin@gv.example',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a society with normalized code and email', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue(null);
    prisma.society.create.mockResolvedValue({ id: 1, code: 'GVH-PUN' });

    await service.create({
      name: '  Green Valley  ',
      code: ' gvh-pun ',
      address: ' 123 Road ',
      city: ' Pune ',
      state: ' MH ',
      pincode: '411045',
      contactNumber: '9000000000',
      email: 'Admin@GV.example ',
    });

    expect(prisma.society.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          name: 'Green Valley',
          code: 'GVH-PUN',
          registrationNo: null,
          planId: null,
          tagline: null,
          address: '123 Road',
          city: 'Pune',
          state: 'MH',
          pincode: '411045',
          contactNumber: '9000000000',
          email: 'admin@gv.example',
          currency: 'INR',
          currencySymbol: '₹',
        },
      }),
    );
  });

  it('deletes an existing society', async () => {
    const { prisma, service } = createMocks();
    prisma.society.findUnique.mockResolvedValue({ id: 1 });
    prisma.society.delete.mockResolvedValue({ id: 1 });

    await expect(service.remove(1)).resolves.toEqual({ deleted: true, id: 1 });
  });
});
