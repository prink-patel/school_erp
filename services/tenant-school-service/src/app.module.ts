import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { TenantsService } from './modules/tenants/application/tenants.service.js';
import { SchoolsController } from './modules/tenants/presentation/schools.controller.js';
import { TenantsController } from './modules/tenants/presentation/tenants.controller.js';

@Module({
  controllers: [HealthController, TenantsController, SchoolsController],
  providers: [PrismaService, TenantsService],
})
export class AppModule {}
