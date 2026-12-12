import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { AuthService } from './modules/auth/application/auth.service.js';
import { TokenService } from './modules/auth/domain/token.service.js';
import { AuthController } from './modules/auth/presentation/auth.controller.js';
import { UsersService } from './modules/users/application/users.service.js';
import { UsersController } from './modules/users/presentation/users.controller.js';

@Module({
  controllers: [HealthController, AuthController, UsersController],
  providers: [PrismaService, TokenService, AuthService, UsersService],
})
export class AppModule {}
