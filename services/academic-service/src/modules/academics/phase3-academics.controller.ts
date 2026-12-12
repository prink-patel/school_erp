import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { z } from 'zod';
import { CurriculumTimetableService } from './curriculum-timetable.service.js';
import { HomeworkService } from './homework.service.js';

const createSubjectSchema = z.object({
  schoolId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  category: z.enum(['CORE', 'ELECTIVE', 'PRACTICAL', 'CO_SCHOLASTIC']).optional(),
  boardType: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']).optional(),
});

const createTimetableSlotSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  sectionId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherUserId: z.string().min(1),
  dayOfWeek: z.number().int().min(1).max(7),
  periodNumber: z.number().int().min(1).max(12),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  room: z.string().max(40).optional(),
});

const createHomeworkSchema = z.object({
  schoolId: z.string().min(1),
  sectionId: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().min(2).max(2000),
  dueDate: z.coerce.date(),
});

@Controller('academics')
export class Phase3AcademicsController {
  constructor(
    private readonly curriculumService: CurriculumTimetableService,
    private readonly homeworkService: HomeworkService,
  ) {}

  @Post('subjects')
  createSubject(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createSubjectSchema.parse(body);
    return this.curriculumService.createSubject({
      tenantId,
      ...parsed,
      boardType: parsed.boardType as BoardType | undefined,
    });
  }

  @Get('subjects')
  listSubjects(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.curriculumService.listSubjects(tenantId, schoolId);
  }

  @Patch('subjects/:id')
  updateSubject(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; category?: string },
  ) {
    return this.curriculumService.updateSubject(tenantId, id, body);
  }

  @Delete('subjects/:id')
  deleteSubject(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.curriculumService.deleteSubject(tenantId, id);
  }

  @Post('timetable')
  createTimetableSlot(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createTimetableSlotSchema.parse(body);
    return this.curriculumService.createTimetableSlot({ tenantId, ...parsed });
  }

  @Get('timetable/:sectionId')
  listTimetable(
    @Headers('x-tenant-id') tenantId: string,
    @Param('sectionId') sectionId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    return this.curriculumService.listTimetable(tenantId, sectionId, academicYearId);
  }

  @Post('homework')
  createHomework(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Body() body: unknown,
  ) {
    const parsed = createHomeworkSchema.parse(body);
    return this.homeworkService.createHomework({
      tenantId,
      teacherId: userId ?? 'system',
      ...parsed,
    });
  }

  @Get('homework')
  listHomework(
    @Headers('x-tenant-id') tenantId: string,
    @Query('sectionId') sectionId?: string,
  ) {
    return this.homeworkService.listHomework(tenantId, sectionId);
  }
}
