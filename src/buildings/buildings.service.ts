import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateBuildingDto } from './dto/create-building.dto.js';
import type { UpdateBuildingDto } from './dto/update-building.dto.js';

@Injectable()
export class BuildingsService {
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
        'You are only allowed to access buildings within your assigned society.',
      );
    }

    return user.societyId;
  }

  async findAll(user: AuthUserPayload, requestedSocietyId?: number) {
    const societyId = this.resolveSocietyId(user, requestedSocietyId);

    return this.prisma.building.findMany({
      where: { societyId },
      include: {
        _count: {
          select: { wings: true, units: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: AuthUserPayload, id: number) {
    const building = await this.prisma.building.findUnique({
      where: { id },
      include: {
        society: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { wings: true, units: true },
        },
      },
    });

    if (!building) {
      throw new NotFoundException(`Building #${id} not found.`);
    }

    if (user.role !== 'super_admin' && building.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to access buildings within your assigned society.',
      );
    }

    return building;
  }

  async create(user: AuthUserPayload, dto: CreateBuildingDto) {
    const societyId = this.resolveSocietyId(user, dto.societyId);
    const name = dto.name.trim();

    const existing = await this.prisma.building.findUnique({
      where: {
        societyId_name: { societyId, name },
      },
    });

    if (existing) {
      throw new ConflictException(
        `A building named "${name}" already exists in this society.`,
      );
    }

    return this.prisma.building.create({
      data: {
        societyId,
        name,
        totalFloors: dto.totalFloors ?? 1,
        description: dto.description?.trim() || null,
      },
    });
  }

  async update(user: AuthUserPayload, id: number, dto: UpdateBuildingDto) {
    const building = await this.prisma.building.findUnique({ where: { id } });

    if (!building) {
      throw new NotFoundException(`Building #${id} not found.`);
    }

    if (user.role !== 'super_admin' && building.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify buildings within your assigned society.',
      );
    }

    const nextName = dto.name?.trim();
    if (nextName && nextName !== building.name) {
      const duplicate = await this.prisma.building.findUnique({
        where: {
          societyId_name: {
            societyId: building.societyId,
            name: nextName,
          },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `A building named "${nextName}" already exists in this society.`,
        );
      }
    }

    return this.prisma.building.update({
      where: { id },
      data: {
        ...(nextName !== undefined && { name: nextName }),
        ...(dto.totalFloors !== undefined && { totalFloors: dto.totalFloors }),
        ...(dto.description !== undefined && {
          description: dto.description.trim() || null,
        }),
      },
    });
  }

  async remove(user: AuthUserPayload, id: number) {
    const building = await this.prisma.building.findUnique({ where: { id } });

    if (!building) {
      throw new NotFoundException(`Building #${id} not found.`);
    }

    if (user.role !== 'super_admin' && building.societyId !== user.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete buildings within your assigned society.',
      );
    }

    await this.prisma.building.delete({ where: { id } });

    return { deleted: true, id };
  }
}
