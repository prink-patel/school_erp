'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearTeacherSession, getStoredAccessToken, getStoredUserEmail, teacherApi } from '@/lib/api';

interface TaskItem {
  id: string;
  title: string;
  taskType: string;
  dueDate: string;
  completionPercent: number;
  status: string;
}

interface TimetableItem {
  id: string;
  dayOfWeek: number;
  periodNumber: number;
  startTime: string;
  endTime: string;
  scheduleMode: string;
}

interface NoticeItem {
  id: string;
  title: string;
  targetScope: string;
}

const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TeacherDashboardPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [timetable, setTimetable] = useState<TimetableItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, noticeRes] = await Promise.all([
        teacherApi.get<{ id: string }>('/auth/me'),
        teacherApi.get<NoticeItem[]>('/communications/notices'),
      ]);
      const [taskRes, ttRes] = await Promise.all([
        teacherApi.get<{ items: TaskItem[] }>(`/academics/tasks?teacherUserId=${meRes.id}`),
        teacherApi.get<TimetableItem[]>(`/academics/timetable?teacherUserId=${meRes.id}`),
      ]);
      setTasks(taskRes.items ?? []);
      setTimetable(Array.isArray(ttRes) ? ttRes : []);
      setNotices(Array.isArray(noticeRes) ? noticeRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load teacher workspace');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getStoredAccessToken()) {
      router.push('/login');
      return;
    }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadData();
  }, [loadData, router]);

  const onReportProgress = async (taskId: string, percent: number) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await teacherApi.patch(`/academics/tasks/${taskId}/progress`, {
        completionPercent: percent,
        progressNotes: `Updated to ${percent}% by teacher`,
      });
      setSuccessMsg(`Task progress updated to ${percent}%.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update progress');
    }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="Teacher Portal"
      userEmail={userEmail}
      onLogout={() => {
        clearTeacherSession();
        router.push('/login');
      }}
      navItems={[{ label: 'My Workspace', href: '/dashboard', active: true }]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Workspace</h1>
          <p className="text-sm text-slate-500">Your assigned timetable, daily tasks with progress reporting, and school notices.</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="My Assigned Tasks">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : tasks.length === 0 ? (
              <EmptyState title="No tasks assigned" description="Tasks assigned by Principal/Admin will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {tasks.map((t) => (
                  <div key={t.id} className="space-y-2 py-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{t.title}</span>
                      <Badge tone={t.status === 'COMPLETED' ? 'success' : 'warning'}>{t.completionPercent}%</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" onClick={() => void onReportProgress(t.id, 50)} className="px-2.5 py-1 text-xs">50% Done</Button>
                      <Button onClick={() => void onReportProgress(t.id, 100)} className="px-2.5 py-1 text-xs">Mark 100% Complete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="My Timetable">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : timetable.length === 0 ? (
              <EmptyState title="No timetable slots assigned" description="Your static/dynamic timetable periods will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {timetable.map((slot) => (
                  <div key={slot.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span>{DAYS[slot.dayOfWeek]} Period {slot.periodNumber} ({slot.startTime}–{slot.endTime})</span>
                    <Badge tone="info">{slot.scheduleMode}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card title="School Notices">
          {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : notices.length === 0 ? (
            <EmptyState title="No notices" description="School announcements will appear here." />
          ) : (
            <div className="divide-y divide-slate-200">
              {notices.map((n) => (
                <div key={n.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-900">{n.title}</span>
                  <Badge tone="neutral">{n.targetScope}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
