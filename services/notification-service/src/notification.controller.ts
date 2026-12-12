import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { z } from 'zod';
import { buildMsg91FlowPayload } from './adapters/msg91.util.js';
import { PrismaService } from './database/prisma.service.js';

const sendNotificationSchema = z.object({
  channel: z.enum(['MSG91_SMS', 'MSG91_WHATSAPP', 'EMAIL', 'PUSH']),
  recipient: z.string().min(3),
  templateId: z.string().min(1),
  variables: z.record(z.string()).default({}),
});

@Controller()
export class NotificationController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'notification-service',
      smsProvider: 'msg91',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('notifications/send')
  async send(
    @Headers('x-tenant-id') tenantId: string,
    @Body() body: unknown,
  ) {
    const parsed = sendNotificationSchema.parse(body);

    const job = await this.prisma.notificationJob.create({
      data: {
        tenantId,
        channel: parsed.channel,
        recipient: parsed.recipient,
        templateId: parsed.templateId,
        variables: parsed.variables,
        status: 'QUEUED',
      },
    });

    if (parsed.channel === 'MSG91_SMS' && process.env.MSG91_AUTH_KEY) {
      const payload = buildMsg91FlowPayload({
        templateId: parsed.templateId,
        phone: parsed.recipient,
        variables: parsed.variables,
      });
      const res = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authkey: process.env.MSG91_AUTH_KEY,
        },
        body: JSON.stringify(payload),
      });
      return this.prisma.notificationJob.update({
        where: { id: job.id },
        data: { status: res.ok ? 'SENT' : 'FAILED' },
      });
    }

    return job;
  }

  @Get('notifications/logs')
  listLogs(@Headers('x-tenant-id') tenantId: string) {
    return this.prisma.notificationJob.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
