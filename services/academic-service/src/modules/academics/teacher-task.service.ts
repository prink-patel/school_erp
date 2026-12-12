import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import {
  computeTaskCompletionStatus,
  summarizeTeacherProgress,
} from '../../domain/teacher-task.util.js';

@Injectable()
export class TeacherTaskService {
  constructor(private readonly prisma: PrismaService) {}

  createTask(input: {
    tenantId: string;
    schoolId: string;
    teacherUserId: string;
    title: string;
    description?: string;
    taskType: 'FIXED' | 'DYNAMIC';
    dueDate: Date;
    assignedBy: string;
  }) {
    return this.prisma.teacherTask.create({ data: input });
  }

  async listTasks(tenantId: string, teacherUserId?: string) {
    const items = await this.prisma.teacherTask.findMany({
      where: { tenantId, ...(teacherUserId ? { teacherUserId } : {}) },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
    return {
      items,
      summary: summarizeTeacherProgress(items),
    };
  }

  async reportProgress(input: {
    tenantId: string;
    taskId: string;
    completionPercent: number;
    progressNotes?: string;
  }) {
    const existing = await this.prisma.teacherTask.findFirst({
      where: { id: input.taskId, tenantId: input.tenantId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'TASK_NOT_FOUND', message: 'Teacher task not found' });
    }
    const clamped = Math.max(0, Math.min(100, input.completionPercent));
    const status = computeTaskCompletionStatus(clamped);
    return this.prisma.teacherTask.update({
      where: { id: existing.id },
      data: {
        completionPercent: clamped,
        status,
        progressNotes: input.progressNotes,
      },
    });
  }

  async deleteTask(tenantId: string, id: string) {
    await this.prisma.teacherTask.deleteMany({ where: { id, tenantId } });
    return { deleted: true };
  }
}
