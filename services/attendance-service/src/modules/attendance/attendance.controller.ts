import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { AttendanceService } from './attendance.service.js';

const bulkAttendanceSchema = z.object({
  schoolId: z.string().min(1),
  sectionId: z.string().min(1),
  date: z.coerce.date(),
  mode: z.enum(['DAILY', 'PERIOD']).default('DAILY'),
  periodNumber: z.number().int().min(1).max(12).optional(),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'EXCUSED']),
        remarks: z.string().max(200).optional(),
      }),
    )
    .min(1),
});

const createLeaveSchema = z.object({
  schoolId: z.string().min(1),
  applicantType: z.enum(['STUDENT', 'STAFF']),
  applicantId: z.string().min(1),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  reason: z.string().trim().min(3).max(500),
});

const reviewLeaveSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
});

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('student/bulk')
  markBulk(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Body() body: unknown,
  ) {
    const parsed = bulkAttendanceSchema.parse(body);
    return this.attendanceService.markBulkStudentAttendance({
      tenantId,
      markedBy: userId ?? 'system',
      correlationId,
      ...parsed,
    });
  }

  @Get('student')
  getSection(
    @Headers('x-tenant-id') tenantId: string,
    @Query('sectionId') sectionId: string,
    @Query('date') date: string,
  ) {
    return this.attendanceService.getSectionAttendance(
      tenantId,
      sectionId,
      date ? new Date(date) : new Date(),
    );
  }

  @Post('leaves')
  createLeave(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createLeaveSchema.parse(body);
    return this.attendanceService.createLeaveRequest({ tenantId, ...parsed });
  }

  @Get('leaves')
  listLeaves(
    @Headers('x-tenant-id') tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.attendanceService.listLeaveRequests(tenantId, status);
  }

  @Patch('leaves/:id/review')
  reviewLeave(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = reviewLeaveSchema.parse(body);
    return this.attendanceService.reviewLeaveRequest(
      tenantId,
      id,
      parsed.decision,
      userId ?? 'system',
    );
  }
}
