import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HrController } from './hr.controller.js';

@Module({ controllers: [HrController], providers: [PrismaService] })
export class AppModule {}
