import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UnitsService } from './units.service.js';

function createMocks() {
  const prisma = {
    building: { findUnique: vi.fn() },
    wing: { findUnique: vi.fn() },
    unit: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new UnitsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

const societyAdmin = {
  sub: 2,
  email: 'admin@society1.example',
  role: 'society_admin',
  societyId: 1,
};

describe('UnitsService', () => {
  it('throws ForbiddenException when building belongs to another society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 2 });

    await expect(service.findAll(societyAdmin, 5)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws BadRequestException when wing does not belong to building', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.wing.findUnique.mockResolvedValue({ id: 9, buildingId: 99 });

    await expect(
      service.create(societyAdmin, {
        buildingId: 5,
        wingId: 9,
        unitNumber: 'A-101',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws ConflictException when unitNumber already exists in society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.unit.findUnique.mockResolvedValue({ id: 100 });

    await expect(
      service.create(societyAdmin, { buildingId: 5, unitNumber: 'a-101' }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when updating a missing unit', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue(null);

    await expect(
      service.update(societyAdmin, 999, { type: '3BHK' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('blocks society_admin from deleting a unit in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue({ id: 12, societyId: 2 });

    await expect(service.remove(societyAdmin, 12)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('deletes a unit within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.unit.findUnique.mockResolvedValue({ id: 12, societyId: 1 });
    prisma.unit.delete.mockResolvedValue({ id: 12 });

    await expect(service.remove(societyAdmin, 12)).resolves.toEqual({
      deleted: true,
      id: 12,
    });
  });
});
