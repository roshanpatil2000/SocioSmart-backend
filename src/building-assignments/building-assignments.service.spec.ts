import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { BuildingAssignmentsService } from './building-assignments.service.js';

function createMocks() {
  const prisma = {
    building: { findUnique: vi.fn() },
    wing: { findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
    buildingAssignment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new BuildingAssignmentsService(
    prisma as unknown as PrismaService,
  );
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

describe('BuildingAssignmentsService', () => {
  it('requires societyId for super_admin queries', async () => {
    const { service } = createMocks();

    await expect(service.findAll(superAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('filters findAll by societyId, buildingId, and userId', async () => {
    const { prisma, service } = createMocks();
    prisma.buildingAssignment.findMany.mockResolvedValue([]);

    await service.findAll(societyAdmin, undefined, 2, 7);

    expect(prisma.buildingAssignment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { societyId: 1, buildingId: 2, userId: 7 },
      }),
    );
  });

  it('throws ForbiddenException when assigning in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 2 });
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      societyId: 1,
      status: 'active',
    });

    await expect(
      service.create(societyAdmin, { userId: 3, buildingId: 5 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws BadRequestException when user belongs to a different society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.user.findUnique.mockResolvedValue({
      id: 9,
      societyId: 2,
      status: 'active',
    });

    await expect(
      service.create(societyAdmin, { userId: 9, buildingId: 5 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when wing does not belong to building', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      societyId: 1,
      status: 'active',
    });
    prisma.wing.findUnique.mockResolvedValue({ id: 12, buildingId: 99 });

    await expect(
      service.create(societyAdmin, {
        userId: 3,
        buildingId: 5,
        wingId: 12,
        designation: 'Chairman',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when updating a missing assignment', async () => {
    const { prisma, service } = createMocks();
    prisma.buildingAssignment.findUnique.mockResolvedValue(null);

    await expect(
      service.update(societyAdmin, 999, { status: 'inactive' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an assignment within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.buildingAssignment.findUnique.mockResolvedValue({
      id: 8,
      societyId: 1,
    });
    prisma.buildingAssignment.delete.mockResolvedValue({ id: 8 });

    await expect(service.remove(societyAdmin, 8)).resolves.toEqual({
      deleted: true,
      id: 8,
    });
  });
});
