import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSocietyDto } from './dto/create-society.dto.js';
import type { UpdateSocietyDto } from './dto/update-society.dto.js';

const SOCIETY_INCLUDE = {
  plan: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
  _count: {
    select: {
      buildings: true,
      units: true,
      residents: true,
    },
  },
  users: {
    where: {
      status: 'active',
      role: { name: 'society_admin' },
    },
    orderBy: { id: 'asc' as const },
    take: 1,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
} as const;

type SocietyWithRelations = {
  users?: Array<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
  }>;
  [key: string]: unknown;
};

function formatSociety<T extends SocietyWithRelations>(row: T) {
  const { users, ...rest } = row;
  return {
    ...rest,
    admin: users?.[0] ?? null,
  };
}

@Injectable()
export class SocietiesService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyPlanExists(planId: number) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
      select: { id: true },
    });
    if (!plan) {
      throw new BadRequestException(`Subscription plan #${planId} not found.`);
    }
  }

  async findAll() {
    const rows = await this.prisma.society.findMany({
      include: SOCIETY_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(formatSociety);
  }

  async findOne(id: number) {
    const society = await this.prisma.society.findUnique({
      where: { id },
      include: SOCIETY_INCLUDE,
    });

    if (!society) {
      throw new NotFoundException(`Society #${id} not found.`);
    }

    return formatSociety(society);
  }

  async create(dto: CreateSocietyDto) {
    const normalizedCode = dto.code.trim().toUpperCase();
    const existing = await this.prisma.society.findUnique({
      where: { code: normalizedCode },
    });

    if (existing) {
      throw new ConflictException(
        `A society with code "${normalizedCode}" already exists.`,
      );
    }

    if (dto.planId !== undefined && dto.planId !== null) {
      await this.verifyPlanExists(dto.planId);
    }

    const created = await this.prisma.society.create({
      data: {
        name: dto.name.trim(),
        code: normalizedCode,
        registrationNo: dto.registrationNo?.trim() || null,
        planId: dto.planId ?? null,
        tagline: dto.tagline?.trim() || null,
        address: dto.address.trim(),
        city: dto.city.trim(),
        state: dto.state.trim(),
        pincode: dto.pincode.trim(),
        contactNumber: dto.contactNumber.trim(),
        email: dto.email.trim().toLowerCase(),
        currency: dto.currency?.trim() || 'INR',
        currencySymbol: dto.currencySymbol?.trim() || '₹',
      },
      include: SOCIETY_INCLUDE,
    });

    return formatSociety(created);
  }

  async update(id: number, dto: UpdateSocietyDto) {
    await this.findOne(id);

    if (dto.planId !== undefined && dto.planId !== null) {
      await this.verifyPlanExists(dto.planId);
    }

    const updated = await this.prisma.society.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.registrationNo !== undefined && {
          registrationNo: dto.registrationNo?.trim() || null,
        }),
        ...(dto.planId !== undefined && { planId: dto.planId }),
        ...(dto.tagline !== undefined && { tagline: dto.tagline.trim() || null }),
        ...(dto.address !== undefined && { address: dto.address.trim() }),
        ...(dto.city !== undefined && { city: dto.city.trim() }),
        ...(dto.state !== undefined && { state: dto.state.trim() }),
        ...(dto.pincode !== undefined && { pincode: dto.pincode.trim() }),
        ...(dto.contactNumber !== undefined && {
          contactNumber: dto.contactNumber.trim(),
        }),
        ...(dto.email !== undefined && { email: dto.email.trim().toLowerCase() }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
      include: SOCIETY_INCLUDE,
    });

    return formatSociety(updated);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.society.delete({ where: { id } });

    return { deleted: true, id };
  }
}
