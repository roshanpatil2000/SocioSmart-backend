import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

function createMocks() {
  const prisma = {
    role: { findMany: vi.fn(), findUnique: vi.fn() },
    society: { findUnique: vi.fn() },
    user: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new UsersService(prisma as unknown as PrismaService);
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

describe('UsersService', () => {
  it('blocks society_admin from querying users in another society', async () => {
    const { service } = createMocks();

    await expect(service.findAll(societyAdmin, 2)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks society_admin from creating a super_admin user', async () => {
    const { service } = createMocks();

    await expect(
      service.create(societyAdmin, {
        name: 'Bad Actor',
        email: 'bad@example.com',
        password: 'password123',
        roleName: 'super_admin',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('requires societyId when super_admin creates a non-super_admin user', async () => {
    const { prisma, service } = createMocks();
    prisma.role.findUnique.mockResolvedValue({ id: 5, name: 'resident' });

    await expect(
      service.create(superAdmin, {
        name: 'Resident One',
        email: 'res1@example.com',
        password: 'password123',
        roleName: 'resident',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws ConflictException when email already exists in society', async () => {
    const { prisma, service } = createMocks();
    prisma.role.findUnique.mockResolvedValue({ id: 5, name: 'resident' });
    prisma.society.findUnique.mockResolvedValue({ id: 1 });
    prisma.user.findFirst.mockResolvedValue({ id: 99 });

    await expect(
      service.create(societyAdmin, {
        name: 'Duplicate',
        email: 'dup@example.com',
        password: 'password123',
        roleName: 'resident',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws BadRequestException when trying to delete own account', async () => {
    const { service } = createMocks();

    await expect(service.remove(societyAdmin, 2)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when deleting a missing user', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.remove(superAdmin, 999)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('deletes a user in the same society', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findUnique.mockResolvedValue({ id: 10, societyId: 1 });
    prisma.user.delete.mockResolvedValue({ id: 10 });

    await expect(service.remove(societyAdmin, 10)).resolves.toEqual({
      deleted: true,
      id: 10,
    });
  });
});
