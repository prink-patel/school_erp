import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { createServiceLogger } from '@shivvilon/logger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = createServiceLogger({ serviceName: 'library-inventory-service' });
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.LIBRARY_INVENTORY_SERVICE_PORT ?? 4014);
  await app.listen(port);
  logger.info({ port }, 'library-inventory-service listening');
}
void bootstrap();
