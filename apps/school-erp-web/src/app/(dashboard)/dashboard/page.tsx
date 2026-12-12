'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Card, DashboardShell } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

export default function PrincipalDashboardPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    schools: 0,
    students: 0,
    staff: 0,
    pendingLeaves: 0,
    ledgers: 0,
    exams: 0,
    taskAvgPercent: 0,
    openComplaints: 0,
  });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [schRes, stuRes, usrRes, lvRes, ledRes, exRes, tskRes, cmpRes] = await Promise.all([
        schoolErpApi.get<unknown[]>('/schools'),
        schoolErpApi.get<{ pagination?: { total: number } }>('/students'),
        schoolErpApi.get<{ items: unknown[] }>('/users'),
        schoolErpApi.get<Array<{ status: string }>>('/attendance/leaves'),
        schoolErpApi.get<unknown[]>('/finance/ledgers'),
        schoolErpApi.get<unknown[]>('/exams'),
        schoolErpApi.get<{ summary?: { averagePercent: number } }>('/academics/tasks'),
        schoolErpApi.get<Array<{ status: string }>>('/academics/complaints'),
      ]);
      setStats({
        schools: Array.isArray(schRes) ? schRes.length : 0,
        students: stuRes.pagination?.total ?? 0,
        staff: usrRes.items?.length ?? 0,
        pendingLeaves: Array.isArray(lvRes) ? lvRes.filter((l) => l.status === 'PENDING').length : 0,
        ledgers: Array.isArray(ledRes) ? ledRes.length : 0,
        exams: Array.isArray(exRes) ? exRes.length : 0,
        taskAvgPercent: tskRes.summary?.averagePercent ?? 0,
        openComplaints: Array.isArray(cmpRes) ? cmpRes.filter((c) => c.status === 'OPEN').length : 0,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadOverview();
  }, [loadOverview, router]);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/dashboard')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">School Executive Dashboard</h1>
          <p className="text-sm text-slate-500">Live operational overview across all schools, academics, finance, staff, and students.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="Registered Schools"><div className="text-2xl font-bold text-indigo-600">{loading ? '...' : stats.schools}</div></Card>
          <Card title="Enrolled Students"><div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats.students}</div></Card>
          <Card title="Users & Staff Accounts"><div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats.staff}</div></Card>
          <Card title="Teacher Task Progress"><div className="text-2xl font-bold text-emerald-600">{loading ? '...' : `${stats.taskAvgPercent}%`}</div></Card>
          <Card title="Pending Leave Approvals"><div className="text-2xl font-bold text-amber-600">{loading ? '...' : stats.pendingLeaves}</div></Card>
          <Card title="Active Fee Ledgers"><div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats.ledgers}</div></Card>
          <Card title="Exam Cycles"><div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats.exams}</div></Card>
          <Card title="Open Complaints"><div className="text-2xl font-bold text-rose-600">{loading ? '...' : stats.openComplaints}</div></Card>
        </div>

        <Card title="Quick Workflows" description="Jump directly to daily school operations">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <a href="/schools" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">1. Setup Schools, Boards & Campuses</span>
              <Badge tone="info">Setup</Badge>
            </a>
            <a href="/academics" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">2. Dhoran, Class Sitting & Lectures</span>
              <Badge tone="info">Academics</Badge>
            </a>
            <a href="/students" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">3. Student 360° & Multi-Std History</span>
              <Badge tone="success">Students</Badge>
            </a>
            <a href="/finance" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">4. Fee Ledgers & Receipts</span>
              <Badge tone="info">Finance</Badge>
            </a>
            <a href="/examinations" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">5. Exams, Marks & Report Cards</span>
              <Badge tone="warning">Exams</Badge>
            </a>
            <a href="/tasks" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
              <span className="font-medium">6. Assign Tasks & Monitor Progress</span>
              <Badge tone="success">Tasks</Badge>
            </a>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
