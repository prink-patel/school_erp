import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import { PrismaService } from '../../database/prisma.service.js';
import { formatAdmissionNumber } from '../../domain/admission-number.util.js';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async createDirectStudent(input: {
    tenantId: string;
    schoolId: string;
    campusId?: string;
    academicYearId: string;
    currentClassId: string;
    currentSectionId?: string;
    fullName: string;
    dateOfBirth: Date;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    guardianName: string;
    guardianRelation: 'FATHER' | 'MOTHER' | 'GUARDIAN';
    guardianPhone: string;
    guardianEmail?: string;
    schoolCode?: string;
    correlationId: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const studentCount = await tx.student.count({ where: { tenantId: input.tenantId } });
      const admissionNumber = formatAdmissionNumber(
        input.schoolCode ?? 'SCH',
        new Date().getFullYear(),
        studentCount + 1,
      );

      const student = await tx.student.create({
        data: {
          tenantId: input.tenantId,
          schoolId: input.schoolId,
          campusId: input.campusId,
          admissionNumber,
          fullName: input.fullName,
          dateOfBirth: input.dateOfBirth,
          gender: input.gender,
          currentClassId: input.currentClassId,
          currentSectionId: input.currentSectionId,
          academicYearId: input.academicYearId,
        },
      });

      const guardian = await tx.guardian.create({
        data: {
          tenantId: input.tenantId,
          fullName: input.guardianName,
          phone: input.guardianPhone,
          email: input.guardianEmail,
        },
      });

      await tx.studentGuardian.create({
        data: {
          tenantId: input.tenantId,
          studentId: student.id,
          guardianId: guardian.id,
          relation: input.guardianRelation,
          isPrimary: true,
        },
      });

      const envelope = createEventEnvelope({
        eventType: 'student.created.v1',
        producer: 'admissions-student-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        campusId: input.campusId,
        payload: {
          studentId: student.id,
          admissionNumber: student.admissionNumber,
          fullName: student.fullName,
          academicYearId: student.academicYearId,
          classId: student.currentClassId,
          sectionId: student.currentSectionId ?? undefined,
          primaryGuardianPhone: guardian.phone,
          primaryGuardianEmail: guardian.email ?? undefined,
        },
      });

      await tx.outboxEvent.create({
        data: {
          id: envelope.eventId,
          eventType: envelope.eventType,
          tenantId: input.tenantId,
          payload: envelope as unknown as object,
        },
      });

      return { student, guardian };
    });
  }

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

  async updateStudent(
    tenantId: string,
    id: string,
    data: { fullName?: string; currentClassId?: string; currentSectionId?: string; status?: string },
  ) {
    await this.prisma.student.updateMany({ where: { id, tenantId }, data });
    return { updated: true, id };
  }

  async deleteStudent(tenantId: string, id: string) {
    await this.prisma.studentGuardian.deleteMany({ where: { studentId: id, tenantId } });
    await this.prisma.student.deleteMany({ where: { id, tenantId } });
    return { deleted: true, id };
  }
}
