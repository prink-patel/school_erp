export function computeTaskCompletionStatus(percent: number): 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' {
  if (percent >= 100) return 'COMPLETED';
  if (percent > 0) return 'IN_PROGRESS';
  return 'PENDING';
}

export function summarizeTeacherProgress(
  tasks: Array<{ completionPercent: number; status: string }>,
) {
  const total = tasks.length;
  if (total === 0) {
    return { total: 0, completed: 0, inProgress: 0, pending: 0, averagePercent: 0 };
  }
  let completed = 0;
  let inProgress = 0;
  let pending = 0;
  let sum = 0;
  for (const t of tasks) {
    sum += t.completionPercent;
    if (t.status === 'COMPLETED' || t.status === 'DONE') completed += 1;
    else if (t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW') inProgress += 1;
    else pending += 1;
  }
  return {
    total,
    completed,
    inProgress,
    pending,
    averagePercent: Math.round((sum / total) * 100) / 100,
  };
}
