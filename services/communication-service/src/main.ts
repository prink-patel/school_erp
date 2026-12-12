import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'communication-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.COMMUNICATION_SERVICE_PORT ?? 4010);
  await app.listen(port);
  logger.info({ port }, 'communication-service listening');
}

void bootstrap();
