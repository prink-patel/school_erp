import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'academic-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.ACADEMIC_SERVICE_PORT ?? 4004);
  await app.listen(port);
  logger.info({ port }, 'academic-service listening');
}

void bootstrap();
