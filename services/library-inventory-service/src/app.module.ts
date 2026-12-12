import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { OperationsController } from './operations.controller.js';

@Module({ controllers: [OperationsController], providers: [PrismaService] })
export class AppModule {}
