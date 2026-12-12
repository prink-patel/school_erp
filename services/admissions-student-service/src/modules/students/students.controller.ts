import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { paginationQuerySchema } from '@shivvilon/validation';
import { z } from 'zod';
import { StudentsService } from './students.service.js';

const withdrawSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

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
}
