import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { z } from 'zod';
import { CurriculumTimetableService } from './curriculum-timetable.service.js';
import { HomeworkService } from './homework.service.js';
import { LectureComplaintService } from './lecture-complaint.service.js';
import { TeacherTaskService } from './teacher-task.service.js';

const createSubjectSchema = z.object({
  schoolId: z.string().min(1),
  classId: z.string().optional(),
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  category: z.enum(['CORE', 'ELECTIVE', 'PRACTICAL', 'CO_SCHOLASTIC']).optional(),
  boardType: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']).optional(),
});

const allocateTeacherSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  teacherUserId: z.string().min(1),
  classId: z.string().min(1),
  sectionId: z.string().min(1),
  subjectId: z.string().min(1),
});

const createTimetableSlotSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  sectionId: z.string().min(1),
  subjectId: z.string().min(1),
  teacherUserId: z.string().min(1),
  scheduleMode: z.enum(['STATIC', 'DYNAMIC', 'HYBRID']).optional(),
  effectiveDate: z.coerce.date().optional(),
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

const createTaskSchema = z.object({
  schoolId: z.string().min(1),
  teacherUserId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  description: z.string().max(2000).optional(),
  issueType: z.enum(['TASK', 'LECTURE_PREP', 'EXAM_DUTY', 'ADMIN', 'EVENT']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  status: z.enum(['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']).optional(),
  taskType: z.enum(['FIXED', 'DYNAMIC']).default('FIXED'),
  storyPoints: z.number().int().min(1).max(21).optional(),
  sprintName: z.string().max(100).optional(),
  labels: z.array(z.string().max(40)).optional(),
  subtasks: z.array(z.object({ id: z.string(), title: z.string(), done: z.boolean() })).optional(),
  dueDate: z.coerce.date(),
});

const reportTaskProgressSchema = z.object({
  completionPercent: z.number().int().min(0).max(100),
  progressNotes: z.string().max(500).optional(),
});

const createLectureSchema = z.object({
  schoolId: z.string().min(1),
  teacherUserId: z.string().min(1),
  classId: z.string().min(1),
  sectionId: z.string().optional(),
  subjectId: z.string().min(1),
  lectureDate: z.coerce.date(),
  periodNumber: z.number().int().min(1).max(12).optional(),
  topicPlanned: z.string().trim().min(2).max(200),
});

const logLectureSchema = z.object({
  topicCovered: z.string().trim().min(2).max(500),
  status: z.enum(['COMPLETED', 'RESCHEDULED']).default('COMPLETED'),
  remarks: z.string().max(500).optional(),
});

const createComplaintSchema = z.object({
  schoolId: z.string().min(1),
  studentId: z.string().min(1),
  category: z.enum(['DISCIPLINE', 'ACADEMIC', 'ATTENDANCE', 'OTHER']).default('DISCIPLINE'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('LOW'),
  description: z.string().trim().min(3).max(1000),
});

@Controller('academics')
export class Phase3AcademicsController {
  constructor(
    private readonly curriculumService: CurriculumTimetableService,
    private readonly homeworkService: HomeworkService,
    private readonly taskService: TeacherTaskService,
    private readonly lectureComplaintService: LectureComplaintService,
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
    @Query('classId') classId?: string,
  ) {
    return this.curriculumService.listSubjects(tenantId, schoolId, classId);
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

  @Post('allocations')
  allocateTeacher(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = allocateTeacherSchema.parse(body);
    return this.curriculumService.allocateTeacher({ tenantId, ...parsed });
  }

  @Get('allocations')
  listAllocations(
    @Headers('x-tenant-id') tenantId: string,
    @Query('teacherUserId') teacherUserId?: string,
  ) {
    return this.curriculumService.listTeacherAllocations(tenantId, teacherUserId);
  }

  @Delete('allocations/:id')
  deleteAllocation(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.curriculumService.deleteTeacherAllocation(tenantId, id);
  }

  @Post('timetable')
  createTimetableSlot(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createTimetableSlotSchema.parse(body);
    return this.curriculumService.createTimetableSlot({ tenantId, ...parsed });
  }

  @Get('timetable')
  listAllTimetable(
    @Headers('x-tenant-id') tenantId: string,
    @Query('sectionId') sectionId?: string,
    @Query('teacherUserId') teacherUserId?: string,
  ) {
    return this.curriculumService.listTimetable(tenantId, sectionId, teacherUserId);
  }

  @Get('timetable/:sectionId')
  listTimetable(
    @Headers('x-tenant-id') tenantId: string,
    @Param('sectionId') sectionId: string,
  ) {
    return this.curriculumService.listTimetable(tenantId, sectionId);
  }

  @Delete('timetable/:id')
  deleteTimetableSlot(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.curriculumService.deleteTimetableSlot(tenantId, id);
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

  @Post('tasks')
  createTask(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Body() body: unknown,
  ) {
    const parsed = createTaskSchema.parse(body);
    return this.taskService.createTask({
      tenantId,
      assignedBy: userId ?? 'system',
      ...parsed,
    });
  }

  @Get('tasks')
  listTasks(
    @Headers('x-tenant-id') tenantId: string,
    @Query('teacherUserId') teacherUserId?: string,
  ) {
    return this.taskService.listTasks(tenantId, teacherUserId);
  }

  @Patch('tasks/:id')
  updateTask(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') taskId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.taskService.updateTask(tenantId, taskId, {
      ...body,
      ...(body.dueDate ? { dueDate: new Date(String(body.dueDate)) } : {}),
    });
  }

  @Patch('tasks/:id/progress')
  reportTaskProgress(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') taskId: string,
    @Body() body: unknown,
  ) {
    const parsed = reportTaskProgressSchema.parse(body);
    return this.taskService.reportProgress({ tenantId, taskId, ...parsed });
  }

  @Delete('tasks/:id')
  deleteTask(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.taskService.deleteTask(tenantId, id);
  }

  @Post('lectures')
  createLecture(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createLectureSchema.parse(body);
    return this.lectureComplaintService.createLecture({ tenantId, ...parsed });
  }

  @Get('lectures')
  listLectures(
    @Headers('x-tenant-id') tenantId: string,
    @Query('teacherUserId') teacherUserId?: string,
    @Query('classId') classId?: string,
  ) {
    return this.lectureComplaintService.listLectures(tenantId, { teacherUserId, classId });
  }

  @Patch('lectures/:id/log')
  logLecture(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') lectureId: string,
    @Body() body: unknown,
  ) {
    const parsed = logLectureSchema.parse(body);
    return this.lectureComplaintService.logLectureCompletion({ tenantId, lectureId, ...parsed });
  }

  @Delete('lectures/:id')
  deleteLecture(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.lectureComplaintService.deleteLecture(tenantId, id);
  }

  @Post('complaints')
  createComplaint(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Body() body: unknown,
  ) {
    const parsed = createComplaintSchema.parse(body);
    return this.lectureComplaintService.createComplaint({
      tenantId,
      reportedByUserId: userId ?? 'system',
      ...parsed,
    });
  }

  @Get('complaints')
  listComplaints(
    @Headers('x-tenant-id') tenantId: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.lectureComplaintService.listComplaints(tenantId, studentId);
  }

  @Patch('complaints/:id/resolve')
  resolveComplaint(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { resolutionNotes?: string },
  ) {
    return this.lectureComplaintService.resolveComplaint(tenantId, id, body?.resolutionNotes);
  }
}
