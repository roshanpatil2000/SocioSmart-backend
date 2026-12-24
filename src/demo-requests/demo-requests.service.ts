import { Injectable } from '@nestjs/common';
import { DemoRequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDemoRequestDto } from './dto/create-demo-request.dto.js';

@Injectable()
export class DemoRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDemoRequestDto) {
    const lead = await this.prisma.demoRequest.create({
      data: {
        contactPerson: dto.contactPerson.trim(),
        societyName: dto.societyName.trim(),
        phone: dto.phone.trim(),
        email: dto.email.trim().toLowerCase(),
        unitsCount: dto.unitsCount ?? 0,
        city: dto.city?.trim() || null,
        message: dto.message?.trim() || null,
        status: DemoRequestStatus.pending,
      },
    });

    return {
      success: true,
      leadId: lead.id,
      status: lead.status,
      message:
        'Demo request submitted successfully. Our team will contact you soon.',
    };
  }

  async findAll() {
    return this.prisma.demoRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
