import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { TenantsService } from '../application/tenants.service.js';

const createSchoolSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(20).regex(/^[A-Z0-9_-]+$/),
  primaryBoard: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']),
  affiliationNo: z.string().trim().max(50).optional(),
});

const createCampusSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(20).regex(/^[A-Z0-9_-]+$/),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  isMain: z.boolean().optional(),
});

@Controller('schools')
export class SchoolsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  createSchool(
    @Headers('x-tenant-id') tenantId: string,
    @Body(new ZodValidationPipe(createSchoolSchema)) body: z.infer<typeof createSchoolSchema>,
  ) {
    return this.tenantsService.createSchool({
      tenantId,
      name: body.name,
      code: body.code,
      primaryBoard: body.primaryBoard as BoardType,
      affiliationNo: body.affiliationNo,
    });
  }

  @Get()
  listSchools(@Headers('x-tenant-id') tenantId: string) {
    return this.tenantsService.listSchools(tenantId);
  }

  @Patch(':id')
  updateSchool(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; primaryBoard?: BoardType; affiliationNo?: string },
  ) {
    return this.tenantsService.updateSchool(tenantId, id, body);
  }

  @Delete(':id')
  deleteSchool(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.tenantsService.deleteSchool(tenantId, id);
  }

  @Post(':schoolId/campuses')
  createCampus(
    @Headers('x-tenant-id') tenantId: string,
    @Param('schoolId') schoolId: string,
    @Body(new ZodValidationPipe(createCampusSchema)) body: z.infer<typeof createCampusSchema>,
  ) {
    return this.tenantsService.createCampus({
      tenantId,
      schoolId,
      name: body.name,
      code: body.code,
      city: body.city,
      state: body.state,
      isMain: body.isMain,
    });
  }
}
