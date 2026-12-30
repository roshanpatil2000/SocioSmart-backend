import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NoticePriority } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateNoticeDto } from './dto/create-notice.dto.js';
import type { UpdateNoticeDto } from './dto/update-notice.dto.js';

const NOTICE_INCLUDE = {
  building: { select: { id: true, name: true } },
  author: {
    select: {
      id: true,
      name: true,
      role: { select: { displayName: true } },
    },
  },
} as const;

@Injectable()
export class NoticesService {
  constructor(private readonly prisma: PrismaService) {}

  private resolveSocietyId(
    user: AuthUserPayload,
    requestedSocietyId?: number,
  ): number {
    if (user.role === 'super_admin') {
      if (!requestedSocietyId) {
        throw new BadRequestException(
          'societyId is required for Super Admin requests.',
        );
      }
      return requestedSocietyId;
    }

    if (!user.societyId) {
      throw new ForbiddenException('No society is assigned to this account.');
    }

    if (requestedSocietyId && requestedSocietyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to access notices within your assigned society.',
      );
    }

    return user.societyId;
  }

  private async validateBuildingInSociety(
    buildingId: number,
    societyId: number,
  ) {
    const building = await this.prisma.building.findUnique({
      where: { id: buildingId },
      select: { id: true, societyId: true },
    });
    if (!building || building.societyId !== societyId) {
      throw new BadRequestException(
        `Building #${buildingId} does not belong to society #${societyId}.`,
      );
    }
  }

  async findAll(
    user: AuthUserPayload,
    requestedSocietyId?: number,
    buildingId?: number,
    priority?: NoticePriority,
  ) {
    const societyId = this.resolveSocietyId(user, requestedSocietyId);

    return this.prisma.notice.findMany({
      where: {
        societyId,
        ...(buildingId !== undefined && { buildingId }),
        ...(priority !== undefined && { priority }),
      },
      include: NOTICE_INCLUDE,
      orderBy: [{ publishedAt: 'desc' }],
    });
  }

  async create(user: AuthUserPayload, dto: CreateNoticeDto) {
    const societyId = this.resolveSocietyId(user, dto.societyId);

    if (dto.buildingId !== undefined && dto.buildingId !== null) {
      await this.validateBuildingInSociety(dto.buildingId, societyId);
    }

    return this.prisma.notice.create({
      data: {
        societyId,
        buildingId: dto.buildingId ?? null,
        authorId: user.sub,
        title: dto.title.trim(),
        content: dto.content.trim(),
        priority: dto.priority ?? NoticePriority.normal,
        category: dto.category?.trim() || 'General',
        publishStatus: dto.publishStatus ?? 'published',
        attachmentUrl: dto.attachmentUrl ?? null,
        attachmentName: dto.attachmentName?.trim() || null,
      },
      include: NOTICE_INCLUDE,
    });
  }

  async update(user: AuthUserPayload, id: number, dto: UpdateNoticeDto) {
    const notice = await this.prisma.notice.findUnique({ where: { id } });

    if (!notice) {
      throw new NotFoundException(`Notice #${id} not found.`);
    }

    if (user.role !== 'super_admin' && notice.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify notices within your assigned society.',
      );
    }

    if (dto.buildingId !== undefined && dto.buildingId !== null) {
      await this.validateBuildingInSociety(dto.buildingId, notice.societyId);
    }

    return this.prisma.notice.update({
      where: { id },
      data: {
        ...(dto.buildingId !== undefined && { buildingId: dto.buildingId }),
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.content !== undefined && { content: dto.content.trim() }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.category !== undefined && {
          category: dto.category?.trim() || 'General',
        }),
        ...(dto.publishStatus !== undefined && {
          publishStatus: dto.publishStatus,
        }),
        ...(dto.attachmentUrl !== undefined && {
          attachmentUrl: dto.attachmentUrl || null,
        }),
        ...(dto.attachmentName !== undefined && {
          attachmentName: dto.attachmentName?.trim() || null,
        }),
      },
      include: NOTICE_INCLUDE,
    });
  }

  async remove(user: AuthUserPayload, id: number) {
    const notice = await this.prisma.notice.findUnique({ where: { id } });

    if (!notice) {
      throw new NotFoundException(`Notice #${id} not found.`);
    }

    if (user.role !== 'super_admin' && notice.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete notices within your assigned society.',
      );
    }

    await this.prisma.notice.delete({ where: { id } });

    return { deleted: true, id };
  }
}
