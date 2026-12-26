import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveBhkRuleDto } from './dto/save-bhk-rule.dto.js';
import type { SaveMaintenanceConfigDto } from './dto/save-maintenance-config.dto.js';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(requestedSocietyId?: number) {
    const societies = await this.prisma.society.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        name: true,
        code: true,
        city: true,
        currencySymbol: true,
      },
      orderBy: { name: 'asc' },
    });

    if (societies.length === 0) {
      return {
        societies: [],
        selectedSociety: null,
        kpis: {
          totalCollection: 0,
          totalBilled: 0,
          totalPending: 0,
          totalExpenses: 0,
          currentBalance: 0,
          totalBillsCount: 0,
          paidBillsCount: 0,
          overdueBillsCount: 0,
        },
        bhkRules: [],
        maintenanceConfig: null,
        bills: [],
        payments: [],
        expenses: [],
      };
    }

    const selectedSociety =
      (requestedSocietyId
        ? societies.find((s) => s.id === requestedSocietyId)
        : undefined) ?? societies[0];

    const societyId = selectedSociety.id;

    const [bhkRules, maintenanceConfig, bills, payments, expenses] =
      await Promise.all([
      this.prisma.bhkRule.findMany({
        where: { societyId },
        orderBy: { bhkType: 'asc' },
      }),
      this.prisma.maintenanceConfig.findUnique({
        where: { societyId },
      }),
      this.prisma.bill.findMany({
        where: { societyId },
        include: {
          unit: {
            select: {
              id: true,
              unitNumber: true,
              wing: { select: { name: true } },
            },
          },
          items: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.findMany({
        where: { societyId },
        include: {
          unit: { select: { id: true, unitNumber: true } },
          bill: { select: { id: true, billNumber: true } },
        },
        orderBy: { paidAt: 'desc' },
      }),
      this.prisma.expense.findMany({
        where: { societyId },
        orderBy: { expenseDate: 'desc' },
      }),
    ]);

    const totalCollection = payments.reduce(
      (sum, p) => sum + Number(p.amount),
      0,
    );
    const activeBills = bills.filter((b) => b.status !== 'cancelled');
    const totalBilled = activeBills.reduce(
      (sum, b) => sum + Number(b.amount),
      0,
    );
    const rawPending = activeBills.reduce(
      (sum, b) => sum + Math.max(0, Number(b.amount) - Number(b.paidAmount)),
      0,
    );
    const totalPending =
      rawPending > 0 ? rawPending : Math.max(0, totalBilled - totalCollection);
    const totalExpenses = expenses
      .filter((e) => e.status !== 'cancelled')
      .reduce((sum, e) => sum + Number(e.amount), 0);

    return {
      societies,
      selectedSociety,
      kpis: {
        totalCollection,
        totalBilled,
        totalPending,
        totalExpenses,
        currentBalance: totalCollection - totalExpenses,
        totalBillsCount: bills.length,
        paidBillsCount: bills.filter((b) => b.status === 'paid').length,
        overdueBillsCount: bills.filter((b) => b.status === 'overdue').length,
      },
      bhkRules,
      maintenanceConfig,
      bills,
      payments,
      expenses,
    };
  }

  async saveBhkRule(dto: SaveBhkRuleDto) {
    const society = await this.prisma.society.findUnique({
      where: { id: dto.societyId },
      select: { id: true },
    });
    if (!society) {
      throw new NotFoundException(`Society #${dto.societyId} not found.`);
    }

    const bhkType = dto.bhkType.trim();
    return this.prisma.bhkRule.upsert({
      where: {
        societyId_bhkType: {
          societyId: dto.societyId,
          bhkType,
        },
      },
      update: {
        amount: dto.amount,
        tenantAmount: dto.tenantAmount ?? null,
        status: dto.status ?? 'active',
      },
      create: {
        societyId: dto.societyId,
        bhkType,
        amount: dto.amount,
        tenantAmount: dto.tenantAmount ?? null,
        status: dto.status ?? 'active',
      },
    });
  }

  async saveMaintenanceConfig(dto: SaveMaintenanceConfigDto) {
    const society = await this.prisma.society.findUnique({
      where: { id: dto.societyId },
      select: { id: true },
    });
    if (!society) {
      throw new NotFoundException(`Society #${dto.societyId} not found.`);
    }

    return this.prisma.maintenanceConfig.upsert({
      where: { societyId: dto.societyId },
      update: {
        mode: dto.mode,
        ...(dto.flatOwnerAmount !== undefined && {
          flatOwnerAmount: dto.flatOwnerAmount,
        }),
        ...(dto.flatTenantAmount !== undefined && {
          flatTenantAmount: dto.flatTenantAmount,
        }),
        ...(dto.ratePerSqft !== undefined && { ratePerSqft: dto.ratePerSqft }),
        ...(dto.tenantSurchargeType !== undefined && {
          tenantSurchargeType: dto.tenantSurchargeType,
        }),
        ...(dto.tenantSurchargeValue !== undefined && {
          tenantSurchargeValue: dto.tenantSurchargeValue,
        }),
        ...(dto.latePenaltyEnabled !== undefined && {
          latePenaltyEnabled: dto.latePenaltyEnabled,
        }),
        ...(dto.latePenaltyType !== undefined && {
          latePenaltyType: dto.latePenaltyType,
        }),
        ...(dto.latePenaltyValue !== undefined && {
          latePenaltyValue: dto.latePenaltyValue,
        }),
        ...(dto.gracePeriodDays !== undefined && {
          gracePeriodDays: dto.gracePeriodDays,
        }),
        ...(dto.extraChargesJson !== undefined && {
          extraChargesJson: dto.extraChargesJson,
        }),
      },
      create: {
        societyId: dto.societyId,
        mode: dto.mode,
        flatOwnerAmount: dto.flatOwnerAmount ?? 0,
        flatTenantAmount: dto.flatTenantAmount ?? 0,
        ratePerSqft: dto.ratePerSqft ?? 0,
        tenantSurchargeType: dto.tenantSurchargeType ?? 'none',
        tenantSurchargeValue: dto.tenantSurchargeValue ?? 0,
        latePenaltyEnabled: dto.latePenaltyEnabled ?? false,
        latePenaltyType: dto.latePenaltyType ?? 'fixed',
        latePenaltyValue: dto.latePenaltyValue ?? 0,
        gracePeriodDays: dto.gracePeriodDays ?? 10,
        extraChargesJson: dto.extraChargesJson ?? null,
      },
    });
  }
}
