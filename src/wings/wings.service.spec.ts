import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { WingsService } from './wings.service.js';

function createMocks() {
  const prisma = {
    building: {
      findUnique: vi.fn(),
    },
    wing: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new WingsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

const superAdmin = {
  sub: 1,
  email: 'super@example.com',
  role: 'super_admin',
  societyId: null,
};

const societyAdmin = {
  sub: 2,
  email: 'admin@society1.example',
  role: 'society_admin',
  societyId: 1,
};

describe('WingsService', () => {
  it('throws NotFoundException when building does not exist', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue(null);

    await expect(service.findAll(superAdmin, 99)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('blocks society_admin from accessing wings of another society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 2 });

    await expect(service.findAll(societyAdmin, 5)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws ConflictException for duplicate wing name in building', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.wing.findUnique.mockResolvedValue({ id: 10 });

    await expect(
      service.create(societyAdmin, { buildingId: 5, name: 'Wing A1' }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks society_admin from deleting a wing in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.wing.findUnique.mockResolvedValue({ id: 7, societyId: 2 });

    await expect(service.remove(societyAdmin, 7)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('deletes a wing within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.wing.findUnique.mockResolvedValue({ id: 7, societyId: 1 });
    prisma.wing.delete.mockResolvedValue({ id: 7 });

    await expect(service.remove(societyAdmin, 7)).resolves.toEqual({
      deleted: true,
      id: 7,
    });
  });
});
