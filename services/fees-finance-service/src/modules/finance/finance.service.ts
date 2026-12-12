import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import { PrismaService } from '../../database/prisma.service.js';
import { computeLedgerBalance } from '../../domain/fee-ledger.util.js';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  createFeeStructure(input: {
    tenantId: string;
    schoolId: string;
    academicYearId: string;
    classId: string;
    name: string;
    totalPaise: number;
  }) {
    return this.prisma.feeStructure.create({ data: input });
  }

  listFeeStructures(tenantId: string, schoolId?: string) {
    return this.prisma.feeStructure.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateFeeStructure(
    tenantId: string,
    id: string,
    data: { name?: string; totalPaise?: number },
  ) {
    return this.prisma.feeStructure.updateMany({ where: { id, tenantId }, data });
  }

  async deleteFeeStructure(tenantId: string, id: string) {
    await this.prisma.feeStructure.deleteMany({ where: { id, tenantId } });
    return { deleted: true };
  }

  async assignStudentLedger(input: {
    tenantId: string;
    schoolId: string;
    studentId: string;
    academicYearId: string;
    feeStructureId: string;
    concessionPaise?: number;
    dueDate: Date;
  }) {
    const structure = await this.prisma.feeStructure.findFirst({
      where: { id: input.feeStructureId, tenantId: input.tenantId },
    });
    if (!structure) {
      throw new NotFoundException({
        code: 'FEE_STRUCTURE_NOT_FOUND',
        message: 'Fee structure not found',
      });
    }

    return this.prisma.studentFeeLedger.create({
      data: {
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        studentId: input.studentId,
        academicYearId: input.academicYearId,
        feeStructureId: input.feeStructureId,
        grossPaise: structure.totalPaise,
        concessionPaise: input.concessionPaise ?? 0,
        dueDate: input.dueDate,
      },
    });
  }

  getStudentLedgers(tenantId: string, studentId: string) {
    return this.prisma.studentFeeLedger.findMany({
      where: { tenantId, studentId },
      include: { payments: { include: { receipt: true } } },
    });
  }

  listAllLedgers(tenantId: string) {
    return this.prisma.studentFeeLedger.findMany({
      where: { tenantId },
      include: { payments: { include: { receipt: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async collectPayment(input: {
    tenantId: string;
    ledgerId: string;
    amountPaise: number;
    mode: 'CASH' | 'CHEQUE' | 'UPI' | 'CARD' | 'RAZORPAY';
    idempotencyKey: string;
    collectedBy: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    correlationId: string;
  }) {
    if (input.amountPaise <= 0) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: 'Payment amount must be positive integer paise',
      });
    }

    const existingPayment = await this.prisma.payment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { receipt: true },
    });
    if (existingPayment) {
      return { payment: existingPayment, receipt: existingPayment.receipt, idempotentReplay: true };
    }

    return this.prisma.$transaction(async (tx) => {
      const ledger = await tx.studentFeeLedger.findFirst({
        where: { id: input.ledgerId, tenantId: input.tenantId },
      });
      if (!ledger) {
        throw new NotFoundException({ code: 'LEDGER_NOT_FOUND', message: 'Fee ledger not found' });
      }

      const currentBalance = computeLedgerBalance({
        grossPaise: ledger.grossPaise,
        concessionPaise: ledger.concessionPaise,
        lateFeePaise: ledger.lateFeePaise,
        paidPaise: ledger.paidPaise,
      });

      if (input.amountPaise > currentBalance.outstandingPaise) {
        throw new BadRequestException({
          code: 'OVERPAYMENT_NOT_ALLOWED',
          message: `Payment (${input.amountPaise} paise) exceeds outstanding balance (${currentBalance.outstandingPaise} paise)`,
        });
      }

      const payment = await tx.payment.create({
        data: {
          tenantId: input.tenantId,
          schoolId: ledger.schoolId,
          ledgerId: ledger.id,
          studentId: ledger.studentId,
          amountPaise: input.amountPaise,
          mode: input.mode,
          idempotencyKey: input.idempotencyKey,
          gatewayOrderId: input.gatewayOrderId,
          gatewayPaymentId: input.gatewayPaymentId,
          collectedBy: input.collectedBy,
        },
      });

      const receiptCount = await tx.receipt.count({ where: { tenantId: input.tenantId } });
      const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(receiptCount + 1).padStart(6, '0')}`;

      const receipt = await tx.receipt.create({
        data: {
          tenantId: input.tenantId,
          schoolId: ledger.schoolId,
          paymentId: payment.id,
          receiptNumber,
          amountPaise: input.amountPaise,
        },
      });

      const newPaidPaise = ledger.paidPaise + input.amountPaise;
      const updatedBalance = computeLedgerBalance({
        grossPaise: ledger.grossPaise,
        concessionPaise: ledger.concessionPaise,
        lateFeePaise: ledger.lateFeePaise,
        paidPaise: newPaidPaise,
      });

      await tx.studentFeeLedger.update({
        where: { id: ledger.id },
        data: { paidPaise: newPaidPaise, status: updatedBalance.status },
      });

      const envelope = createEventEnvelope({
        eventType: 'payment.captured.v1',
        producer: 'fees-finance-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: ledger.schoolId,
        payload: {
          paymentId: payment.id,
          receiptNumber: receipt.receiptNumber,
          studentId: ledger.studentId,
          amountPaise: input.amountPaise,
          mode: input.mode,
        },
      });

      await tx.outboxEvent.create({
        data: {
          id: envelope.eventId,
          eventType: envelope.eventType,
          tenantId: input.tenantId,
          payload: envelope as unknown as object,
        },
      });

      return { payment, receipt, ledgerStatus: updatedBalance.status };
    });
  }
}
