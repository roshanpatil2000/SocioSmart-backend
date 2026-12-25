import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DemoRequestStatus } from '@prisma/client';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDemoRequestDto } from './dto/create-demo-request.dto.js';
import type { UpdateDemoRequestDto } from './dto/update-demo-request.dto.js';

@Injectable()
export class DemoRequestsService {
  private readonly logger = new Logger(DemoRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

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

    // Best-effort email delivery: never fail a saved demo request if SMTP errors.
    // Send sequentially with a brief pause to stay within Mailtrap free-tier per-second limits.
    try {
      await this.mailService.sendDemoAdminNotification(lead);
    } catch (error) {
      this.logger.error(
        `Failed to send admin demo request email for lead #${lead.id}`,
        error,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 1200));

    try {
      await this.mailService.sendDemoRequesterConfirmation(lead);
    } catch (error) {
      this.logger.error(
        `Failed to send requester confirmation email for lead #${lead.id}`,
        error,
      );
    }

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

  async update(id: number, dto: UpdateDemoRequestDto) {
    const existing = await this.prisma.demoRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Demo request #${id} not found.`);
    }

    return this.prisma.demoRequest.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.notes !== undefined && { notes: dto.notes.trim() || null }),
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.demoRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Demo request #${id} not found.`);
    }

    await this.prisma.demoRequest.delete({ where: { id } });

    return { deleted: true, id };
  }
}
