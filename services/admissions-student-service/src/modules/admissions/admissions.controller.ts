import { Body, Controller, Delete, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { indianPhoneSchema } from '@shivvilon/validation';
import { z } from 'zod';
import { AdmissionsService } from './admissions.service.js';

const createEnquirySchema = z.object({
  schoolId: z.string().min(1),
  campusId: z.string().optional(),
  studentName: z.string().trim().min(2).max(120),
  targetClassId: z.string().min(1),
  guardianName: z.string().trim().min(2).max(120),
  guardianPhone: indianPhoneSchema,
  guardianEmail: z.string().email().optional(),
  source: z.enum(['WALK_IN', 'WEB', 'REFERRAL']).optional(),
  notes: z.string().max(500).optional(),
});

const submitApplicationSchema = z.object({
  schoolId: z.string().min(1),
  campusId: z.string().optional(),
  enquiryId: z.string().optional(),
  academicYearId: z.string().min(1),
  targetClassId: z.string().min(1),
  studentFullName: z.string().trim().min(2).max(120),
  dateOfBirth: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  guardianName: z.string().trim().min(2).max(120),
  guardianRelation: z.enum(['FATHER', 'MOTHER', 'GUARDIAN']).optional(),
  guardianPhone: indianPhoneSchema,
  guardianEmail: z.string().email().optional(),
});

@Controller('admissions')
export class AdmissionsController {
  constructor(private readonly admissionsService: AdmissionsService) {}

  @Post('enquiries')
  createEnquiry(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createEnquirySchema.parse(body);
    return this.admissionsService.createEnquiry({ tenantId, ...parsed });
  }

  @Get('enquiries')
  listEnquiries(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.admissionsService.listEnquiries(tenantId, schoolId);
  }

  @Delete('enquiries/:id')
  deleteEnquiry(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.admissionsService.deleteEnquiry(tenantId, id);
  }

  @Post('applications')
  submitApplication(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = submitApplicationSchema.parse(body);
    return this.admissionsService.submitApplication({ tenantId, ...parsed });
  }

  @Get('applications')
  listApplications(
    @Headers('x-tenant-id') tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.admissionsService.listApplications(tenantId, status);
  }

  @Post('applications/:id/approve')
  approveApplication(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Param('id') applicationId: string,
    @Body() body: { schoolCode?: string; sectionId?: string },
  ) {
    return this.admissionsService.approveApplication({
      tenantId,
      applicationId,
      schoolCode: body?.schoolCode,
      sectionId: body?.sectionId,
      correlationId,
    });
  }
}
