import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { z } from 'zod';
import { ExamsService } from './exams.service.js';

const createExamSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  examType: z.enum(['UNIT_TEST', 'TERM', 'HALF_YEARLY', 'ANNUAL']),
  boardType: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']).optional(),
});

const addSubjectSchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  maxMarks: z.number().int().min(1).max(500),
  passingMarks: z.number().int().min(0).max(500),
});

const bulkMarksSchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        theoryMarks: z.number().int().min(0).optional(),
        practicalMarks: z.number().int().min(0).optional(),
        internalMarks: z.number().int().min(0).optional(),
        isAbsent: z.boolean().optional(),
      }),
    )
    .min(1),
});

@Controller('exams')
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Post()
  create(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createExamSchema.parse(body);
    return this.examsService.createExam({
      tenantId,
      ...parsed,
      boardType: parsed.boardType as BoardType | undefined,
    });
  }

  @Get()
  list(@Headers('x-tenant-id') tenantId: string, @Query('schoolId') schoolId?: string) {
    return this.examsService.listExams(tenantId, schoolId);
  }

  @Patch(':examId')
  updateExam(
    @Headers('x-tenant-id') tenantId: string,
    @Param('examId') examId: string,
    @Body() body: { name?: string; examType?: string; academicYearId?: string },
  ) {
    return this.examsService.updateExam(tenantId, examId, body);
  }

  @Delete(':examId')
  deleteExam(@Headers('x-tenant-id') tenantId: string, @Param('examId') examId: string) {
    return this.examsService.deleteExam(tenantId, examId);
  }

  @Post(':examId/subjects')
  addSubject(
    @Headers('x-tenant-id') tenantId: string,
    @Param('examId') examId: string,
    @Body() body: unknown,
  ) {
    const parsed = addSubjectSchema.parse(body);
    return this.examsService.addExamSubject({ tenantId, examId, ...parsed });
  }

  @Post('subjects/:examSubjectId/marks/bulk')
  enterMarks(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Param('examSubjectId') examSubjectId: string,
    @Body() body: unknown,
  ) {
    const parsed = bulkMarksSchema.parse(body);
    return this.examsService.enterBulkMarks({
      tenantId,
      examSubjectId,
      enteredBy: userId ?? 'system',
      entries: parsed.entries,
    });
  }

  @Post(':examId/publish')
  publish(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Param('examId') examId: string,
  ) {
    return this.examsService.publishExam({
      tenantId,
      examId,
      publishedBy: userId ?? 'system',
      correlationId,
    });
  }

  @Get(':examId/report-card/:studentId')
  reportCard(
    @Headers('x-tenant-id') tenantId: string,
    @Param('examId') examId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.examsService.getStudentReportCard(tenantId, examId, studentId);
  }

  @Get('student/:studentId/results')
  studentResults(
    @Headers('x-tenant-id') tenantId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.examsService.getAllStudentResults(tenantId, studentId);
  }
}
