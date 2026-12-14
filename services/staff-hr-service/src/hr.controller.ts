import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from './database/prisma.service.js';

const createEmployeeSchema = z.object({
  schoolId: z.string().min(1),
  employeeCode: z.string().trim().min(2).max(30),
  fullName: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(80),
  department: z.string().trim().min(2).max(80),
  joiningDate: z.coerce.date(),
});

@Controller()
export class HrController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'staff-hr-service', timestamp: new Date().toISOString() };
  }

  @Post('hr/employees')
  createEmployee(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createEmployeeSchema.parse(body);
    return this.prisma.employee.create({ data: { tenantId, ...parsed } });
  }

  @Get('hr/employees')
  listEmployees(@Headers('x-tenant-id') tenantId: string, @Query('schoolId') schoolId?: string) {
    return this.prisma.employee.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      include: { salary: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Patch('hr/employees/:id')
  async updateEmployee(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { fullName?: string; designation?: string; department?: string },
  ) {
    await this.prisma.employee.updateMany({ where: { id, tenantId }, data: body });
    return { updated: true, id };
  }

  @Delete('hr/employees/:id')
  async deleteEmployee(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    await this.prisma.employee.deleteMany({ where: { id, tenantId } });
    return { deleted: true, id };
  }
}
