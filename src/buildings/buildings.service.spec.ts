import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { BuildingsService } from './buildings.service.js';

function createMocks() {
  const prisma = {
    building: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new BuildingsService(prisma as unknown as PrismaService);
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

describe('BuildingsService', () => {
  it('requires societyId for super_admin queries', async () => {
    const { service } = createMocks();
    await expect(service.findAll(superAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks society_admin from accessing another society', async () => {
    const { service } = createMocks();
    await expect(service.findAll(societyAdmin, 2)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws ConflictException for duplicate building name in society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 10 });

    await expect(
      service.create(societyAdmin, { name: 'Tower A', totalFloors: 10 }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when updating a missing building', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue(null);

    await expect(
      service.update(superAdmin, 999, { name: 'Tower X' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('blocks society_admin from deleting a building in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 2 });

    await expect(service.remove(societyAdmin, 5)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('deletes a building within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 1 });
    prisma.building.delete.mockResolvedValue({ id: 5 });

    await expect(service.remove(societyAdmin, 5)).resolves.toEqual({
      deleted: true,
      id: 5,
    });
  });
});
