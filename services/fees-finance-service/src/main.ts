import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'fees-finance-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.FEES_FINANCE_SERVICE_PORT ?? 4007);
  await app.listen(port);
  logger.info({ port }, 'fees-finance-service listening');
}

void bootstrap();
