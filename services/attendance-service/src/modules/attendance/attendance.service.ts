import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createEventEnvelope } from '@shivvilon/event-contracts';
import { PrismaService } from '../../database/prisma.service.js';
import { type AttendanceStatus, summarizeAttendance } from '../../domain/attendance-summary.util.js';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async markBulkStudentAttendance(input: {
    tenantId: string;
    schoolId: string;
    sectionId: string;
    date: Date;
    mode: 'DAILY' | 'PERIOD';
    periodNumber?: number;
    markedBy: string;
    correlationId: string;
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>;
  }) {
    if (input.mode === 'PERIOD' && !input.periodNumber) {
      throw new BadRequestException({
        code: 'PERIOD_REQUIRED',
        message: 'periodNumber is required for PERIOD attendance mode',
      });
    }

    const normalizedDate = new Date(input.date.toISOString().slice(0, 10));

    return this.prisma.$transaction(async (tx) => {
      const existingSession = await tx.attendanceSession.findFirst({
        where: {
          tenantId: input.tenantId,
          sectionId: input.sectionId,
          date: normalizedDate,
          mode: input.mode,
          periodNumber: input.periodNumber ?? null,
        },
      });

      if (existingSession?.isLocked) {
        throw new BadRequestException({
          code: 'ATTENDANCE_LOCKED',
          message: 'Attendance session is locked; submit a correction request instead',
        });
      }

      const session =
        existingSession ??
        (await tx.attendanceSession.create({
          data: {
            tenantId: input.tenantId,
            schoolId: input.schoolId,
            sectionId: input.sectionId,
            date: normalizedDate,
            mode: input.mode,
            periodNumber: input.periodNumber ?? null,
            markedBy: input.markedBy,
          },
        }));

      for (const entry of input.entries) {
        await tx.studentAttendanceRecord.upsert({
          where: {
            sessionId_studentId: { sessionId: session.id, studentId: entry.studentId },
          },
          update: { status: entry.status, remarks: entry.remarks },
          create: {
            tenantId: input.tenantId,
            sessionId: session.id,
            studentId: entry.studentId,
            status: entry.status,
            remarks: entry.remarks,
          },
        });
      }

      const summary = summarizeAttendance(input.entries.map((e) => e.status));

      const envelope = createEventEnvelope({
        eventType: 'attendance.marked.v1',
        producer: 'attendance-service',
        correlationId: input.correlationId,
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        payload: {
          sessionId: session.id,
          sectionId: input.sectionId,
          date: normalizedDate.toISOString(),
          summary,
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

      return { session, summary };
    });
  }

  async getSectionAttendance(tenantId: string, sectionId: string, date: Date) {
    const normalizedDate = new Date(date.toISOString().slice(0, 10));
    const sessions = await this.prisma.attendanceSession.findMany({
      where: { tenantId, sectionId, date: normalizedDate },
      include: { records: true },
    });
    return sessions;
  }

  createLeaveRequest(input: {
    tenantId: string;
    schoolId: string;
    applicantType: 'STUDENT' | 'STAFF';
    applicantId: string;
    fromDate: Date;
    toDate: Date;
    reason: string;
  }) {
    if (input.toDate.getTime() < input.fromDate.getTime()) {
      throw new BadRequestException({
        code: 'INVALID_LEAVE_DATES',
        message: 'toDate must be on or after fromDate',
      });
    }
    return this.prisma.leaveRequest.create({ data: input });
  }

  listLeaveRequests(tenantId: string, status?: string) {
    return this.prisma.leaveRequest.findMany({
      where: { tenantId, ...(status ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async reviewLeaveRequest(
    tenantId: string,
    leaveId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewedBy: string,
  ) {
    const leave = await this.prisma.leaveRequest.findFirst({
      where: { id: leaveId, tenantId },
    });
    if (!leave) {
      throw new NotFoundException({ code: 'LEAVE_NOT_FOUND', message: 'Leave request not found' });
    }
    return this.prisma.leaveRequest.update({
      where: { id: leave.id },
      data: { status: decision, reviewedBy, reviewedAt: new Date() },
    });
  }
}
