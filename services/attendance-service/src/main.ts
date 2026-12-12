import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'attendance-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.ATTENDANCE_SERVICE_PORT ?? 4006);
  await app.listen(port);
  logger.info({ port }, 'attendance-service listening');
}

void bootstrap();
