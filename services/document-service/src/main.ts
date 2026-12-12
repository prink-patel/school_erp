import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'document-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.DOCUMENT_SERVICE_PORT ?? 4005);
  await app.listen(port);
  logger.info({ port }, 'document-service listening');
}

void bootstrap();
