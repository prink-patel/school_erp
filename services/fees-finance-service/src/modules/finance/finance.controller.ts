import { randomUUID } from 'node:crypto';
import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { paiseAmountSchema } from '@shivvilon/validation';
import { z } from 'zod';
import { FinanceService } from './finance.service.js';

const createFeeStructureSchema = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  classId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  totalPaise: paiseAmountSchema.refine((v) => v > 0, 'totalPaise must be > 0'),
});

const assignLedgerSchema = z.object({
  schoolId: z.string().min(1),
  studentId: z.string().min(1),
  academicYearId: z.string().min(1),
  feeStructureId: z.string().min(1),
  concessionPaise: paiseAmountSchema.optional(),
  dueDate: z.coerce.date(),
});

const collectPaymentSchema = z.object({
  ledgerId: z.string().min(1),
  amountPaise: paiseAmountSchema.refine((v) => v > 0, 'amountPaise must be > 0'),
  mode: z.enum(['CASH', 'CHEQUE', 'UPI', 'CARD', 'RAZORPAY']),
  gatewayOrderId: z.string().optional(),
  gatewayPaymentId: z.string().optional(),
});

@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Post('fee-structures')
  createFeeStructure(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createFeeStructureSchema.parse(body);
    return this.financeService.createFeeStructure({ tenantId, ...parsed });
  }

  @Get('fee-structures')
  listFeeStructures(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.financeService.listFeeStructures(tenantId, schoolId);
  }

  @Patch('fee-structures/:id')
  updateFeeStructure(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { name?: string; totalPaise?: number },
  ) {
    return this.financeService.updateFeeStructure(tenantId, id, body);
  }

  @Delete('fee-structures/:id')
  deleteFeeStructure(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.financeService.deleteFeeStructure(tenantId, id);
  }

  @Post('ledgers')
  assignLedger(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = assignLedgerSchema.parse(body);
    return this.financeService.assignStudentLedger({ tenantId, ...parsed });
  }

  @Get('ledgers')
  listLedgers(@Headers('x-tenant-id') tenantId: string) {
    return this.financeService.listAllLedgers(tenantId);
  }

  @Get('students/:studentId/ledger')
  getStudentLedger(
    @Headers('x-tenant-id') tenantId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.financeService.getStudentLedgers(tenantId, studentId);
  }

  @Post('payments/collect')
  collectPayment(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-correlation-id') correlationId = 'system',
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
  ) {
    const parsed = collectPaymentSchema.parse(body);
    return this.financeService.collectPayment({
      tenantId,
      collectedBy: userId ?? 'system',
      correlationId,
      idempotencyKey: idempotencyKey ?? randomUUID(),
      ...parsed,
    });
  }
}
