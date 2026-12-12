import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { FinanceController } from './modules/finance/finance.controller.js';
import { FinanceService } from './modules/finance/finance.service.js';

@Module({
  controllers: [HealthController, FinanceController],
  providers: [PrismaService, FinanceService],
})
export class AppModule {}
