import { NotFoundException } from '@nestjs/common';
import { DemoRequestStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { MailService } from '../mail/mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DemoRequestsService } from './demo-requests.service.js';

function createMocks() {
  const prisma = {
    demoRequest: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const mailService = {
    sendDemoAdminNotification: vi.fn().mockResolvedValue(undefined),
    sendDemoRequesterConfirmation: vi.fn().mockResolvedValue(undefined),
  };
  const service = new DemoRequestsService(
    prisma as unknown as PrismaService,
    mailService as unknown as MailService,
  );
  return { prisma, mailService, service };
}

describe('DemoRequestsService', () => {
  it('creates a demo request and sends both emails', async () => {
    const { prisma, mailService, service } = createMocks();
    prisma.demoRequest.create.mockResolvedValue({
      id: 42,
      contactPerson: 'Ramesh Sharma',
      societyName: 'Royal Palms CHS',
      phone: '+91 98000 00000',
      email: 'admin@society.com',
      unitsCount: 120,
      city: 'Mumbai',
      message: null,
      status: DemoRequestStatus.pending,
    });

    const result = await service.create({
      contactPerson: '  Ramesh Sharma  ',
      societyName: ' Royal Palms CHS ',
      phone: ' +91 98000 00000 ',
      email: 'Admin@Society.com ',
      unitsCount: 120,
      city: ' Mumbai ',
    });

    expect(result.leadId).toBe(42);
    expect(result.status).toBe('pending');
    expect(mailService.sendDemoAdminNotification).toHaveBeenCalledTimes(1);
    expect(mailService.sendDemoRequesterConfirmation).toHaveBeenCalledTimes(1);
  });

  it('still succeeds when email delivery fails (best-effort)', async () => {
    const { prisma, mailService, service } = createMocks();
    prisma.demoRequest.create.mockResolvedValue({
      id: 7,
      status: DemoRequestStatus.pending,
    });
    mailService.sendDemoAdminNotification.mockRejectedValue(
      new Error('SMTP timeout'),
    );

    const result = await service.create({
      contactPerson: 'Ramesh',
      societyName: 'Acme CHS',
      phone: '9000000000',
      email: 'ramesh@acme.example',
    });

    expect(result.success).toBe(true);
    expect(result.leadId).toBe(7);
  });

  it('throws NotFoundException when updating a missing demo request', async () => {
    const { prisma, service } = createMocks();
    prisma.demoRequest.findUnique.mockResolvedValue(null);

    await expect(
      service.update(99, { status: DemoRequestStatus.contacted }),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates status and notes for an existing demo request', async () => {
    const { prisma, service } = createMocks();
    prisma.demoRequest.findUnique.mockResolvedValue({ id: 1 });
    prisma.demoRequest.update.mockResolvedValue({
      id: 1,
      status: DemoRequestStatus.scheduled,
      notes: 'Call Friday',
    });

    await service.update(1, {
      status: DemoRequestStatus.scheduled,
      notes: '  Call Friday  ',
    });

    expect(prisma.demoRequest.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        status: DemoRequestStatus.scheduled,
        notes: 'Call Friday',
      },
    });
  });

  it('deletes an existing demo request', async () => {
    const { prisma, service } = createMocks();
    prisma.demoRequest.findUnique.mockResolvedValue({ id: 1 });
    prisma.demoRequest.delete.mockResolvedValue({ id: 1 });

    await expect(service.remove(1)).resolves.toEqual({ deleted: true, id: 1 });
  });
});
