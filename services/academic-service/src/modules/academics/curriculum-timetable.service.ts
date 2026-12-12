import { ConflictException, Injectable } from '@nestjs/common';
import type { BoardType } from '@shivvilon/shared-types';
import { PrismaService } from '../../database/prisma.service.js';
import { detectTimetableConflict } from '../../domain/timetable-conflict.util.js';

@Injectable()
export class CurriculumTimetableService {
  constructor(private readonly prisma: PrismaService) {}

  createSubject(input: {
    tenantId: string;
    schoolId: string;
    classId?: string;
    name: string;
    code: string;
    category?: string;
    boardType?: BoardType;
  }) {
    return this.prisma.subject.create({ data: input });
  }

  listSubjects(tenantId: string, schoolId?: string, classId?: string) {
    return this.prisma.subject.findMany({
      where: {
        tenantId,
        ...(schoolId ? { schoolId } : {}),
        ...(classId ? { classId } : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  async updateSubject(
    tenantId: string,
    id: string,
    data: { name?: string; category?: string },
  ) {
    return this.prisma.subject.updateMany({ where: { id, tenantId }, data });
  }

  async deleteSubject(tenantId: string, id: string) {
    await this.prisma.subject.deleteMany({ where: { id, tenantId } });
    return { deleted: true };
  }

  createCurriculumUnit(input: {
    tenantId: string;
    schoolId: string;
    classId: string;
    subjectId: string;
    title: string;
    description?: string;
    unitOrder?: number;
  }) {
    return this.prisma.curriculumUnit.create({ data: input });
  }

  listCurriculumUnits(tenantId: string, classId: string, subjectId?: string) {
    return this.prisma.curriculumUnit.findMany({
      where: { tenantId, classId, ...(subjectId ? { subjectId } : {}) },
      orderBy: { unitOrder: 'asc' },
    });
  }

  allocateTeacher(input: {
    tenantId: string;
    schoolId: string;
    academicYearId: string;
    teacherUserId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
  }) {
    return this.prisma.teacherAllocation.create({ data: input });
  }

  listTeacherAllocations(tenantId: string, teacherUserId?: string) {
    return this.prisma.teacherAllocation.findMany({
      where: { tenantId, ...(teacherUserId ? { teacherUserId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  deleteTeacherAllocation(tenantId: string, id: string) {
    return this.prisma.teacherAllocation.deleteMany({ where: { id, tenantId } });
  }

  async createTimetableSlot(input: {
    tenantId: string;
    schoolId: string;
    academicYearId: string;
    sectionId: string;
    subjectId: string;
    teacherUserId: string;
    scheduleMode?: 'STATIC' | 'DYNAMIC' | 'HYBRID';
    effectiveDate?: Date;
    dayOfWeek: number;
    periodNumber: number;
    startTime: string;
    endTime: string;
    room?: string;
  }) {
    const mode = input.scheduleMode ?? 'STATIC';
    const samePeriodSlots = await this.prisma.timetableSlot.findMany({
      where: {
        tenantId: input.tenantId,
        academicYearId: input.academicYearId,
        dayOfWeek: input.dayOfWeek,
        periodNumber: input.periodNumber,
        scheduleMode: mode,
      },
      select: {
        teacherUserId: true,
        sectionId: true,
        dayOfWeek: true,
        periodNumber: true,
      },
    });

    const conflict = detectTimetableConflict(samePeriodSlots, {
      teacherUserId: input.teacherUserId,
      sectionId: input.sectionId,
      dayOfWeek: input.dayOfWeek,
      periodNumber: input.periodNumber,
    });

    if (conflict === 'TEACHER_CONFLICT') {
      throw new ConflictException({
        code: 'TEACHER_TIMETABLE_CONFLICT',
        message: 'Teacher is already assigned to another class in this period',
      });
    }
    if (conflict === 'SECTION_CONFLICT') {
      throw new ConflictException({
        code: 'SECTION_TIMETABLE_CONFLICT',
        message: 'Section already has a subject scheduled in this period',
      });
    }

    return this.prisma.timetableSlot.create({
      data: {
        ...input,
        scheduleMode: mode,
      },
    });
  }

  listTimetable(tenantId: string, sectionId?: string, teacherUserId?: string) {
    return this.prisma.timetableSlot.findMany({
      where: {
        tenantId,
        ...(sectionId ? { sectionId } : {}),
        ...(teacherUserId ? { teacherUserId } : {}),
      },
      orderBy: [{ dayOfWeek: 'asc' }, { periodNumber: 'asc' }],
    });
  }

  deleteTimetableSlot(tenantId: string, id: string) {
    return this.prisma.timetableSlot.deleteMany({ where: { id, tenantId } });
  }
}
