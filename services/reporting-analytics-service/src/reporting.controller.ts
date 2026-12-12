import { Controller, Get, Headers, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from './database/prisma.service.js';
import { toCsv } from './domain/csv-export.util.js';

@Controller()
export class ReportingController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'reporting-analytics-service', timestamp: new Date().toISOString() };
  }

  @Get('reports/dashboard')
  async dashboard(@Headers('x-tenant-id') tenantId: string) {
    const [attendance, fees] = await Promise.all([
      this.prisma.dailyAttendanceStat.findMany({ where: { tenantId }, orderBy: { date: 'desc' }, take: 30 }),
      this.prisma.feeCollectionStat.findMany({ where: { tenantId }, orderBy: { monthKey: 'desc' }, take: 12 }),
    ]);
    return { attendance, fees };
  }

  @Get('reports/fees/export.csv')
  async exportFeesCsv(@Headers('x-tenant-id') tenantId: string, @Res() res: Response) {
    const stats = await this.prisma.feeCollectionStat.findMany({
      where: { tenantId },
      orderBy: { monthKey: 'desc' },
    });
    const csv = toCsv(
      ['Month', 'SchoolId', 'CollectedPaise', 'PaymentCount'],
      stats.map((s) => [s.monthKey, s.schoolId, s.collectedPaise, s.paymentCount]),
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="fee-collection-report.csv"');
    res.send(csv);
  }
}
