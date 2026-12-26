import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateSystemSettingsDto } from './dto/update-system-settings.dto.js';

@Injectable()
export class SystemSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.platformSetting.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        platformName: 'SocioSmart',
        platformTagline:
          'Smart Society Management. Simple. Secure. Connected.',
        supportEmail: 'support@sociosmart.com',
        defaultCurrency: 'INR (₹)',
      },
    });
  }

  async updateSettings(dto: UpdateSystemSettingsDto) {
    await this.getSettings();
    return this.prisma.platformSetting.update({
      where: { id: 1 },
      data: {
        ...(dto.platformTagline !== undefined && {
          platformTagline: dto.platformTagline.trim(),
        }),
        ...(dto.supportEmail !== undefined && {
          supportEmail: dto.supportEmail.trim().toLowerCase(),
        }),
        ...(dto.defaultCurrency !== undefined && {
          defaultCurrency: dto.defaultCurrency.trim(),
        }),
      },
    });
  }
}
