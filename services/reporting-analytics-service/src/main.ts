import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'reporting-analytics-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.REPORTING_ANALYTICS_SERVICE_PORT ?? 4015);
  await app.listen(port);
  logger.info({ port }, 'reporting-analytics-service listening');
}
void bootstrap();
