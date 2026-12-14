import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import type { BoardType } from '@shivvilon/shared-types';
import { PrismaService } from '../../database/prisma.service.js';
import { evaluateStudentResult } from '../../domain/grading-engine.util.js';

@Injectable()
export class ExamsService {
  constructor(private readonly prisma: PrismaService) {}

  createExam(input: {
    tenantId: string;
    schoolId: string;
    academicYearId: string;
    name: string;
    examType: 'UNIT_TEST' | 'TERM' | 'HALF_YEARLY' | 'ANNUAL';
    boardType?: BoardType;
  }) {
    return this.prisma.exam.create({ data: input });
  }

  listExams(tenantId: string, schoolId?: string) {
    return this.prisma.exam.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      include: { subjects: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteExam(tenantId: string, examId: string) {
    const exam = await this.prisma.exam.findFirst({ where: { id: examId, tenantId } });
    if (!exam) {
      throw new NotFoundException({ code: 'EXAM_NOT_FOUND', message: 'Exam not found' });
    }
    if (exam.status === 'PUBLISHED') {
      throw new BadRequestException({
        code: 'CANNOT_DELETE_PUBLISHED',
        message: 'Published exams are immutable and cannot be deleted',
      });
    }
    await this.prisma.exam.delete({ where: { id: exam.id } });
    return { deleted: true };
  }

  async addExamSubject(input: {
    tenantId: string;
    examId: string;
    classId: string;
    subjectId: string;
    maxMarks: number;
    passingMarks: number;
  }) {
    const exam = await this.prisma.exam.findFirst({
      where: { id: input.examId, tenantId: input.tenantId },
    });
    if (!exam) {
      throw new NotFoundException({ code: 'EXAM_NOT_FOUND', message: 'Exam not found' });
    }
    if (exam.status === 'PUBLISHED') {
      throw new BadRequestException({
        code: 'EXAM_ALREADY_PUBLISHED',
        message: 'Cannot modify a published exam',
      });
    }
    return this.prisma.examSubject.create({ data: input });
  }

  async enterBulkMarks(input: {
    tenantId: string;
    examSubjectId: string;
    enteredBy: string;
    entries: Array<{
      studentId: string;
      theoryMarks?: number;
      practicalMarks?: number;
      internalMarks?: number;
      isAbsent?: boolean;
    }>;
  }) {
    const examSubject = await this.prisma.examSubject.findFirst({
      where: { id: input.examSubjectId, tenantId: input.tenantId },
      include: { exam: true },
    });
    if (!examSubject) {
      throw new NotFoundException({ code: 'EXAM_SUBJECT_NOT_FOUND', message: 'Exam subject not found' });
    }
    if (examSubject.exam.status !== 'DRAFT') {
      throw new BadRequestException({
        code: 'MARKS_LOCKED',
        message: 'Marks can only be entered while exam is in DRAFT status',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      for (const e of input.entries) {
        const theory = e.theoryMarks ?? 0;
        const practical = e.practicalMarks ?? 0;
        const internal = e.internalMarks ?? 0;
        const total = e.isAbsent ? 0 : theory + practical + internal;

        if (total > examSubject.maxMarks) {
          throw new BadRequestException({
            code: 'MARKS_EXCEED_MAX',
            message: `Total marks (${total}) exceed maxMarks (${examSubject.maxMarks})`,
          });
        }

        await tx.markEntry.upsert({
          where: {
            examSubjectId_studentId: {
              examSubjectId: examSubject.id,
              studentId: e.studentId,
            },
          },
          update: {
            theoryMarks: theory,
            practicalMarks: practical,
            internalMarks: internal,
            totalMarks: total,
            isAbsent: e.isAbsent ?? false,
            enteredBy: input.enteredBy,
          },
          create: {
            tenantId: input.tenantId,
            examSubjectId: examSubject.id,
            studentId: e.studentId,
            theoryMarks: theory,
            practicalMarks: practical,
            internalMarks: internal,
            totalMarks: total,
            isAbsent: e.isAbsent ?? false,
            enteredBy: input.enteredBy,
          },
        });
      }
      return { updatedCount: input.entries.length };
    });
  }

  async publishExam(input: {
    tenantId: string;
    examId: string;
    publishedBy: string;
    correlationId: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const exam = await tx.exam.findFirst({
        where: { id: input.examId, tenantId: input.tenantId },
        include: { subjects: { include: { marks: true } } },
      });
      if (!exam) {
        throw new NotFoundException({ code: 'EXAM_NOT_FOUND', message: 'Exam not found' });
      }
      if (exam.status === 'PUBLISHED') {
        throw new BadRequestException({
          code: 'ALREADY_PUBLISHED',
          message: 'Exam results are already published and immutable',
        });
      }

      const byStudent = new Map<
        string,
        Array<{ subjectId: string; obtained: number; maxMarks: number; passingMarks: number }>
      >();

      for (const subj of exam.subjects) {
        for (const mark of subj.marks) {
          const list = byStudent.get(mark.studentId) ?? [];
          list.push({
            subjectId: subj.subjectId,
            obtained: mark.totalMarks,
            maxMarks: subj.maxMarks,
            passingMarks: subj.passingMarks,
          });
          byStudent.set(mark.studentId, list);
        }
      }

      for (const [studentId, subjects] of byStudent.entries()) {
        const evalResult = evaluateStudentResult({
          boardType: exam.boardType as BoardType,
          subjects,
        });

        await tx.publishedResult.upsert({
          where: { examId_studentId: { examId: exam.id, studentId } },
          update: {},
          create: {
            tenantId: input.tenantId,
            examId: exam.id,
            studentId,
            totalObtained: evalResult.totalObtained,
            totalMax: evalResult.totalMax,
            percentage: evalResult.percentage,
            overallGrade: evalResult.overallGrade,
            resultStatus: evalResult.resultStatus,
            snapshotJson: subjects as unknown as object,
          },
        });
      }

      const publishedExam = await tx.exam.update({
        where: { id: exam.id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedBy: input.publishedBy,
        },
      });

      const envelope = createEventEnvelope({
        eventType: 'exam.published.v1',
        producer: 'examination-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: exam.schoolId,
        payload: {
          examId: exam.id,
          name: exam.name,
          studentCount: byStudent.size,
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

      return publishedExam;
    });
  }

  getStudentReportCard(tenantId: string, examId: string, studentId: string) {
    return this.prisma.publishedResult.findFirst({
      where: { tenantId, examId, studentId },
    });
  }

  getAllStudentResults(tenantId: string, studentId: string) {
    return this.prisma.publishedResult.findMany({
      where: { tenantId, studentId },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async updateExam(
    tenantId: string,
    examId: string,
    data: { name?: string; examType?: string; academicYearId?: string },
  ) {
    await this.prisma.exam.updateMany({ where: { id: examId, tenantId }, data });
    return { updated: true, id: examId };
  }
}
