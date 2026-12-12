import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listStudents(tenantId: string, page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where = { tenantId, ...(status ? { status } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.student.findMany({
        where,
        include: { guardians: { include: { guardian: true } } },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.student.count({ where }),
    ]);
    return {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getStudent(tenantId: string, studentId: string) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, tenantId },
      include: { guardians: { include: { guardian: true } }, tcs: true },
    });
    if (!student) {
      throw new NotFoundException({ code: 'STUDENT_NOT_FOUND', message: 'Student not found' });
    }
    return student;
  }

  async withdrawAndIssueTc(input: {
    tenantId: string;
    studentId: string;
    reason: string;
    issuedBy: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id: input.studentId, tenantId: input.tenantId },
      });
      if (!student) {
        throw new NotFoundException({ code: 'STUDENT_NOT_FOUND', message: 'Student not found' });
      }
      if (student.status === 'WITHDRAWN') {
        throw new BadRequestException({
          code: 'ALREADY_WITHDRAWN',
          message: 'Student is already withdrawn',
        });
      }

      const tcCount = await tx.transferCertificate.count({ where: { tenantId: input.tenantId } });
      const tcNumber = `TC-${new Date().getFullYear()}-${String(tcCount + 1).padStart(5, '0')}`;

      await tx.student.update({
        where: { id: student.id },
        data: { status: 'WITHDRAWN' },
      });

      return tx.transferCertificate.create({
        data: {
          tenantId: input.tenantId,
          schoolId: student.schoolId,
          studentId: student.id,
          tcNumber,
          reason: input.reason,
          issuedBy: input.issuedBy,
        },
      });
    });
  }
}
