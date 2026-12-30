import { Injectable, NotFoundException } from '@nestjs/common';
import { renderBillHtml } from './templates/bill-templates.js';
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

  async getReport(params: {
    societyId?: number;
    report?: string;
    year?: number;
    month?: string;
    dateFrom?: string;
    dateTo?: string;
    buildingId?: number;
    status?: string;
    category?: string;
  }) {
    const allowedReports = [
      'monthly_finance',
      'billing',
      'collection',
      'outstanding',
      'expense',
      'income',
      'income_vs_expense',
    ] as const;
    const reportType = allowedReports.includes(
      params.report as (typeof allowedReports)[number],
    )
      ? (params.report as (typeof allowedReports)[number])
      : 'monthly_finance';

    const societies = await this.prisma.society.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        name: true,
        code: true,
        city: true,
        registrationNo: true,
        currencySymbol: true,
      },
      orderBy: { name: 'asc' },
    });

    const currentYear = new Date().getFullYear();

    if (societies.length === 0) {
      return {
        societies: [],
        selectedSociety: null,
        reportType,
        availableYears: [currentYear],
        buildings: [],
        totals: {},
        rows: [],
      };
    }

    const selectedSociety =
      (params.societyId
        ? societies.find((s) => s.id === params.societyId)
        : undefined) ?? societies[0];
    const societyId = selectedSociety.id;

    const [buildings, allBills, allPayments, allExpenses] = await Promise.all([
      this.prisma.building.findMany({
        where: { societyId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.bill.findMany({
        where: { societyId },
        include: {
          unit: {
            select: {
              id: true,
              unitNumber: true,
              buildingId: true,
              building: { select: { name: true } },
            },
          },
        },
        orderBy: { dueDate: 'desc' },
      }),
      this.prisma.payment.findMany({
        where: { societyId },
        include: {
          unit: {
            select: {
              id: true,
              unitNumber: true,
              buildingId: true,
              building: { select: { name: true } },
            },
          },
          bill: { select: { id: true, billNumber: true, billingMonth: true } },
        },
        orderBy: { paidAt: 'desc' },
      }),
      this.prisma.expense.findMany({
        where: { societyId, status: { not: 'cancelled' } },
        orderBy: { expenseDate: 'desc' },
      }),
    ]);

    const yearsSet = new Set<number>([currentYear]);
    for (const p of allPayments) yearsSet.add(new Date(p.paidAt).getFullYear());
    for (const e of allExpenses)
      yearsSet.add(new Date(e.expenseDate).getFullYear());
    const availableYears = Array.from(yearsSet).sort((a, b) => b - a);

    const filterYear = params.year;
    const filterMonthNum =
      params.month && params.month !== 'all' ? Number(params.month) : undefined;
    const dateFrom = params.dateFrom ? new Date(params.dateFrom) : undefined;
    const dateTo = params.dateTo
      ? new Date(`${params.dateTo}T23:59:59.999Z`)
      : undefined;

    const inDateRange = (d: Date) => {
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    };

    const inYearMonth = (d: Date) => {
      if (filterYear && d.getFullYear() !== filterYear) return false;
      if (filterMonthNum && d.getMonth() + 1 !== filterMonthNum) return false;
      return true;
    };

    let rows: Record<string, unknown>[] = [];
    let totals: Record<string, number> = {};

    if (reportType === 'monthly_finance' || reportType === 'income_vs_expense') {
      const buckets = new Map<
        string,
        {
          periodMonth: string;
          maintenanceReceived: number;
          otherReceipts: number;
          totalInflow: number;
          totalExpense: number;
          incomeCount: number;
          expenseCount: number;
        }
      >();

      const getBucket = (d: Date) => {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let b = buckets.get(key);
        if (!b) {
          b = {
            periodMonth: key,
            maintenanceReceived: 0,
            otherReceipts: 0,
            totalInflow: 0,
            totalExpense: 0,
            incomeCount: 0,
            expenseCount: 0,
          };
          buckets.set(key, b);
        }
        return b;
      };

      for (const p of allPayments) {
        const d = new Date(p.paidAt);
        if (!inYearMonth(d)) continue;
        const b = getBucket(d);
        const amt = Number(p.amount);
        b.maintenanceReceived += amt;
        b.totalInflow += amt;
        b.incomeCount += 1;
      }

      for (const e of allExpenses) {
        const d = new Date(e.expenseDate);
        if (!inYearMonth(d)) continue;
        const b = getBucket(d);
        b.totalExpense += Number(e.amount);
        b.expenseCount += 1;
      }

      const sorted = Array.from(buckets.values()).sort((a, b) =>
        b.periodMonth.localeCompare(a.periodMonth),
      );

      let totInflow = 0;
      let totExpense = 0;
      rows = sorted.map((b) => {
        totInflow += b.totalInflow;
        totExpense += b.totalExpense;
        return {
          ...b,
          netBalance: b.totalInflow - b.totalExpense,
        };
      });

      const activeBills = allBills.filter((b) => b.status !== 'cancelled');
      const paidUnits = new Set(
        activeBills.filter((b) => b.status === 'paid').map((b) => b.unitId),
      );
      const pendingUnits = new Set(
        activeBills
          .filter(
            (b) =>
              b.status !== 'paid' && Number(b.amount) - Number(b.paidAmount) > 0,
          )
          .map((b) => b.unitId),
      );
      const pendingMaintenance = activeBills.reduce(
        (sum, b) => sum + Math.max(0, Number(b.amount) - Number(b.paidAmount)),
        0,
      );

      totals = {
        maintenance: totInflow,
        other: 0,
        inflow: totInflow,
        expense: totExpense,
        net: totInflow - totExpense,
        pendingMaintenance,
        paidUnits: paidUnits.size,
        pendingUnits: pendingUnits.size,
      };
    } else if (reportType === 'billing') {
      const filtered = allBills.filter((b) => {
        if (!inDateRange(new Date(b.dueDate))) return false;
        if (params.buildingId && b.unit.buildingId !== params.buildingId)
          return false;
        if (params.status && b.status !== params.status) return false;
        if (params.category && b.category !== params.category) return false;
        return true;
      });
      let billed = 0;
      let paid = 0;
      let balance = 0;
      rows = filtered.map((b) => {
        const amt = Number(b.amount);
        const pd = Number(b.paidAmount);
        const bal = Math.max(0, amt - pd);
        if (b.status !== 'cancelled') {
          billed += amt;
          paid += pd;
          balance += bal;
        }
        return {
          id: b.id,
          billNumber: b.billNumber,
          billingMonth: b.billingMonth,
          category: b.category,
          unitNumber: b.unit.unitNumber,
          buildingName: b.unit.building.name,
          amount: amt,
          paidAmount: pd,
          balanceDue: bal,
          dueDate: b.dueDate,
          status: b.status,
        };
      });
      totals = { billed, paid, balance };
    } else if (reportType === 'collection' || reportType === 'income') {
      const filtered = allPayments.filter((p) => {
        if (!inDateRange(new Date(p.paidAt))) return false;
        if (params.buildingId && p.unit.buildingId !== params.buildingId)
          return false;
        if (params.category && p.method !== params.category) return false;
        return true;
      });
      let collected = 0;
      rows = filtered.map((p) => {
        const amt = Number(p.amount);
        collected += amt;
        return {
          id: p.id,
          receiptNumber: p.receiptNumber,
          billNumber: p.bill?.billNumber ?? '—',
          billingMonth: p.bill?.billingMonth ?? '—',
          unitNumber: p.unit.unitNumber,
          buildingName: p.unit.building.name,
          method: p.method,
          reference: p.reference ?? '—',
          amount: amt,
          paidAt: p.paidAt,
        };
      });
      totals = { collected };
    } else if (reportType === 'outstanding') {
      const now = Date.now();
      const filtered = allBills.filter((b) => {
        if (!['pending', 'partial', 'overdue'].includes(b.status)) return false;
        if (Number(b.amount) - Number(b.paidAmount) <= 0) return false;
        if (dateTo && new Date(b.dueDate) > dateTo) return false;
        if (params.buildingId && b.unit.buildingId !== params.buildingId)
          return false;
        if (params.category && b.category !== params.category) return false;
        return true;
      });
      let totalDue = 0;
      let overdue = 0;
      rows = filtered
        .map((b) => {
          const bal = Math.max(0, Number(b.amount) - Number(b.paidAmount));
          const daysOverdue = Math.floor(
            (now - new Date(b.dueDate).getTime()) / (1000 * 60 * 60 * 24),
          );
          totalDue += bal;
          if (daysOverdue > 0) overdue += bal;
          return {
            id: b.id,
            billNumber: b.billNumber,
            billingMonth: b.billingMonth,
            category: b.category,
            unitNumber: b.unit.unitNumber,
            buildingName: b.unit.building.name,
            amount: Number(b.amount),
            paidAmount: Number(b.paidAmount),
            balanceDue: bal,
            dueDate: b.dueDate,
            daysOverdue: Math.max(0, daysOverdue),
            status: b.status,
          };
        })
        .sort((a, b) => b.daysOverdue - a.daysOverdue);
      totals = { totalDue, overdue };
    } else if (reportType === 'expense') {
      const filtered = allExpenses.filter((e) => {
        if (!inDateRange(new Date(e.expenseDate))) return false;
        if (params.category && e.category !== params.category) return false;
        return true;
      });
      let expense = 0;
      rows = filtered.map((e) => {
        const amt = Number(e.amount);
        expense += amt;
        return {
          id: e.id,
          title: e.title,
          category: e.category,
          notes: e.notes ?? '—',
          amount: amt,
          expenseDate: e.expenseDate,
          status: e.status,
        };
      });
      totals = { expense };
    }

    return {
      societies,
      selectedSociety,
      reportType,
      availableYears,
      buildings,
      totals,
      rows,
    };
  }

  async getPrintableBillHtml(billId: number): Promise<string> {
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
      include: {
        society: true,
        unit: {
          include: {
            building: true,
            wing: true,
            residents: {
              where: { status: 'active' },
              include: { user: true },
              take: 1,
            },
          },
        },
        items: true,
      },
    });
    if (!bill) {
      throw new NotFoundException(`Bill #${billId} not found.`);
    }

    const activeResident = bill.unit.residents[0]?.user ?? null;
    return renderBillHtml({
      billNumber: bill.billNumber,
      billingMonth: bill.billingMonth,
      category: bill.category ?? 'maintenance',
      status: bill.status,
      dueDate: bill.dueDate.toISOString().slice(0, 10),
      generatedDate: bill.createdAt.toISOString().slice(0, 10),
      amount: Number(bill.amount),
      paidAmount: Number(bill.paidAmount),
      currencySymbol: bill.society.currencySymbol || '₹',
      society: {
        name: bill.society.name,
        legalName: bill.society.legalName,
        registrationNo: bill.society.registrationNo,
        address: bill.society.address,
        city: bill.society.city,
        state: bill.society.state,
        pincode: bill.society.pincode,
        email: bill.society.email,
        contactNumber: bill.society.contactNumber,
      },
      unit: {
        unitNumber: bill.unit.unitNumber,
        buildingName: bill.unit.building.name,
        wingName: bill.unit.wing?.name ?? null,
        floor: bill.unit.floor,
        type: bill.unit.type,
      },
      resident: activeResident
        ? {
            name: activeResident.name,
            phone: activeResident.phone,
            email: activeResident.email,
          }
        : null,
      items: bill.items.map((i) => ({
        description: i.description,
        amount: Number(i.amount),
      })),
    });
  }
}
