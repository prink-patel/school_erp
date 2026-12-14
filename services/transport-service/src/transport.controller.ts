import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from './database/prisma.service.js';

const createVehicleSchema = z.object({
  schoolId: z.string().min(1),
  registrationNumber: z.string().trim().min(4).max(30),
  capacity: z.number().int().min(5).max(100),
  gpsDeviceId: z.string().optional(),
});

@Controller()
export class TransportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'transport-service', timestamp: new Date().toISOString() };
  }

  @Post('transport/vehicles')
  createVehicle(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createVehicleSchema.parse(body);
    return this.prisma.vehicle.create({ data: { tenantId, ...parsed } });
  }

  @Get('transport/vehicles')
  listVehicles(@Headers('x-tenant-id') tenantId: string, @Query('schoolId') schoolId?: string) {
    return this.prisma.vehicle.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      include: { routes: true },
    });
  }

  @Patch('transport/vehicles/:id')
  async updateVehicle(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { registrationNumber?: string; capacity?: number; gpsDeviceId?: string },
  ) {
    await this.prisma.vehicle.updateMany({ where: { id, tenantId }, data: body });
    return { updated: true, id };
  }

  @Delete('transport/vehicles/:id')
  async deleteVehicle(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    await this.prisma.vehicle.deleteMany({ where: { id, tenantId } });
    return { deleted: true, id };
  }
}
