import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class HomeworkService {
  constructor(private readonly prisma: PrismaService) {}

  createLessonPlan(input: {
    tenantId: string;
    schoolId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
    title: string;
    objectives: string;
    plannedDate: Date;
  }) {
    return this.prisma.lessonPlan.create({ data: input });
  }

  listLessonPlans(tenantId: string, sectionId?: string) {
    return this.prisma.lessonPlan.findMany({
      where: { tenantId, ...(sectionId ? { sectionId } : {}) },
      orderBy: { plannedDate: 'desc' },
    });
  }

  createHomework(input: {
    tenantId: string;
    schoolId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
    title: string;
    description: string;
    dueDate: Date;
  }) {
    return this.prisma.homework.create({ data: input });
  }

  listHomework(tenantId: string, sectionId?: string) {
    return this.prisma.homework.findMany({
      where: { tenantId, ...(sectionId ? { sectionId } : {}) },
      orderBy: { dueDate: 'asc' },
    });
  }

  submitHomework(input: {
    tenantId: string;
    homeworkId: string;
    studentId: string;
    notes?: string;
    documentId?: string;
  }) {
    return this.prisma.homeworkSubmission.upsert({
      where: {
        homeworkId_studentId: {
          homeworkId: input.homeworkId,
          studentId: input.studentId,
        },
      },
      update: {
        notes: input.notes,
        documentId: input.documentId,
        submittedAt: new Date(),
      },
      create: input,
    });
  }
}
