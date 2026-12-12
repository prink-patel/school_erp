import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'notification-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.NOTIFICATION_SERVICE_PORT ?? 4011);
  await app.listen(port);
  logger.info({ port }, 'notification-service listening');
}

void bootstrap();
