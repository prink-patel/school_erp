import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class LectureComplaintService {
  constructor(private readonly prisma: PrismaService) {}

  createLecture(input: {
    tenantId: string;
    schoolId: string;
    teacherUserId: string;
    classId: string;
    sectionId?: string;
    subjectId: string;
    lectureDate: Date;
    periodNumber?: number;
    topicPlanned: string;
  }) {
    return this.prisma.lectureLog.create({ data: input });
  }

  listLectures(tenantId: string, filters?: { teacherUserId?: string; classId?: string }) {
    return this.prisma.lectureLog.findMany({
      where: {
        tenantId,
        ...(filters?.teacherUserId ? { teacherUserId: filters.teacherUserId } : {}),
        ...(filters?.classId ? { classId: filters.classId } : {}),
      },
      orderBy: [{ lectureDate: 'desc' }, { periodNumber: 'asc' }],
    });
  }

  async logLectureCompletion(input: {
    tenantId: string;
    lectureId: string;
    topicCovered: string;
    status: 'COMPLETED' | 'RESCHEDULED';
    remarks?: string;
  }) {
    const existing = await this.prisma.lectureLog.findFirst({
      where: { id: input.lectureId, tenantId: input.tenantId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found' });
    }
    return this.prisma.lectureLog.update({
      where: { id: existing.id },
      data: {
        topicCovered: input.topicCovered,
        status: input.status,
        remarks: input.remarks,
      },
    });
  }

  async deleteLecture(tenantId: string, id: string) {
    await this.prisma.lectureLog.deleteMany({ where: { id, tenantId } });
    return { deleted: true };
  }

  createComplaint(input: {
    tenantId: string;
    schoolId: string;
    studentId: string;
    reportedByUserId: string;
    category: 'DISCIPLINE' | 'ACADEMIC' | 'ATTENDANCE' | 'OTHER';
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    description: string;
  }) {
    return this.prisma.studentComplaint.create({ data: input });
  }

  listComplaints(tenantId: string, studentId?: string) {
    return this.prisma.studentComplaint.findMany({
      where: { tenantId, ...(studentId ? { studentId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveComplaint(tenantId: string, id: string, resolutionNotes?: string) {
    const existing = await this.prisma.studentComplaint.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException({ code: 'COMPLAINT_NOT_FOUND', message: 'Complaint not found' });
    }
    return this.prisma.studentComplaint.update({
      where: { id: existing.id },
      data: { status: 'RESOLVED', resolutionNotes },
    });
  }
}
