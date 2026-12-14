import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { indianPhoneSchema, paginationQuerySchema } from '@shivvilon/validation';
import { z } from 'zod';
import { StudentsService } from './students.service.js';

const createDirectStudentSchema = z.object({
  schoolId: z.string().min(1),
  campusId: z.string().optional(),
  academicYearId: z.string().min(1),
  currentClassId: z.string().min(1),
  currentSectionId: z.string().optional(),
  fullName: z.string().trim().min(2).max(120),
  dateOfBirth: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  guardianName: z.string().trim().min(2).max(120),
  guardianRelation: z.enum(['FATHER', 'MOTHER', 'GUARDIAN']).default('FATHER'),
  guardianPhone: indianPhoneSchema,
  guardianEmail: z.string().email().optional(),
  schoolCode: z.string().optional(),
});

const withdrawSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post('direct')
  createDirect(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Body() body: unknown,
  ) {
    const parsed = createDirectStudentSchema.parse(body);
    return this.studentsService.createDirectStudent({
      tenantId,
      correlationId,
      ...parsed,
    });
  }

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Query() query: Record<string, unknown>,
  ) {
    const parsed = paginationQuerySchema.parse(query);
    return this.studentsService.listStudents(
      tenantId,
      parsed.page,
      parsed.limit,
      typeof query.status === 'string' ? query.status : undefined,
    );
  }

  @Get(':id')
  getOne(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.studentsService.getStudent(tenantId, id);
  }

  @Post(':id/withdraw-tc')
  withdraw(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = withdrawSchema.parse(body);
    return this.studentsService.withdrawAndIssueTc({
      tenantId,
      studentId: id,
      reason: parsed.reason,
      issuedBy: userId ?? 'system',
    });
  }

  @Patch(':id')
  updateStudent(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { fullName?: string; currentClassId?: string; currentSectionId?: string; status?: string },
  ) {
    return this.studentsService.updateStudent(tenantId, id, body);
  }

  @Delete(':id')
  deleteStudent(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.studentsService.deleteStudent(tenantId, id);
  }
}
