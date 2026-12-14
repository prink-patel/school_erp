import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import {
  computeTaskCompletionStatus,
  summarizeTeacherProgress,
} from '../../domain/teacher-task.util.js';

@Injectable()
export class TeacherTaskService {
  constructor(private readonly prisma: PrismaService) {}

  async createTask(input: {
    tenantId: string;
    schoolId: string;
    teacherUserId: string;
    title: string;
    description?: string;
    issueType?: string;
    priority?: string;
    status?: string;
    taskType: 'FIXED' | 'DYNAMIC';
    storyPoints?: number;
    sprintName?: string;
    labels?: string[];
    subtasks?: Array<{ id: string; title: string; done: boolean }>;
    dueDate: Date;
    assignedBy: string;
  }) {
    const count = await this.prisma.teacherTask.count({ where: { tenantId: input.tenantId } });
    const issueKey = `SHIV-${101 + count}`;
    return this.prisma.teacherTask.create({
      data: {
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        teacherUserId: input.teacherUserId,
        issueKey,
        title: input.title,
        description: input.description,
        issueType: input.issueType ?? 'TASK',
        priority: input.priority ?? 'MEDIUM',
        status: input.status ?? 'TODO',
        taskType: input.taskType,
        storyPoints: input.storyPoints ?? 1,
        sprintName: input.sprintName,
        labels: input.labels ?? [],
        subtasks: input.subtasks ?? [],
        comments: [],
        dueDate: input.dueDate,
        assignedBy: input.assignedBy,
      },
    });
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

  async updateTask(
    tenantId: string,
    taskId: string,
    input: {
      title?: string;
      description?: string;
      issueType?: string;
      priority?: string;
      status?: string;
      taskType?: string;
      storyPoints?: number;
      sprintName?: string;
      labels?: string[];
      subtasks?: unknown;
      comments?: unknown;
      teacherUserId?: string;
      dueDate?: Date;
      completionPercent?: number;
      progressNotes?: string;
    },
  ) {
    const existing = await this.prisma.teacherTask.findFirst({
      where: { id: taskId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'TASK_NOT_FOUND', message: 'Teacher task not found' });
    }
    let nextPercent = input.completionPercent;
    if (nextPercent === undefined && input.status) {
      if (input.status === 'DONE' || input.status === 'COMPLETED') nextPercent = 100;
      else if (input.status === 'IN_REVIEW') nextPercent = 80;
      else if (input.status === 'IN_PROGRESS') nextPercent = Math.max(25, existing.completionPercent);
      else if (input.status === 'TODO' || input.status === 'BACKLOG') nextPercent = 0;
    }
    return this.prisma.teacherTask.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.issueType !== undefined ? { issueType: input.issueType } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.taskType !== undefined ? { taskType: input.taskType } : {}),
        ...(input.storyPoints !== undefined ? { storyPoints: input.storyPoints } : {}),
        ...(input.sprintName !== undefined ? { sprintName: input.sprintName } : {}),
        ...(input.labels !== undefined ? { labels: input.labels } : {}),
        ...(input.subtasks !== undefined ? { subtasks: input.subtasks as never } : {}),
        ...(input.comments !== undefined ? { comments: input.comments as never } : {}),
        ...(input.teacherUserId !== undefined ? { teacherUserId: input.teacherUserId } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
        ...(nextPercent !== undefined ? { completionPercent: Math.max(0, Math.min(100, nextPercent)) } : {}),
        ...(input.progressNotes !== undefined ? { progressNotes: input.progressNotes } : {}),
      },
    });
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
    const legacyStatus = computeTaskCompletionStatus(clamped);
    const status = legacyStatus === 'COMPLETED' ? 'DONE' : legacyStatus === 'PENDING' ? 'TODO' : 'IN_PROGRESS';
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
