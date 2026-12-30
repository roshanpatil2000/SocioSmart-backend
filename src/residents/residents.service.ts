import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OccupancyType } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateResidentDto } from './dto/create-resident.dto.js';
import type { UpdateResidentDto } from './dto/update-resident.dto.js';

const RESIDENT_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      role: {
        select: {
          name: true,
          displayName: true,
        },
      },
    },
  },
  unit: {
    select: {
      id: true,
      unitNumber: true,
      floor: true,
      type: true,
      status: true,
      building: { select: { id: true, name: true } },
      wing: { select: { id: true, name: true } },
    },
  },
} as const;

@Injectable()
export class ResidentsService {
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
        'You are only allowed to access residents within your assigned society.',
      );
    }

    return user.societyId;
  }

  async findAll(
    user: AuthUserPayload,
    requestedSocietyId?: number,
    buildingId?: number,
    unitId?: number,
  ) {
    const societyId = this.resolveSocietyId(user, requestedSocietyId);

    return this.prisma.resident.findMany({
      where: {
        societyId,
        ...(unitId !== undefined && { unitId }),
        ...(buildingId !== undefined && { unit: { buildingId } }),
      },
      include: RESIDENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(user: AuthUserPayload, dto: CreateResidentDto) {
    const unit = await this.prisma.unit.findUnique({
      where: { id: dto.unitId },
    });

    if (!unit) {
      throw new NotFoundException(`Unit #${dto.unitId} not found.`);
    }

    if (user.role !== 'super_admin' && unit.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to link residents within your assigned society.',
      );
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, societyId: true, status: true },
    });

    if (!targetUser) {
      throw new NotFoundException(`User #${dto.userId} not found.`);
    }

    if (targetUser.societyId !== unit.societyId) {
      throw new BadRequestException(
        `User #${dto.userId} does not belong to society #${unit.societyId}.`,
      );
    }

    const existing = await this.prisma.resident.findUnique({
      where: {
        userId_unitId: {
          userId: dto.userId,
          unitId: dto.unitId,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `User #${dto.userId} is already linked to unit #${dto.unitId}.`,
      );
    }

    return this.prisma.resident.create({
      data: {
        societyId: unit.societyId,
        userId: dto.userId,
        unitId: dto.unitId,
        occupancyType: dto.occupancyType ?? OccupancyType.owner,
        isPrimary: dto.isPrimary ?? true,
        status: 'active',
      },
      include: RESIDENT_INCLUDE,
    });
  }

  async update(user: AuthUserPayload, id: number, dto: UpdateResidentDto) {
    const resident = await this.prisma.resident.findUnique({
      where: { id },
    });

    if (!resident) {
      throw new NotFoundException(`Resident link #${id} not found.`);
    }

    if (user.role !== 'super_admin' && resident.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify residents within your assigned society.',
      );
    }

    const updated = await this.prisma.resident.update({
      where: { id },
      data: {
        ...(dto.occupancyType !== undefined && {
          occupancyType: dto.occupancyType,
        }),
        ...(dto.isPrimary !== undefined && { isPrimary: dto.isPrimary }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.emergencyContactName !== undefined && {
          emergencyContactName: dto.emergencyContactName?.trim() || null,
        }),
        ...(dto.emergencyContactPhone !== undefined && {
          emergencyContactPhone: dto.emergencyContactPhone?.trim() || null,
        }),
        ...(dto.familyCount !== undefined && { familyCount: dto.familyCount }),
        ...(dto.vehicleCount !== undefined && { vehicleCount: dto.vehicleCount }),
        ...(dto.ownerName !== undefined && {
          ownerName: dto.ownerName?.trim() || null,
        }),
        ...(dto.ownerPhone !== undefined && {
          ownerPhone: dto.ownerPhone?.trim() || null,
        }),
        ...(dto.tenantName !== undefined && {
          tenantName: dto.tenantName?.trim() || null,
        }),
        ...(dto.tenantPhone !== undefined && {
          tenantPhone: dto.tenantPhone?.trim() || null,
        }),
        ...(dto.tenantEmail !== undefined && {
          tenantEmail: dto.tenantEmail?.trim() || null,
        }),
        ...(dto.moveInDate !== undefined && {
          moveInDate: dto.moveInDate ? new Date(dto.moveInDate) : null,
        }),
      },
      include: RESIDENT_INCLUDE,
    });

    if (
      dto.occupancyType &&
      (updated.status === 'active' || dto.status === 'active')
    ) {
      await this.prisma.unit.update({
        where: { id: updated.unitId },
        data: {
          status: 'occupied',
          occupancyStatus:
            dto.occupancyType === 'tenant'
              ? 'tenant_occupied'
              : 'owner_occupied',
        },
      });
    }

    return updated;
  }

  async remove(user: AuthUserPayload, id: number) {
    const resident = await this.prisma.resident.findUnique({
      where: { id },
    });

    if (!resident) {
      throw new NotFoundException(`Resident link #${id} not found.`);
    }

    if (user.role !== 'super_admin' && resident.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete residents within your assigned society.',
      );
    }

    await this.prisma.resident.delete({ where: { id } });

    return { deleted: true, id };
  }
}
