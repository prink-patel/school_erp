import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'integration-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.INTEGRATION_SERVICE_PORT ?? 4008);
  await app.listen(port);
  logger.info({ port }, 'integration-service listening');
}

void bootstrap();
