import { BadRequestException, Injectable } from '@nestjs/common';
import type { StudentCreatedEvent } from '@shivvilon/event-contracts';
import type { BoardType } from '@shivvilon/shared-types';
import { PrismaService } from '../../database/prisma.service.js';
import { validateAcademicYearRange } from '../../domain/academic-year.util.js';

@Injectable()
export class AcademicsService {
  constructor(private readonly prisma: PrismaService) {}

  createAcademicYear(input: {
    tenantId: string;
    schoolId: string;
    name: string;
    startDate: Date;
    endDate: Date;
    isCurrent?: boolean;
  }) {
    if (!validateAcademicYearRange(input.startDate, input.endDate)) {
      throw new BadRequestException({
        code: 'INVALID_DATE_RANGE',
        message: 'Academic year end date must be after start date',
      });
    }
    return this.prisma.academicYear.create({ data: input });
  }

  listAcademicYears(tenantId: string, schoolId?: string) {
    return this.prisma.academicYear.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { startDate: 'desc' },
    });
  }

  createClass(input: {
    tenantId: string;
    schoolId: string;
    academicYearId: string;
    name: string;
    sortOrder?: number;
    boardType?: BoardType;
  }) {
    return this.prisma.classGrade.create({ data: input });
  }

  listClasses(tenantId: string, academicYearId?: string) {
    return this.prisma.classGrade.findMany({
      where: { tenantId, ...(academicYearId ? { academicYearId } : {}) },
      include: { sections: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  createSection(input: {
    tenantId: string;
    schoolId: string;
    classId: string;
    name: string;
    classNumber?: string;
    capacity?: number;
  }) {
    return this.prisma.section.create({ data: input });
  }

  /**
   * Idempotent consumer for student.created.v1 event.
   */
  async handleStudentCreated(event: StudentCreatedEvent): Promise<void> {
    const consumerName = 'academic-service:student-created';
    await this.prisma.$transaction(async (tx) => {
      const processed = await tx.processedEvent.findUnique({
        where: { eventId_consumerName: { eventId: event.eventId, consumerName } },
      });
      if (processed) return;

      await tx.studentEnrollment.upsert({
        where: {
          studentId_academicYearId: {
            studentId: event.payload.studentId,
            academicYearId: event.payload.academicYearId,
          },
        },
        update: {
          classId: event.payload.classId,
          sectionId: event.payload.sectionId,
        },
        create: {
          tenantId: event.tenantId,
          schoolId: event.schoolId ?? '',
          studentId: event.payload.studentId,
          academicYearId: event.payload.academicYearId,
          classId: event.payload.classId,
          sectionId: event.payload.sectionId,
        },
      });

      await tx.processedEvent.create({
        data: { eventId: event.eventId, consumerName },
      });
    });
  }
}
