import { Injectable } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import { PrismaService } from './database/prisma.service.js';

@Injectable()
export class CommunicationService {
  constructor(private readonly prisma: PrismaService) {}

  async publishNotice(input: {
    tenantId: string;
    schoolId: string;
    title: string;
    body: string;
    targetScope?: 'SCHOOL' | 'CLASS' | 'SECTION';
    targetId?: string;
    publishedBy: string;
    correlationId: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const notice = await tx.notice.create({
        data: {
          tenantId: input.tenantId,
          schoolId: input.schoolId,
          title: input.title,
          body: input.body,
          targetScope: input.targetScope ?? 'SCHOOL',
          targetId: input.targetId,
          publishedBy: input.publishedBy,
        },
      });

      const envelope = createEventEnvelope({
        eventType: 'notice.published.v1',
        producer: 'communication-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        payload: {
          noticeId: notice.id,
          title: notice.title,
          targetScope: notice.targetScope,
          targetId: notice.targetId,
        },
      });

      await tx.outboxEvent.create({
        data: {
          id: envelope.eventId,
          eventType: envelope.eventType,
          tenantId: input.tenantId,
          payload: envelope as unknown as object,
        },
      });

      return notice;
    });
  }

  listNotices(tenantId: string, schoolId?: string) {
    return this.prisma.notice.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { publishedAt: 'desc' },
    });
  }

  listCalendar(tenantId: string, schoolId?: string) {
    return this.prisma.calendarEvent.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { startDate: 'asc' },
    });
  }
}
