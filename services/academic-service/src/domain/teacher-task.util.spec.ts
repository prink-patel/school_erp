import { describe, expect, it } from 'vitest';
import { computeTaskCompletionStatus, summarizeTeacherProgress } from './teacher-task.util.js';

describe('Teacher Task Progress helpers', () => {
  it('derives status from completion percentage', () => {
    expect(computeTaskCompletionStatus(0)).toBe('PENDING');
    expect(computeTaskCompletionStatus(45)).toBe('IN_PROGRESS');
    expect(computeTaskCompletionStatus(100)).toBe('COMPLETED');
  });

  it('summarizes teacher task progress accurately', () => {
    const res = summarizeTeacherProgress([
      { completionPercent: 100, status: 'COMPLETED' },
      { completionPercent: 50, status: 'IN_PROGRESS' },
      { completionPercent: 0, status: 'PENDING' },
    ]);
    expect(res.total).toBe(3);
    expect(res.completed).toBe(1);
    expect(res.averagePercent).toBe(50);
  });
});
