import { DemoRequestStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DemoRequestsService } from './demo-requests.service.js';

describe('DemoRequestsService', () => {
  it('creates a demo request with pending status and normalized fields', async () => {
    const prisma = {
      demoRequest: {
        create: vi.fn().mockResolvedValue({
          id: 42,
          status: DemoRequestStatus.pending,
        }),
        findMany: vi.fn(),
      },
    };
    const service = new DemoRequestsService(prisma as unknown as PrismaService);

    const result = await service.create({
      contactPerson: '  Ramesh Sharma  ',
      societyName: ' Royal Palms CHS ',
      phone: ' +91 98000 00000 ',
      email: 'Admin@Society.com ',
      unitsCount: 120,
      city: ' Mumbai ',
    });

    expect(result.leadId).toBe(42);
    expect(result.status).toBe('pending');
    expect(prisma.demoRequest.create).toHaveBeenCalledWith({
      data: {
        contactPerson: 'Ramesh Sharma',
        societyName: 'Royal Palms CHS',
        phone: '+91 98000 00000',
        email: 'admin@society.com',
        unitsCount: 120,
        city: 'Mumbai',
        message: null,
        status: DemoRequestStatus.pending,
      },
    });
  });

  it('returns demo requests ordered newest first', async () => {
    const prisma = {
      demoRequest: {
        create: vi.fn(),
        findMany: vi.fn().mockResolvedValue([{ id: 2 }, { id: 1 }]),
      },
    };
    const service = new DemoRequestsService(prisma as unknown as PrismaService);

    const rows = await service.findAll();
    expect(rows).toHaveLength(2);
    expect(prisma.demoRequest.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
    });
  });
});
