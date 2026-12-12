import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { ReportingController } from './reporting.controller.js';

@Module({ controllers: [ReportingController], providers: [PrismaService] })
export class AppModule {}
