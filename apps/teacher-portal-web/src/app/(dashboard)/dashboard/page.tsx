'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Card, DashboardShell, EmptyState } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearTeacherSession, getStoredAccessToken, getStoredUserEmail, teacherApi } from '@/lib/api';

interface HomeworkItem {
  id: string;
  title: string;
  dueDate: string;
}

interface NoticeItem {
  id: string;
  title: string;
  targetScope: string;
}

export default function TeacherDashboardPage() {
  const router = useRouter();
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hwRes, noticeRes] = await Promise.all([
        teacherApi.get<HomeworkItem[]>('/academics/homework'),
        teacherApi.get<NoticeItem[]>('/communications/notices'),
      ]);
      setHomework(Array.isArray(hwRes) ? hwRes : []);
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

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="Teacher Portal"
      userEmail={userEmail}
      onLogout={() => {
        clearTeacherSession();
        router.push('/login');
      }}
      navItems={[{ label: 'Dashboard', href: '/dashboard', active: true }]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Workspace</h1>
          <p className="text-sm text-slate-500">Assigned homework, school circulars, and classroom updates.</p>
        </div>
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Recent Homework">
            {loading ? (
              <div className="h-16 animate-pulse rounded-md bg-slate-100" />
            ) : homework.length === 0 ? (
              <EmptyState title="No homework assigned" description="Assigned class homework will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {homework.map((h) => (
                  <div key={h.id} className="flex items-center justify-between py-2.5">
                    <span className="font-medium text-slate-900">{h.title}</span>
                    <Badge tone="info">Due {h.dueDate.slice(0, 10)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="School Notices">
            {loading ? (
              <div className="h-16 animate-pulse rounded-md bg-slate-100" />
            ) : notices.length === 0 ? (
              <EmptyState title="No notices" description="School announcements and circulars will appear here." />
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
      </div>
    </DashboardShell>
  );
}
