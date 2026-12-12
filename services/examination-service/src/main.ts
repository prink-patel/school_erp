import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'examination-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.EXAMINATION_SERVICE_PORT ?? 4009);
  await app.listen(port);
  logger.info({ port }, 'examination-service listening');
}

void bootstrap();
