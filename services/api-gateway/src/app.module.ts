import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { GatewayProxyController } from './proxy/gateway-proxy.controller.js';

@Module({
  controllers: [HealthController, GatewayProxyController],
})
export class AppModule {}
