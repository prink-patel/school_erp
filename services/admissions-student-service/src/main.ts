import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'admissions-student-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.ADMISSIONS_STUDENT_SERVICE_PORT ?? 4003);
  await app.listen(port);
  logger.info({ port }, 'admissions-student-service listening');
}

void bootstrap();
