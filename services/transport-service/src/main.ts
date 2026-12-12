import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'transport-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.TRANSPORT_SERVICE_PORT ?? 4013);
  await app.listen(port);
  logger.info({ port }, 'transport-service listening');
}
void bootstrap();
