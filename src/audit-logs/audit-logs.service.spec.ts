import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuditLogsService } from './audit-logs.service.js';

describe('AuditLogsService', () => {
  it('returns latest 50 logs by default when no filters are supplied', async () => {
    const prisma = {
      activityLog: {
        findMany: vi.fn().mockResolvedValue([{ id: 1 }]),
      },
    };
    const service = new AuditLogsService(prisma as unknown as PrismaService);

    const rows = await service.findAll({});
    expect(rows).toHaveLength(1);
    expect(prisma.activityLog.findMany).toHaveBeenCalledWith({
      where: undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });

  it('filters by societyId and custom limit when supplied', async () => {
    const prisma = {
      activityLog: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };
    const service = new AuditLogsService(prisma as unknown as PrismaService);

    await service.findAll({ societyId: 2, limit: 20 });
    expect(prisma.activityLog.findMany).toHaveBeenCalledWith({
      where: { societyId: 2 },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  });
});
