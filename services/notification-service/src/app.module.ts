import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { NotificationController } from './notification.controller.js';

@Module({
  controllers: [NotificationController],
  providers: [PrismaService],
})
export class AppModule {}
