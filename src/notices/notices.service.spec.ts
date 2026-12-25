import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { NoticePriority } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { NoticesService } from './notices.service.js';

function createMocks() {
  const prisma = {
    building: { findUnique: vi.fn() },
    notice: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new NoticesService(prisma as unknown as PrismaService);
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

describe('NoticesService', () => {
  it('requires societyId for super_admin queries', async () => {
    const { service } = createMocks();

    await expect(service.findAll(superAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks society_admin from querying notices in another society', async () => {
    const { service } = createMocks();

    await expect(service.findAll(societyAdmin, 2)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws BadRequestException when building belongs to another society', async () => {
    const { prisma, service } = createMocks();
    prisma.building.findUnique.mockResolvedValue({ id: 5, societyId: 2 });

    await expect(
      service.create(societyAdmin, {
        buildingId: 5,
        title: 'Notice',
        content: 'Body',
        priority: NoticePriority.high,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when updating a missing notice', async () => {
    const { prisma, service } = createMocks();
    prisma.notice.findUnique.mockResolvedValue(null);

    await expect(
      service.update(societyAdmin, 999, { isPinned: true }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes a notice within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.notice.findUnique.mockResolvedValue({ id: 10, societyId: 1 });
    prisma.notice.delete.mockResolvedValue({ id: 10 });

    await expect(service.remove(societyAdmin, 10)).resolves.toEqual({
      deleted: true,
      id: 10,
    });
  });
});
