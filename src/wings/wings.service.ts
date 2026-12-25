import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateWingDto } from './dto/create-wing.dto.js';
import type { UpdateWingDto } from './dto/update-wing.dto.js';

@Injectable()
export class WingsService {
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
        'You are only allowed to access wings within your assigned society.',
      );
    }

    return building;
  }

  async findAll(user: AuthUserPayload, buildingId: number) {
    await this.verifyBuildingAccess(user, buildingId);

    return this.prisma.wing.findMany({
      where: { buildingId },
      include: {
        _count: {
          select: { units: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(user: AuthUserPayload, dto: CreateWingDto) {
    const building = await this.verifyBuildingAccess(user, dto.buildingId);
    const name = dto.name.trim();

    const existing = await this.prisma.wing.findUnique({
      where: {
        buildingId_name: { buildingId: building.id, name },
      },
    });

    if (existing) {
      throw new ConflictException(
        `A wing named "${name}" already exists in this building.`,
      );
    }

    return this.prisma.wing.create({
      data: {
        societyId: building.societyId,
        buildingId: building.id,
        name,
      },
    });
  }

  async update(user: AuthUserPayload, id: number, dto: UpdateWingDto) {
    const wing = await this.prisma.wing.findUnique({ where: { id } });

    if (!wing) {
      throw new NotFoundException(`Wing #${id} not found.`);
    }

    if (user.role !== 'super_admin' && wing.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify wings within your assigned society.',
      );
    }

    const nextName = dto.name.trim();
    if (nextName !== wing.name) {
      const duplicate = await this.prisma.wing.findUnique({
        where: {
          buildingId_name: {
            buildingId: wing.buildingId,
            name: nextName,
          },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `A wing named "${nextName}" already exists in this building.`,
        );
      }
    }

    return this.prisma.wing.update({
      where: { id },
      data: { name: nextName },
    });
  }

  async remove(user: AuthUserPayload, id: number) {
    const wing = await this.prisma.wing.findUnique({ where: { id } });

    if (!wing) {
      throw new NotFoundException(`Wing #${id} not found.`);
    }

    if (user.role !== 'super_admin' && wing.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete wings within your assigned society.',
      );
    }

    await this.prisma.wing.delete({ where: { id } });

    return { deleted: true, id };
  }
}
