'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Card, DashboardShell, EmptyState } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearFamilySession, familyApi, getStoredAccessToken, getStoredUserEmail } from '@/lib/api';

interface NoticeItem { id: string; title: string; body: string; targetScope: string; }
interface HomeworkItem { id: string; title: string; description: string; dueDate: string; }
interface ComplaintItem { id: string; category: string; severity: string; description: string; status: string; }

export default function FamilyDashboardPage() {
  const router = useRouter();
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [noticeRes, hwRes, cmpRes] = await Promise.all([
        familyApi.get<NoticeItem[]>('/communications/notices'),
        familyApi.get<HomeworkItem[]>('/academics/homework'),
        familyApi.get<ComplaintItem[]>('/academics/complaints'),
      ]);
      setNotices(Array.isArray(noticeRes) ? noticeRes : []);
      setHomework(Array.isArray(hwRes) ? hwRes : []);
      setComplaints(Array.isArray(cmpRes) ? cmpRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load family portal');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadData();
  }, [loadData, router]);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="Family Portal (Parent & Student)"
      userEmail={userEmail}
      onLogout={() => { clearFamilySession(); router.push('/login'); }}
      navItems={[{ label: 'Overview', href: '/dashboard', active: true }]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Family Overview</h1>
          <p className="text-sm text-slate-500">Lessons, homework, school circulars, and student discipline/complaint updates.</p>
        </div>
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
        <div className="grid gap-6 md:grid-cols-3">
          <Card title="Lessons & Homework">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : homework.length === 0 ? (
              <EmptyState title="No pending homework" description="Assigned lessons and homework will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {homework.map((h) => (
                  <div key={h.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{h.title}</span>
                      <Badge tone="warning">Due {h.dueDate.slice(0, 10)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{h.description}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="School Circulars & Notices">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : notices.length === 0 ? (
              <EmptyState title="No circulars yet" description="School announcements will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {notices.map((n) => (
                  <div key={n.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{n.title}</span>
                      <Badge tone="info">{n.targetScope}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="Student Complaints & Notes">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : complaints.length === 0 ? (
              <EmptyState title="No complaints" description="Any teacher remarks or complaints will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {complaints.map((c) => (
                  <div key={c.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{c.category}</span>
                      <Badge tone={c.status === 'RESOLVED' ? 'success' : 'danger'}>{c.severity}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{c.description}</p>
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
