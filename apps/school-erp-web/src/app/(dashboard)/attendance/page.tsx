'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  clearSchoolErpSession,
  getStoredAccessToken,
  getStoredUserEmail,
  schoolErpApi,
} from '@/lib/api';

interface LeaveItem {
  id: string;
  applicantType: string;
  applicantId: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: string;
}

export default function AttendancePage() {
  const router = useRouter();
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<LeaveItem[]>('/attendance/leaves');
      setLeaves(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load leave requests');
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
    void loadLeaves();
  }, [loadLeaves, router]);

  const onReview = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/attendance/leaves/${id}/review`, { decision });
      setSuccessMsg(`Leave request ${decision.toLowerCase()}.`);
      await loadLeaves();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review leave request');
    }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => {
        clearSchoolErpSession();
        router.push('/login');
      }}
      navItems={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance', active: true },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'Teacher Tasks & Progress', href: '/tasks' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance & Leaves</h1>
            <p className="text-sm text-slate-500">Review student & staff leave requests and monitor attendance.</p>
          </div>
          <Button variant="secondary" onClick={() => void loadLeaves()}>
            Refresh
          </Button>
        </div>

        {successMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <Card title="Leave Requests">
          {loading ? (
            <div className="h-16 animate-pulse rounded-md bg-slate-100" />
          ) : leaves.length === 0 ? (
            <EmptyState
              title="No leave requests pending"
              description="Student and staff leave applications will appear here for approval."
            />
          ) : (
            <div className="divide-y divide-slate-200">
              {leaves.map((l) => (
                <div key={l.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium text-slate-900">
                      {l.applicantType} • {l.reason}
                    </div>
                    <div className="text-xs text-slate-500">
                      {l.fromDate.slice(0, 10)} to {l.toDate.slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        l.status === 'APPROVED'
                          ? 'success'
                          : l.status === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {l.status}
                    </Badge>
                    {l.status === 'PENDING' && (
                      <>
                        <Button
                          variant="primary"
                          onClick={() => void onReview(l.id, 'APPROVED')}
                          className="px-3 py-1 text-xs"
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => void onReview(l.id, 'REJECTED')}
                          className="px-3 py-1 text-xs"
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
