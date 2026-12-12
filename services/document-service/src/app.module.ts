import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { DocumentsController } from './modules/documents/documents.controller.js';
import { DocumentsService } from './modules/documents/documents.service.js';

@Module({
  controllers: [HealthController, DocumentsController],
  providers: [PrismaService, DocumentsService],
})
export class AppModule {}
