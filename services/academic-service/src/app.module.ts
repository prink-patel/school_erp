import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { AcademicsController } from './modules/academics/academics.controller.js';
import { AcademicsService } from './modules/academics/academics.service.js';

@Module({
  controllers: [HealthController, AcademicsController],
  providers: [PrismaService, AcademicsService],
})
export class AppModule {}
