import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto.js';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListAuditLogsQueryDto) {
    const take = query.limit ?? 50;

    return this.prisma.activityLog.findMany({
      where: query.societyId ? { societyId: query.societyId } : undefined,
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
