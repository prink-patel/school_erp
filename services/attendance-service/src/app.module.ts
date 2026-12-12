import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { AttendanceController } from './modules/attendance/attendance.controller.js';
import { AttendanceService } from './modules/attendance/attendance.service.js';

@Module({
  controllers: [HealthController, AttendanceController],
  providers: [PrismaService, AttendanceService],
})
export class AppModule {}
