import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'document-service',
      storageDriver: 'local-contabo',
      timestamp: new Date().toISOString(),
    };
  }
}
