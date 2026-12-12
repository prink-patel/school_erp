import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { TransportController } from './transport.controller.js';

@Module({ controllers: [TransportController], providers: [PrismaService] })
export class AppModule {}
