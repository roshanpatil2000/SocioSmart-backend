import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

function createMocks() {
  const prisma = {
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    activityLog: {
      create: vi.fn(),
    },
  };
  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
  };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    jwtService as unknown as JwtService,
  );
  return { prisma, jwtService, service };
}

describe('AuthService', () => {
  it('returns access token and user info for valid email login', async () => {
    const { prisma, jwtService, service } = createMocks();
    const passwordHash = await bcrypt.hash('secret123', 4);

    prisma.user.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Demo Super Admin',
        email: 'superadmin@societymanagement.example',
        phone: '9000000009',
        password: passwordHash,
        status: 'active',
        societyId: null,
        society: null,
        role: { name: 'super_admin', displayName: 'Super Admin' },
      },
    ]);

    const result = await service.login(
      { identifier: 'SuperAdmin@SocietyManagement.example', password: 'secret123' },
      '127.0.0.1',
    );

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.role).toBe('super_admin');
    expect(result.user.availablePortals).toEqual(['admin', 'society']);
    expect(result.user.hasResidentUnits).toBe(false);
    expect(result.user.hasBuildingAssignments).toBe(false);
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { email: 'superadmin@societymanagement.example' },
      include: expect.objectContaining({
        role: true,
        society: true,
        residentUnits: expect.objectContaining({
          where: { status: 'active' },
          take: 1,
        }),
        buildingAssignments: expect.objectContaining({
          where: { status: 'active' },
          take: 1,
        }),
      }),
    });
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorEmail: 'superadmin@societymanagement.example',
        actorName: 'Demo Super Admin',
        action: 'User Login',
      }),
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: 'superadmin@societymanagement.example',
      role: 'super_admin',
      societyId: null,
    });
  });

  it('throws UnauthorizedException for invalid password', async () => {
    const { prisma, service } = createMocks();
    const passwordHash = await bcrypt.hash('secret123', 4);

    prisma.user.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Demo Super Admin',
        email: 'superadmin@societymanagement.example',
        phone: '9000000009',
        password: passwordHash,
        status: 'active',
        societyId: null,
        society: null,
        role: { name: 'super_admin', displayName: 'Super Admin' },
      },
    ]);

    await expect(
      service.login({
        identifier: 'superadmin@societymanagement.example',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws ConflictException when multiple accounts match', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    await expect(
      service.login({
        identifier: '9000000009',
        password: 'secret123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs an audit entry on logout and returns success', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      name: 'Demo Super Admin',
      email: 'superadmin@societymanagement.example',
      societyId: null,
      society: null,
    });

    const result = await service.logout(1, '127.0.0.1');

    expect(result).toEqual({
      success: true,
      message: 'Logged out successfully.',
    });
    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorEmail: 'superadmin@societymanagement.example',
        actorName: 'Demo Super Admin',
        action: 'User Logout',
        ipAddress: '127.0.0.1',
      }),
    });
  });

  it('returns dual portals for a committee member who is also a resident and wing manager', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      name: 'Roshan',
      email: 'roshan@societymanagement.example',
      phone: '9000000005',
      status: 'active',
      societyId: 1,
      society: { name: 'Shanti Laxmi CHS' },
      role: { name: 'committee_member', displayName: 'Committee Member' },
      residentUnits: [{ id: 101 }],
      buildingAssignments: [{ id: 201 }],
    });

    const profile = await service.getProfile(5);

    expect(profile.hasResidentUnits).toBe(true);
    expect(profile.hasBuildingAssignments).toBe(true);
    expect(profile.availablePortals).toEqual([
      'society',
      'chairman',
      'resident',
    ]);
  });
});
