import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { OccupancyType } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ResidentsService } from './residents.service.js';

function createMocks() {
  const prisma = {
    unit: { findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
    resident: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new ResidentsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

const superAdmin = {
  sub: 1,
  email: 'superadmin@societymanagement.example',
  role: 'super_admin',
  societyId: null,
};

const societyAdmin = {
  sub: 2,
  email: 'admin@society1.example',
  role: 'society_admin',
  societyId: 1,
};

describe('ResidentsService', () => {
  it('throws BadRequestException when super admin omits societyId on findAll', async () => {
    const { service } = createMocks();

    await expect(service.findAll(superAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('filters findAll by societyId, buildingId, and unitId', async () => {
    const { prisma, service } = createMocks();
    prisma.resident.findMany.mockResolvedValue([]);

    await service.findAll(societyAdmin, undefined, 4, 12);

    expect(prisma.resident.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          societyId: 1,
          unitId: 12,
          unit: { buildingId: 4 },
        },
      }),
    );
  });

  it('throws ForbiddenException when linking a unit in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue({ id: 10, societyId: 2 });

    await expect(
      service.create(societyAdmin, { userId: 3, unitId: 10 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws BadRequestException when user belongs to a different society', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue({ id: 10, societyId: 1 });
    prisma.user.findUnique.mockResolvedValue({
      id: 9,
      societyId: 2,
      status: 'active',
    });

    await expect(
      service.create(societyAdmin, { userId: 9, unitId: 10 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws ConflictException when user is already linked to unit', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue({ id: 10, societyId: 1 });
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      societyId: 1,
      status: 'active',
    });
    prisma.resident.findUnique.mockResolvedValue({ id: 50 });

    await expect(
      service.create(societyAdmin, {
        userId: 3,
        unitId: 10,
        occupancyType: OccupancyType.owner,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when updating a missing resident link', async () => {
    const { prisma, service } = createMocks();
    prisma.resident.findUnique.mockResolvedValue(null);

    await expect(
      service.update(societyAdmin, 999, { status: 'inactive' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when deleting a resident link in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.resident.findUnique.mockResolvedValue({ id: 5, societyId: 2 });

    await expect(service.remove(societyAdmin, 5)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('deletes a resident link within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.resident.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.resident.delete.mockResolvedValue({ id: 5 });

    await expect(service.remove(societyAdmin, 5)).resolves.toEqual({
      deleted: true,
      id: 5,
    });
  });
});
