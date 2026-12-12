import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'staff-hr-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.STAFF_HR_SERVICE_PORT ?? 4012);
  await app.listen(port);
  logger.info({ port }, 'staff-hr-service listening');
}
void bootstrap();
