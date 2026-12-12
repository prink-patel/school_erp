import { ConflictException, Injectable } from '@nestjs/common';
import type { TenantProvisionedEvent } from '@shivvilon/event-contracts';
import type { UserRole } from '@shivvilon/shared-types';
import { hashPassword } from '../../../common/password.util.js';
import { PrismaService } from '../../../database/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createTenantUser(input: {
    tenantId: string;
    schoolId?: string;
    campusId?: string;
    email: string;
    fullName: string;
    phone?: string;
    password: string;
    role: UserRole;
  }) {
    const normalizedEmail = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictException({
        code: 'USER_ALREADY_EXISTS',
        message: 'A user with this email already exists',
      });
    }

    const passwordHash = await hashPassword(input.password);
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          fullName: input.fullName,
          phone: input.phone,
          passwordHash,
        },
      });

      const assignment = await tx.userRoleAssignment.create({
        data: {
          userId: user.id,
          tenantId: input.tenantId,
          schoolId: input.schoolId,
          campusId: input.campusId,
          role: input.role,
        },
      });

      return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        assignment,
      };
    });
  }

  async listTenantUsers(tenantId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [assignments, total] = await Promise.all([
      this.prisma.userRoleAssignment.findMany({
        where: { tenantId, isActive: true },
        include: { user: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.userRoleAssignment.count({ where: { tenantId, isActive: true } }),
    ]);

    return {
      items: assignments.map((a) => ({
        id: a.user.id,
        email: a.user.email,
        fullName: a.user.fullName,
        phone: a.user.phone,
        role: a.role,
        schoolId: a.schoolId,
        campusId: a.campusId,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Idempotent handler for tenant.provisioned.v1 event.
   */
  async handleTenantProvisioned(event: TenantProvisionedEvent): Promise<void> {
    const consumerName = 'identity-service:tenant-provisioned';
    await this.prisma.$transaction(async (tx) => {
      const alreadyProcessed = await tx.processedEvent.findUnique({
        where: {
          eventId_consumerName: { eventId: event.eventId, consumerName },
        },
      });
      if (alreadyProcessed) {
        return;
      }

      const normalizedEmail = event.payload.ownerEmail.toLowerCase();
      let user = await tx.user.findUnique({ where: { email: normalizedEmail } });
      if (!user) {
        user = await tx.user.create({
          data: {
            email: normalizedEmail,
            fullName: event.payload.ownerName,
            phone: event.payload.ownerPhone,
            passwordHash: await hashPassword('ChangeMe@12345'),
          },
        });
      }

      await tx.userRoleAssignment.create({
        data: {
          userId: user.id,
          tenantId: event.payload.tenantId,
          role: 'SCHOOL_OWNER',
        },
      });

      await tx.processedEvent.create({
        data: {
          eventId: event.eventId,
          consumerName,
        },
      });
    });
  }
}
