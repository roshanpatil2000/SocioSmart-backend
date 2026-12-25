import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSocietyDto } from './dto/create-society.dto.js';
import type { UpdateSocietyDto } from './dto/update-society.dto.js';

@Injectable()
export class SocietiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.society.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const society = await this.prisma.society.findUnique({
      where: { id },
    });

    if (!society) {
      throw new NotFoundException(`Society #${id} not found.`);
    }

    return society;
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

    return this.prisma.society.create({
      data: {
        name: dto.name.trim(),
        code: normalizedCode,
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
    });
  }

  async update(id: number, dto: UpdateSocietyDto) {
    await this.findOne(id);

    return this.prisma.society.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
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
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.society.delete({ where: { id } });

    return { deleted: true, id };
  }
}
