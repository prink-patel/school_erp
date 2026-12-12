import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { IntegrationController } from './integration.controller.js';

@Module({
  controllers: [IntegrationController],
  providers: [PrismaService],
})
export class AppModule {}
