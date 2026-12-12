import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import { PrismaService } from '../../database/prisma.service.js';
import { formatAdmissionNumber } from '../../domain/admission-number.util.js';

@Injectable()
export class AdmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  createEnquiry(input: {
    tenantId: string;
    schoolId: string;
    campusId?: string;
    studentName: string;
    targetClassId: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail?: string;
    source?: string;
    notes?: string;
  }) {
    return this.prisma.enquiry.create({ data: input });
  }

  listEnquiries(tenantId: string, schoolId?: string) {
    return this.prisma.enquiry.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteEnquiry(tenantId: string, id: string) {
    await this.prisma.enquiry.deleteMany({ where: { id, tenantId } });
    return { deleted: true };
  }

  async submitApplication(input: {
    tenantId: string;
    schoolId: string;
    campusId?: string;
    enquiryId?: string;
    academicYearId: string;
    targetClassId: string;
    studentFullName: string;
    dateOfBirth: Date;
    gender: string;
    guardianName: string;
    guardianRelation?: string;
    guardianPhone: string;
    guardianEmail?: string;
  }) {
    const count = await this.prisma.admissionApplication.count({
      where: { tenantId: input.tenantId },
    });
    const applicationNumber = `APP-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.$transaction(async (tx) => {
      const app = await tx.admissionApplication.create({
        data: {
          ...input,
          applicationNumber,
        },
      });
      if (input.enquiryId) {
        await tx.enquiry.updateMany({
          where: { id: input.enquiryId, tenantId: input.tenantId },
          data: { status: 'CONVERTED' },
        });
      }
      return app;
    });
  }

  listApplications(tenantId: string, status?: string) {
    return this.prisma.admissionApplication.findMany({
      where: { tenantId, ...(status ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveApplication(input: {
    tenantId: string;
    applicationId: string;
    schoolCode?: string;
    sectionId?: string;
    correlationId: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const application = await tx.admissionApplication.findFirst({
        where: { id: input.applicationId, tenantId: input.tenantId },
      });
      if (!application) {
        throw new NotFoundException({
          code: 'APPLICATION_NOT_FOUND',
          message: 'Admission application not found',
        });
      }
      if (application.status === 'APPROVED') {
        throw new BadRequestException({
          code: 'ALREADY_APPROVED',
          message: 'Application is already approved',
        });
      }

      const studentCount = await tx.student.count({ where: { tenantId: input.tenantId } });
      const admissionNumber = formatAdmissionNumber(
        input.schoolCode ?? 'SCH',
        new Date().getFullYear(),
        studentCount + 1,
      );

      const student = await tx.student.create({
        data: {
          tenantId: input.tenantId,
          schoolId: application.schoolId,
          campusId: application.campusId,
          admissionNumber,
          fullName: application.studentFullName,
          dateOfBirth: application.dateOfBirth,
          gender: application.gender,
          currentClassId: application.targetClassId,
          currentSectionId: input.sectionId,
          academicYearId: application.academicYearId,
        },
      });

      const guardian = await tx.guardian.create({
        data: {
          tenantId: input.tenantId,
          fullName: application.guardianName,
          phone: application.guardianPhone,
          email: application.guardianEmail,
        },
      });

      await tx.studentGuardian.create({
        data: {
          tenantId: input.tenantId,
          studentId: student.id,
          guardianId: guardian.id,
          relation: application.guardianRelation,
          isPrimary: true,
        },
      });

      await tx.admissionApplication.update({
        where: { id: application.id },
        data: { status: 'APPROVED', approvedStudentId: student.id },
      });

      const envelope = createEventEnvelope({
        eventType: 'student.created.v1',
        producer: 'admissions-student-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: application.schoolId,
        campusId: application.campusId ?? undefined,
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
}
