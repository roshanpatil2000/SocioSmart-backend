import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';

const USER_SELECT = {
  id: true,
  societyId: true,
  roleId: true,
  name: true,
  email: true,
  phone: true,
  avatar: true,
  status: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: {
      id: true,
      name: true,
      displayName: true,
    },
  },
  society: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listRoles(actor: AuthUserPayload) {
    return this.prisma.role.findMany({
      where:
        actor.role === 'super_admin'
          ? undefined
          : { name: { not: 'super_admin' } },
      select: {
        id: true,
        name: true,
        displayName: true,
        description: true,
      },
      orderBy: { id: 'asc' },
    });
  }

  async findAll(
    actor: AuthUserPayload,
    societyId?: number,
    roleName?: string,
    status?: string,
  ) {
    let scopedSocietyId: number | undefined;

    if (actor.role === 'super_admin') {
      scopedSocietyId = societyId;
    } else {
      if (!actor.societyId) {
        throw new ForbiddenException('No society is assigned to this account.');
      }
      if (societyId !== undefined && societyId !== actor.societyId) {
        throw new ForbiddenException(
          'You are only allowed to view users within your assigned society.',
        );
      }
      scopedSocietyId = actor.societyId;
    }

    return this.prisma.user.findMany({
      where: {
        ...(scopedSocietyId !== undefined && { societyId: scopedSocietyId }),
        ...(roleName && { role: { name: roleName } }),
        ...(status && { status }),
      },
      select: USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(actor: AuthUserPayload, dto: CreateUserDto) {
    const roleName = dto.roleName.trim();
    if (actor.role !== 'super_admin' && roleName === 'super_admin') {
      throw new ForbiddenException(
        'Only Super Admins can create Super Admin accounts.',
      );
    }

    const role = await this.prisma.role.findUnique({
      where: { name: roleName },
    });
    if (!role) {
      throw new BadRequestException(`Role "${roleName}" does not exist.`);
    }

    let societyId: number | null = null;
    if (roleName !== 'super_admin') {
      if (actor.role === 'super_admin') {
        if (!dto.societyId) {
          throw new BadRequestException(
            'societyId is required for non-super_admin users.',
          );
        }
        societyId = dto.societyId;
      } else {
        if (!actor.societyId) {
          throw new ForbiddenException(
            'No society is assigned to this account.',
          );
        }
        if (dto.societyId !== undefined && dto.societyId !== actor.societyId) {
          throw new ForbiddenException(
            'You are only allowed to create users within your assigned society.',
          );
        }
        societyId = actor.societyId;
      }

      const society = await this.prisma.society.findUnique({
        where: { id: societyId },
        select: { id: true },
      });
      if (!society) {
        throw new NotFoundException(`Society #${societyId} not found.`);
      }
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({
      where: {
        email,
        societyId,
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `A user with email "${email}" already exists in this scope.`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        societyId,
        roleId: role.id,
        name: dto.name.trim(),
        email,
        phone: dto.phone?.trim() || null,
        password: passwordHash,
        status: 'active',
      },
      select: USER_SELECT,
    });
  }

  async update(actor: AuthUserPayload, id: number, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });

    if (!existing) {
      throw new NotFoundException(`User #${id} not found.`);
    }

    if (actor.role !== 'super_admin' && existing.societyId !== actor.societyId) {
      throw new ForbiddenException(
        'You are only allowed to modify users within your assigned society.',
      );
    }

    let nextRoleId: number | undefined;
    if (dto.roleName !== undefined) {
      const roleName = dto.roleName.trim();
      if (actor.role !== 'super_admin' && roleName === 'super_admin') {
        throw new ForbiddenException(
          'Only Super Admins can assign the super_admin role.',
        );
      }
      const role = await this.prisma.role.findUnique({
        where: { name: roleName },
      });
      if (!role) {
        throw new BadRequestException(`Role "${roleName}" does not exist.`);
      }
      nextRoleId = role.id;
    }

    const nextPasswordHash = dto.password
      ? await bcrypt.hash(dto.password, 10)
      : undefined;

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.phone !== undefined && { phone: dto.phone.trim() || null }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(nextRoleId !== undefined && { roleId: nextRoleId }),
        ...(nextPasswordHash !== undefined && { password: nextPasswordHash }),
      },
      select: USER_SELECT,
    });
  }

  async remove(actor: AuthUserPayload, id: number) {
    if (actor.sub === id) {
      throw new BadRequestException('You cannot delete your own account.');
    }

    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`User #${id} not found.`);
    }

    if (actor.role !== 'super_admin' && existing.societyId !== actor.societyId) {
      throw new ForbiddenException(
        'You are only allowed to delete users within your assigned society.',
      );
    }

    await this.prisma.user.delete({ where: { id } });

    return { deleted: true, id };
  }
}
