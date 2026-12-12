import { randomBytes, scrypt } from 'node:crypto';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';

const require = createRequire(import.meta.url);
const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scryptAsync(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

const { PrismaClient: IdentityClient } = require('../../services/identity-service/node_modules/.prisma/identity-client');
const { PrismaClient: TenantClient } = require('../../services/tenant-school-service/node_modules/.prisma/tenant-school-client');

async function main() {
  const adminClient = new IdentityClient({
    datasources: { db: { url: 'mongodb://127.0.0.1:27018/admin?directConnection=true' } },
  });

  try {
    await adminClient.$runCommandRaw({
      replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:27018' }] },
    });
    console.log('Initialized MongoDB replica set rs0');
  } catch (err) {
    console.log('Replica set check:', err.message);
  } finally {
    await adminClient.$disconnect();
  }

  // Wait briefly for primary election
  await new Promise((r) => setTimeout(r, 2000));

  const identity = new IdentityClient({
    datasources: { db: { url: 'mongodb://127.0.0.1:27018/identity_db?replicaSet=rs0' } },
  });
  const tenantDb = new TenantClient({
    datasources: { db: { url: 'mongodb://127.0.0.1:27018/tenant_school_db?replicaSet=rs0' } },
  });

  let tenant = await tenantDb.tenant.findUnique({ where: { slug: 'shivvilon-demo' } });
  if (!tenant) {
    tenant = await tenantDb.tenant.create({
      data: {
        name: 'Shivvilon Demo Public School',
        slug: 'shivvilon-demo',
        ownerEmail: 'owner@shivvilon.edu.in',
        ownerName: 'Rajesh Patel',
        ownerPhone: '9876543210',
        planCode: 'ENTERPRISE',
      },
    });
    console.log('Seeded demo tenant:', tenant.id);
  }

  const superAdminEmail = 'superadmin@shivvilon.com';
  if (!(await identity.user.findUnique({ where: { email: superAdminEmail } }))) {
    const sa = await identity.user.create({
      data: {
        email: superAdminEmail,
        fullName: 'Shivvilon Super Admin',
        passwordHash: await hashPassword('Admin@12345'),
      },
    });
    await identity.userRoleAssignment.create({
      data: { userId: sa.id, tenantId: 'platform', role: 'PLATFORM_SUPER_ADMIN' },
    });
    console.log('Seeded Super Admin:', superAdminEmail);
  }

  const ownerEmail = 'owner@shivvilon.edu.in';
  if (!(await identity.user.findUnique({ where: { email: ownerEmail } }))) {
    const owner = await identity.user.create({
      data: {
        email: ownerEmail,
        fullName: 'Rajesh Patel',
        phone: '9876543210',
        passwordHash: await hashPassword('Owner@12345'),
      },
    });
    await identity.userRoleAssignment.create({
      data: { userId: owner.id, tenantId: tenant.id, role: 'SCHOOL_OWNER' },
    });
    console.log('Seeded School Owner:', ownerEmail);
  }

  await identity.$disconnect();
  await tenantDb.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
