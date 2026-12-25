import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_ROLES = [
  {
    name: 'super_admin',
    displayName: 'Super Admin',
    description: 'Platform owner with access across all societies',
  },
  {
    name: 'society_admin',
    displayName: 'Society Admin',
    description: 'Manages a single assigned society',
  },
  {
    name: 'committee_member',
    displayName: 'Committee Member',
    description: 'Assists with society management tasks',
  },
  {
    name: 'block_chairman',
    displayName: 'Block Chairman',
    description: 'Manages their assigned block only',
  },
  {
    name: 'resident',
    displayName: 'Resident',
    description: 'Flat owner or tenant with personal portal access',
  },
];

async function seedRoles() {
  for (const role of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {
        displayName: role.displayName,
        description: role.description,
      },
      create: role,
    });
  }
}

async function seedSuperAdmin() {
  const name = process.env.SEED_SUPER_ADMIN_NAME ?? 'Demo Super Admin';
  const email =
    process.env.SEED_SUPER_ADMIN_EMAIL ?? 'superadmin@societymanagement.example';
  const phone = process.env.SEED_SUPER_ADMIN_PHONE ?? '9000000009';
  const rawPassword = process.env.SEED_SUPER_ADMIN_PASSWORD;

  const superAdminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'super_admin' },
  });

  // Check explicitly because MySQL treats multiple NULL society_id values as distinct
  // in composite unique indexes.
  const existing = await prisma.user.findFirst({
    where: {
      societyId: null,
      email: email.toLowerCase(),
    },
  });

  if (!rawPassword) {
    if (existing) {
      console.log(
        `Skipping Super Admin update for ${email} (SEED_SUPER_ADMIN_PASSWORD not set).`,
      );
      return;
    }
    throw new Error(
      'SEED_SUPER_ADMIN_PASSWORD is required in .env before running the seed script.',
    );
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name,
        phone,
        password: passwordHash,
        roleId: superAdminRole.id,
        status: 'active',
      },
    });
    console.log(`Updated Super Admin: ${email}`);
    return;
  }

  await prisma.user.create({
    data: {
      societyId: null,
      roleId: superAdminRole.id,
      name,
      email: email.toLowerCase(),
      phone,
      password: passwordHash,
      status: 'active',
    },
  });
  console.log(`Created Super Admin: ${email}`);
}

const DEFAULT_PLANS = [
  {
    name: 'Starter Community',
    code: 'STARTER',
    description:
      'Ideal for small residential societies and standalone apartments.',
    price: 999,
    priceYearly: 10190,
    billingCycle: 'monthly' as const,
    maxUnits: 60,
    maxBuildings: null,
    features: 'Up to 60 Units, Maintenance Billing, Visitor Gatekeeper',
    status: 'active',
  },
  {
    name: 'Professional Society',
    code: 'PROFESSIONAL',
    description:
      'Ideal for mid-sized gated communities and multi-wing housing societies.',
    price: 4999,
    priceYearly: 50990,
    billingCycle: 'monthly' as const,
    maxUnits: 200,
    maxBuildings: null,
    features:
      'Up to 200 Units, Automated Maintenance Invoicing, Security Desk QR Passes, Complaints Tracking, Facility Booking, White-label Portal Branding, Financial Accounting Reports, Priority Support',
    status: 'active',
  },
  {
    name: 'Enterprise Township',
    code: 'ENTERPRISE',
    description:
      'Designed for mega townships, high-rise luxury towers and property managers.',
    price: 9999,
    priceYearly: 101990,
    billingCycle: 'monthly' as const,
    maxUnits: null,
    maxBuildings: null,
    features:
      'Unlimited Units & Towers, Multi-Gate Security Gatekeeper, Automated Payment Reconciliations, Audit Trail & Activity Logs, Custom White-Label Branding, Dedicated Account Manager, Custom Domain Setup',
    status: 'active',
  },
];

async function seedSubscriptionPlans() {
  for (const plan of DEFAULT_PLANS) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        description: plan.description,
        price: plan.price,
        priceYearly: plan.priceYearly,
        billingCycle: plan.billingCycle,
        maxUnits: plan.maxUnits,
        maxBuildings: plan.maxBuildings,
        features: plan.features,
        status: plan.status,
      },
      create: plan,
    });
  }
  console.log(`Seeded ${DEFAULT_PLANS.length} subscription plans.`);
}

async function main() {
  await seedRoles();
  await seedSuperAdmin();
  await seedSubscriptionPlans();
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
