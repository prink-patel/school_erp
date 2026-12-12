import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CommunicationService } from './communication.service.js';

const createNoticeSchema = z.object({
  schoolId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(2).max(4000),
  targetScope: z.enum(['SCHOOL', 'CLASS', 'SECTION']).optional(),
  targetId: z.string().optional(),
});

@Controller()
export class CommunicationController {
  constructor(private readonly communicationService: CommunicationService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'communication-service',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('communications/notices')
  publishNotice(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Body() body: unknown,
  ) {
    const parsed = createNoticeSchema.parse(body);
    return this.communicationService.publishNotice({
      tenantId,
      publishedBy: userId ?? 'system',
      correlationId,
      ...parsed,
    });
  }

  @Get('communications/notices')
  listNotices(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.communicationService.listNotices(tenantId, schoolId);
  }

  @Get('communications/calendar')
  listCalendar(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.communicationService.listCalendar(tenantId, schoolId);
  }
}
