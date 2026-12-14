import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { z } from 'zod';
import { AcademicsService } from './academics.service.js';

const createYearSchema = z.object({
  schoolId: z.string().min(1),
  name: z.string().trim().min(4).max(30),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isCurrent: z.boolean().optional(),
});

const createClassSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  sortOrder: z.number().int().min(1).optional(),
  boardType: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']).optional(),
});

const createSectionSchema = z.object({
  schoolId: z.string().min(1),
  name: z.string().trim().min(1).max(20),
  classNumber: z.string().trim().max(30).optional(),
  capacity: z.number().int().min(1).max(200).optional(),
});

@Controller('academics')
export class AcademicsController {
  constructor(private readonly academicsService: AcademicsService) {}

  @Post('years')
  createYear(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createYearSchema.parse(body);
    return this.academicsService.createAcademicYear({ tenantId, ...parsed });
  }

  @Get('years')
  listYears(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.academicsService.listAcademicYears(tenantId, schoolId);
  }

  @Patch('years/:id')
  updateYear(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; isCurrent?: boolean },
  ) {
    return this.academicsService.updateAcademicYear(tenantId, id, body);
  }

  @Delete('years/:id')
  deleteYear(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.academicsService.deleteAcademicYear(tenantId, id);
  }

  @Post('classes')
  createClass(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createClassSchema.parse(body);
    return this.academicsService.createClass({
      tenantId,
      ...parsed,
      boardType: parsed.boardType as BoardType | undefined,
    });
  }

  @Get('classes')
  listClasses(
    @Headers('x-tenant-id') tenantId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    return this.academicsService.listClasses(tenantId, academicYearId);
  }

  @Patch('classes/:id')
  updateClass(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; sortOrder?: number },
  ) {
    return this.academicsService.updateClass(tenantId, id, body);
  }

  @Delete('classes/:id')
  deleteClass(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.academicsService.deleteClass(tenantId, id);
  }

  @Post('classes/:classId/sections')
  createSection(
    @Headers('x-tenant-id') tenantId: string,
    @Param('classId') classId: string,
    @Body() body: unknown,
  ) {
    const parsed = createSectionSchema.parse(body);
    return this.academicsService.createSection({ tenantId, classId, ...parsed });
  }

  @Patch('sections/:id')
  updateSection(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; classNumber?: string; capacity?: number },
  ) {
    return this.academicsService.updateSection(tenantId, id, body);
  }

  @Delete('sections/:id')
  deleteSection(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.academicsService.deleteSection(tenantId, id);
  }
}
