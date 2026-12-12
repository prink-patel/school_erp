import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import type { BoardType } from '@shivvilon/shared-types';
import { PrismaService } from '../../../database/prisma.service.js';
import { buildDefaultModuleFlags } from '../domain/default-modules.js';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async createTenant(input: {
    name: string;
    slug: string;
    ownerEmail: string;
    ownerName: string;
    ownerPhone: string;
    planCode?: string;
    correlationId: string;
  }) {
    const existing = await this.prisma.tenant.findUnique({ where: { slug: input.slug } });
    if (existing) {
      throw new ConflictException({
        code: 'TENANT_SLUG_EXISTS',
        message: `Tenant slug "${input.slug}" is already taken`,
      });
    }

    const planCode = input.planCode ?? 'STARTER';
    const moduleFlags = buildDefaultModuleFlags(planCode);

    return this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: input.name,
          slug: input.slug,
          ownerEmail: input.ownerEmail.toLowerCase(),
          ownerName: input.ownerName,
          ownerPhone: input.ownerPhone,
          planCode,
          moduleFlags: {
            create: moduleFlags,
          },
        },
        include: { moduleFlags: true },
      });

      const envelope = createEventEnvelope({
        eventType: 'tenant.provisioned.v1',
        producer: 'tenant-school-service',
        correlationId: input.correlationId,
        tenantId: tenant.id,
        payload: {
          tenantId: tenant.id,
          slug: tenant.slug,
          name: tenant.name,
          ownerEmail: tenant.ownerEmail,
          ownerName: tenant.ownerName,
          ownerPhone: tenant.ownerPhone,
        },
      });

      await tx.outboxEvent.create({
        data: {
          id: envelope.eventId,
          eventType: envelope.eventType,
          tenantId: tenant.id,
          payload: envelope as unknown as object,
        },
      });

      return tenant;
    });
  }

  async listTenants(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.tenant.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { schools: true },
      }),
      this.prisma.tenant.count(),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTenantById(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { schools: { include: { campuses: true } }, moduleFlags: true },
    });
    if (!tenant) {
      throw new NotFoundException({ code: 'TENANT_NOT_FOUND', message: 'Tenant not found' });
    }
    return tenant;
  }

  async createSchool(input: {
    tenantId: string;
    name: string;
    code: string;
    primaryBoard: BoardType;
    affiliationNo?: string;
  }) {
    await this.getTenantById(input.tenantId);
    const existing = await this.prisma.school.findUnique({
      where: { tenantId_code: { tenantId: input.tenantId, code: input.code } },
    });
    if (existing) {
      throw new ConflictException({
        code: 'SCHOOL_CODE_EXISTS',
        message: `School code "${input.code}" already exists in this tenant`,
      });
    }

    return this.prisma.school.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        code: input.code,
        primaryBoard: input.primaryBoard,
        affiliationNo: input.affiliationNo,
      },
    });
  }

  async listSchools(tenantId: string) {
    return this.prisma.school.findMany({
      where: { tenantId },
      include: { campuses: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateSchool(
    tenantId: string,
    schoolId: string,
    data: { name?: string; primaryBoard?: BoardType; affiliationNo?: string },
  ) {
    const existing = await this.prisma.school.findFirst({
      where: { id: schoolId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'School not found' });
    }
    return this.prisma.school.update({ where: { id: schoolId }, data });
  }

  async deleteSchool(tenantId: string, schoolId: string) {
    const existing = await this.prisma.school.findFirst({
      where: { id: schoolId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'School not found' });
    }
    await this.prisma.school.delete({ where: { id: schoolId } });
    return { deleted: true };
  }

  async createCampus(input: {
    tenantId: string;
    schoolId: string;
    name: string;
    code: string;
    city: string;
    state: string;
    isMain?: boolean;
  }) {
    const school = await this.prisma.school.findFirst({
      where: { id: input.schoolId, tenantId: input.tenantId },
    });
    if (!school) {
      throw new NotFoundException({
        code: 'SCHOOL_NOT_FOUND',
        message: 'School not found in active tenant',
      });
    }

    return this.prisma.campus.create({
      data: {
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        name: input.name,
        code: input.code,
        city: input.city,
        state: input.state,
        isMain: input.isMain ?? false,
      },
    });
  }

  async updateModuleFlag(tenantId: string, moduleCode: string, isEnabled: boolean) {
    return this.prisma.tenantModuleFlag.upsert({
      where: { tenantId_moduleCode: { tenantId, moduleCode } },
      update: { isEnabled },
      create: { tenantId, moduleCode, isEnabled },
    });
  }
}
