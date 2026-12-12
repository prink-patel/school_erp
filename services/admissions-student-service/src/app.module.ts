import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { AdmissionsController } from './modules/admissions/admissions.controller.js';
import { AdmissionsService } from './modules/admissions/admissions.service.js';
import { StudentsController } from './modules/students/students.controller.js';
import { StudentsService } from './modules/students/students.service.js';

@Module({
  controllers: [HealthController, AdmissionsController, StudentsController],
  providers: [PrismaService, AdmissionsService, StudentsService],
})
export class AppModule {}
