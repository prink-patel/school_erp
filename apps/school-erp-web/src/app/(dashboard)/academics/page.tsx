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

interface AcademicYearItem {
  id: string;
  name: string;
  isCurrent: boolean;
}

export default function AcademicsPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYearItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadYears = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<AcademicYearItem[]>('/academics/years');
      setYears(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load academic years');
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
    void loadYears();
  }, [loadYears, router]);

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
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Academics', href: '/academics', active: true },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academic Structure</h1>
            <p className="text-sm text-slate-500">Manage academic years, classes, sections, and enrolments.</p>
          </div>
          <Button variant="secondary" onClick={() => void loadYears()}>
            Refresh
          </Button>
        </div>

        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <Card title="Academic Years">
          {loading ? (
            <div className="h-16 animate-pulse rounded-md bg-slate-100" />
          ) : years.length === 0 ? (
            <EmptyState
              title="No academic years configured"
              description="Create an academic year (e.g. 2026-27) to begin setting up classes and sections."
            />
          ) : (
            <div className="divide-y divide-slate-200">
              {years.map((y) => (
                <div key={y.id} className="flex items-center justify-between py-3">
                  <span className="font-medium text-slate-900">{y.name}</span>
                  <Badge tone={y.isCurrent ? 'success' : 'neutral'}>
                    {y.isCurrent ? 'CURRENT' : 'ARCHIVED'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
