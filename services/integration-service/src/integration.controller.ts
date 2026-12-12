import { Body, Controller, ForbiddenException, Get, Headers, Post } from '@nestjs/common';
import { verifyRazorpaySignature } from './adapters/razorpay/razorpay-signature.util.js';
import { PrismaService } from './database/prisma.service.js';

@Controller()
export class IntegrationController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'integration-service',
      providers: ['razorpay', 'msg91'],
      timestamp: new Date().toISOString(),
    };
  }

  @Post('integrations/webhooks/razorpay')
  async handleRazorpayWebhook(
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Headers('x-razorpay-event-id') eventId: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    const rawBody = JSON.stringify(body ?? {});
    const isVerified = verifyRazorpaySignature({
      rawBody,
      signature: signature ?? '',
    });

    await this.prisma.webhookLog.upsert({
      where: {
        provider_eventId: {
          provider: 'RAZORPAY',
          eventId: eventId ?? `evt-${Date.now()}`,
        },
      },
      update: { isVerified },
      create: {
        provider: 'RAZORPAY',
        eventId: eventId ?? `evt-${Date.now()}`,
        isVerified,
        payload: body as object,
      },
    });

    if (!isVerified) {
      throw new ForbiddenException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Razorpay webhook signature verification failed',
      });
    }

    return { received: true, verified: true };
  }
}
