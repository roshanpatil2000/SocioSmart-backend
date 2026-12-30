import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateBuildingAssignmentDto } from './dto/create-building-assignment.dto.js';
import type { UpdateBuildingAssignmentDto } from './dto/update-building-assignment.dto.js';

const ASSIGNMENT_INCLUDE = {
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
  building: {
    select: {
      id: true,
      name: true,
    },
  },
  wing: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

@Injectable()
export class BuildingAssignmentsService {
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
        'You are only allowed to access building assignments within your assigned society.',
      );
    }

    return user.societyId;
  }

  private async validateWingInBuilding(wingId: number, buildingId: number) {
    const wing = await this.prisma.wing.findUnique({ where: { id: wingId } });
    if (!wing || wing.buildingId !== buildingId) {
      throw new BadRequestException(
        `Wing #${wingId} does not belong to building #${buildingId}.`,
      );
    }
  }

  async findAll(
    user: AuthUserPayload,
    requestedSocietyId?: number,
    buildingId?: number,
    userId?: number,
  ) {
    const societyId = this.resolveSocietyId(user, requestedSocietyId);

    return this.prisma.buildingAssignment.findMany({
      where: {
        societyId,
        ...(buildingId !== undefined && { buildingId }),
        ...(userId !== undefined && { userId }),
      },
      include: ASSIGNMENT_INCLUDE,
      orderBy: [{ building: { name: 'asc' } }, { createdAt: 'desc' }],
    });
  }

  async create(user: AuthUserPayload, dto: CreateBuildingAssignmentDto) {
    const targetUser = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, societyId: true, status: true },
    });

    if (!targetUser) {
      throw new NotFoundException(`User #${dto.userId} not found.`);
    }

    let societyId: number;
    let buildingId: number | null = null;

    if (dto.buildingId !== undefined && dto.buildingId !== null) {
      const building = await this.prisma.building.findUnique({
        where: { id: dto.buildingId },
      });

      if (!building) {
        throw new NotFoundException(`Building #${dto.buildingId} not found.`);
      }

      if (user.role !== 'super_admin' && building.societyId !== user.societyId) {
        throw new ForbiddenException(
          'You are only allowed to assign managers within your assigned society.',
        );
      }

      if (targetUser.societyId !== building.societyId) {
        throw new BadRequestException(
          `User #${dto.userId} does not belong to society #${building.societyId}.`,
        );
      }

      societyId = building.societyId;
      buildingId = building.id;
    } else {
      if (!targetUser.societyId) {
        throw new BadRequestException(
          `User #${dto.userId} is not assigned to a society.`,
        );
      }
      if (user.role !== 'super_admin' && targetUser.societyId !== user.societyId) {
        throw new ForbiddenException(
          'You are only allowed to assign managers within your assigned society.',
        );
      }
      if (dto.wingId !== undefined && dto.wingId !== null) {
        throw new BadRequestException(
          'Cannot assign a wing without selecting a building.',
        );
      }
      societyId = targetUser.societyId;
    }

    if (dto.wingId !== undefined && dto.wingId !== null && buildingId !== null) {
      await this.validateWingInBuilding(dto.wingId, buildingId);
    }

    return this.prisma.buildingAssignment.create({
      data: {
        societyId,
        userId: dto.userId,
        buildingId,
        wingId: buildingId !== null ? (dto.wingId ?? null) : null,
        designation: dto.designation?.trim() || null,
        status: 'active',
      },
      include: ASSIGNMENT_INCLUDE,
    });
  }

  async update(
    user: AuthUserPayload,
    id: number,
    dto: UpdateBuildingAssignmentDto,
  ) {
    const assignment = await this.prisma.buildingAssignment.findUnique({
      where: { id },
    });

    if (!assignment) {
      throw new NotFoundException(`Building assignment #${id} not found.`);
    }

    if (
      user.role !== 'super_admin' &&
      assignment.societyId !== user.societyId
    ) {
      throw new ForbiddenException(
        'You are only allowed to modify building assignments within your assigned society.',
      );
    }

    const nextBuildingId =
      dto.buildingId !== undefined ? dto.buildingId : assignment.buildingId;

    if (dto.buildingId !== undefined && dto.buildingId !== null) {
      const building = await this.prisma.building.findUnique({
        where: { id: dto.buildingId },
      });
      if (!building || building.societyId !== assignment.societyId) {
        throw new BadRequestException(
          `Building #${dto.buildingId} does not belong to society #${assignment.societyId}.`,
        );
      }
    }

    const nextWingId =
      nextBuildingId === null
        ? null
        : dto.wingId !== undefined
          ? dto.wingId
          : dto.buildingId !== undefined && dto.buildingId !== assignment.buildingId
            ? null
            : assignment.wingId;

    if (nextWingId !== null) {
      if (nextBuildingId === null) {
        throw new BadRequestException(
          'Cannot assign a wing without selecting a building.',
        );
      }
      await this.validateWingInBuilding(nextWingId, nextBuildingId);
    }

    return this.prisma.buildingAssignment.update({
      where: { id },
      data: {
        ...(dto.buildingId !== undefined && { buildingId: dto.buildingId }),
        ...(nextWingId !== assignment.wingId || dto.wingId !== undefined
          ? { wingId: nextWingId }
          : {}),
        ...(dto.designation !== undefined && {
          designation: dto.designation.trim() || null,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
      include: ASSIGNMENT_INCLUDE,
    });
  }

  async remove(user: AuthUserPayload, id: number) {
    const assignment = await this.prisma.buildingAssignment.findUnique({
      where: { id },
    });

    if (!assignment) {
      throw new NotFoundException(`Building assignment #${id} not found.`);
    }

    if (
      user.role !== 'super_admin' &&
      assignment.societyId !== user.societyId
    ) {
      throw new ForbiddenException(
        'You are only allowed to delete building assignments within your assigned society.',
      );
    }

    await this.prisma.buildingAssignment.delete({ where: { id } });

    return { deleted: true, id };
  }
}
