import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ComplaintPriority, ComplaintStatus } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateComplaintDto } from './dto/create-complaint.dto.js';
import type { UpdateComplaintDto } from './dto/update-complaint.dto.js';

const COMPLAINT_INCLUDE = {
  unit: {
    select: {
      id: true,
      unitNumber: true,
      building: { select: { id: true, name: true } },
    },
  },
  reporter: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  assignee: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

@Injectable()
export class ComplaintsService {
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
        'You are only allowed to access complaints within your assigned society.',
      );
    }

    return user.societyId;
  }

  async findAll(
    user: AuthUserPayload,
    requestedSocietyId?: number,
    status?: ComplaintStatus,
    priority?: ComplaintPriority,
  ) {
    const societyId = this.resolveSocietyId(user, requestedSocietyId);

    return this.prisma.complaint.findMany({
      where: {
        societyId,
        ...(user.role === 'resident' && { reportedBy: user.sub }),
        ...(status !== undefined && { status }),
        ...(priority !== undefined && { priority }),
      },
      include: COMPLAINT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(user: AuthUserPayload, dto: CreateComplaintDto) {
    const societyId = this.resolveSocietyId(user, dto.societyId);

    if (dto.unitId !== undefined && dto.unitId !== null) {
      const unit = await this.prisma.unit.findUnique({
        where: { id: dto.unitId },
        select: { id: true, societyId: true },
      });
      if (!unit || unit.societyId !== societyId) {
        throw new BadRequestException(
          `Unit #${dto.unitId} does not belong to society #${societyId}.`,
        );
      }
    }

    return this.prisma.complaint.create({
      data: {
        societyId,
        unitId: dto.unitId ?? null,
        reportedBy: user.sub,
        title: dto.title.trim(),
        description: dto.description.trim(),
        category: dto.category?.trim() || 'general',
        priority: dto.priority ?? ComplaintPriority.normal,
        status: ComplaintStatus.open,
      },
      include: COMPLAINT_INCLUDE,
    });
  }

  async update(
    user: AuthUserPayload,
    id: number,
    dto: UpdateComplaintDto,
  ) {
    const complaint = await this.prisma.complaint.findUnique({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException(`Complaint #${id} not found.`);
    }

    if (user.role !== 'super_admin' && complaint.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify complaints within your assigned society.',
      );
    }

    if (dto.assignedTo !== undefined && dto.assignedTo !== null) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assignedTo },
        select: { id: true, societyId: true },
      });
      if (!assignee || assignee.societyId !== complaint.societyId) {
        throw new BadRequestException(
          `User #${dto.assignedTo} does not belong to society #${complaint.societyId}.`,
        );
      }
    }

    let resolvedAtUpdate: { resolvedAt: Date | null } | undefined;
    if (dto.status !== undefined) {
      if (
        dto.status === ComplaintStatus.resolved ||
        dto.status === ComplaintStatus.closed
      ) {
        resolvedAtUpdate = { resolvedAt: complaint.resolvedAt ?? new Date() };
      } else {
        resolvedAtUpdate = { resolvedAt: null };
      }
    }

    return this.prisma.complaint.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.assignedTo !== undefined && { assignedTo: dto.assignedTo }),
        ...(dto.resolution !== undefined && {
          resolution: dto.resolution?.trim() || null,
        }),
        ...resolvedAtUpdate,
      },
      include: COMPLAINT_INCLUDE,
    });
  }

  async remove(user: AuthUserPayload, id: number) {
    const complaint = await this.prisma.complaint.findUnique({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException(`Complaint #${id} not found.`);
    }

    if (user.role !== 'super_admin' && complaint.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete complaints within your assigned society.',
      );
    }

    await this.prisma.complaint.delete({ where: { id } });

    return { deleted: true, id };
  }
}
