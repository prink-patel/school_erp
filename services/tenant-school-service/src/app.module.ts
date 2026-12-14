import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { ParametersService } from './modules/tenants/application/parameters.service.js';
import { TenantsService } from './modules/tenants/application/tenants.service.js';
import { ParametersController } from './modules/tenants/presentation/parameters.controller.js';
import { SchoolsController } from './modules/tenants/presentation/schools.controller.js';
import { TenantsController } from './modules/tenants/presentation/tenants.controller.js';

@Module({
  controllers: [HealthController, ParametersController, TenantsController, SchoolsController],
  providers: [PrismaService, TenantsService, ParametersService],
})
export class AppModule {}
