import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UnitStatus } from '@prisma/client';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUnitDto } from './dto/create-unit.dto.js';
import type { UpdateUnitDto } from './dto/update-unit.dto.js';

@Injectable()
export class UnitsService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyBuildingAccess(
    user: AuthUserPayload,
    buildingId: number,
  ) {
    const building = await this.prisma.building.findUnique({
      where: { id: buildingId },
    });

    if (!building) {
      throw new NotFoundException(`Building #${buildingId} not found.`);
    }

    if (user.role !== 'super_admin' && building.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to access units within your assigned society.',
      );
    }

    return building;
  }

  async findAll(user: AuthUserPayload, buildingId: number, wingId?: number) {
    await this.verifyBuildingAccess(user, buildingId);

    return this.prisma.unit.findMany({
      where: {
        buildingId,
        ...(wingId !== undefined && { wingId }),
      },
      include: {
        building: { select: { id: true, name: true } },
        wing: { select: { id: true, name: true } },
      },
      orderBy: [{ floor: 'asc' }, { unitNumber: 'asc' }],
    });
  }

  async create(user: AuthUserPayload, dto: CreateUnitDto) {
    const building = await this.verifyBuildingAccess(user, dto.buildingId);

    if (dto.wingId !== undefined) {
      const wing = await this.prisma.wing.findUnique({
        where: { id: dto.wingId },
      });
      if (!wing || wing.buildingId !== building.id) {
        throw new BadRequestException(
          `Wing #${dto.wingId} does not belong to building #${building.id}.`,
        );
      }
    }

    const unitNumber = dto.unitNumber.trim().toUpperCase();
    const existing = await this.prisma.unit.findUnique({
      where: {
        societyId_unitNumber: {
          societyId: building.societyId,
          unitNumber,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `Unit "${unitNumber}" already exists in this society.`,
      );
    }

    return this.prisma.unit.create({
      data: {
        societyId: building.societyId,
        buildingId: building.id,
        wingId: dto.wingId ?? null,
        unitNumber,
        floor: dto.floor ?? 1,
        type: dto.type?.trim() || '2BHK',
        squareFeet: dto.squareFeet ?? null,
        monthlyMaintenance: dto.monthlyMaintenance ?? 0,
        status: dto.status ?? UnitStatus.vacant,
      },
    });
  }

  async update(user: AuthUserPayload, id: number, dto: UpdateUnitDto) {
    const unit = await this.prisma.unit.findUnique({ where: { id } });

    if (!unit) {
      throw new NotFoundException(`Unit #${id} not found.`);
    }

    if (user.role !== 'super_admin' && unit.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify units within your assigned society.',
      );
    }

    const nextUnitNumber = dto.unitNumber?.trim().toUpperCase();
    if (nextUnitNumber && nextUnitNumber !== unit.unitNumber) {
      const duplicate = await this.prisma.unit.findUnique({
        where: {
          societyId_unitNumber: {
            societyId: unit.societyId,
            unitNumber: nextUnitNumber,
          },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `Unit "${nextUnitNumber}" already exists in this society.`,
        );
      }
    }

    const updated = await this.prisma.unit.update({
      where: { id },
      data: {
        ...(nextUnitNumber !== undefined && { unitNumber: nextUnitNumber }),
        ...(dto.floor !== undefined && { floor: dto.floor }),
        ...(dto.type !== undefined && { type: dto.type.trim() }),
        ...(dto.squareFeet !== undefined && { squareFeet: dto.squareFeet }),
        ...(dto.monthlyMaintenance !== undefined && {
          monthlyMaintenance: dto.monthlyMaintenance,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.occupancyStatus !== undefined && {
          occupancyStatus: dto.occupancyStatus,
        }),
      },
    });

    if (
      dto.occupancyStatus === 'owner_occupied' ||
      dto.occupancyStatus === 'tenant_occupied'
    ) {
      await this.prisma.resident.updateMany({
        where: { unitId: id, status: 'active' },
        data: {
          occupancyType:
            dto.occupancyStatus === 'tenant_occupied' ? 'tenant' : 'owner',
        },
      });
    }

    return updated;
  }

  async remove(user: AuthUserPayload, id: number) {
    const unit = await this.prisma.unit.findUnique({ where: { id } });

    if (!unit) {
      throw new NotFoundException(`Unit #${id} not found.`);
    }

    if (user.role !== 'super_admin' && unit.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete units within your assigned society.',
      );
    }

    await this.prisma.unit.delete({ where: { id } });

    return { deleted: true, id };
  }
}
