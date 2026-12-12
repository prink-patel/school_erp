import { Module } from '@nestjs/common';
import { CommunicationController } from './communication.controller.js';
import { CommunicationService } from './communication.service.js';
import { PrismaService } from './database/prisma.service.js';

@Module({
  controllers: [CommunicationController],
  providers: [PrismaService, CommunicationService],
})
export class AppModule {}
