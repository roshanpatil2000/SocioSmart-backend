import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ComplaintStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ComplaintsService } from './complaints.service.js';

function createMocks() {
  const prisma = {
    unit: { findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
    complaint: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new ComplaintsService(prisma as unknown as PrismaService);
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

const resident = {
  sub: 5,
  email: 'resident@society1.example',
  role: 'resident',
  societyId: 1,
};

describe('ComplaintsService', () => {
  it('requires societyId for super_admin queries', async () => {
    const { service } = createMocks();

    await expect(service.findAll(superAdmin)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('scopes findAll to reportedBy when user is a resident', async () => {
    const { prisma, service } = createMocks();
    prisma.complaint.findMany.mockResolvedValue([]);

    await service.findAll(resident);

    expect(prisma.complaint.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { societyId: 1, reportedBy: 5 },
      }),
    );
  });

  it('throws ForbiddenException when updating a complaint in another society', async () => {
    const { prisma, service } = createMocks();
    prisma.complaint.findUnique.mockResolvedValue({ id: 9, societyId: 2 });

    await expect(
      service.update(societyAdmin, 9, { status: ComplaintStatus.in_progress }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when updating a missing complaint', async () => {
    const { prisma, service } = createMocks();
    prisma.complaint.findUnique.mockResolvedValue(null);

    await expect(
      service.update(societyAdmin, 999, { status: ComplaintStatus.resolved }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes a complaint within the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.complaint.findUnique.mockResolvedValue({ id: 10, societyId: 1 });
    prisma.complaint.delete.mockResolvedValue({ id: 10 });

    await expect(service.remove(societyAdmin, 10)).resolves.toEqual({
      deleted: true,
      id: 10,
    });
  });
});
