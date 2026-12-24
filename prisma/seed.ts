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

  if (!rawPassword) {
    throw new Error(
      'SEED_SUPER_ADMIN_PASSWORD is required in .env before running the seed script.',
    );
  }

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

async function main() {
  await seedRoles();
  await seedSuperAdmin();
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
