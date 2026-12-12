import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'identity-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.IDENTITY_SERVICE_PORT ?? 4001);
  await app.listen(port);
  logger.info({ port }, 'identity-service listening');
}

void bootstrap();
