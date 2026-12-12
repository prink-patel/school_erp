import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { ExamsController } from './modules/exams/exams.controller.js';
import { ExamsService } from './modules/exams/exams.service.js';

@Module({
  controllers: [HealthController, ExamsController],
  providers: [PrismaService, ExamsService],
})
export class AppModule {}
