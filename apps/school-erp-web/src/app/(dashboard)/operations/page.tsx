'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

interface EmployeeItem { id: string; employeeCode: string; fullName: string; designation: string; }
interface VehicleItem { id: string; registrationNumber: string; capacity: number; }
interface BookItem { id: string; title: string; author: string; availableCopies: number; }

export default function OperationsPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, vehRes, bookRes] = await Promise.all([
        schoolErpApi.get<EmployeeItem[]>('/hr/employees'),
        schoolErpApi.get<VehicleItem[]>('/transport/vehicles'),
        schoolErpApi.get<BookItem[]>('/operations/books'),
      ]);
      setEmployees(Array.isArray(empRes) ? empRes : []);
      setVehicles(Array.isArray(vehRes) ? vehRes : []);
      setBooks(Array.isArray(bookRes) ? bookRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load operations data');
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
    void loadAll();
  }, [loadAll, router]);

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
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations', active: true },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">HR & School Operations</h1>
            <p className="text-sm text-slate-500">Staff directory, transport fleet, library catalog, and campus operations.</p>
          </div>
          <Button variant="secondary" onClick={() => void loadAll()}>Refresh</Button>
        </div>

        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-3">
          <Card title="Staff & HR">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : employees.length === 0 ? (
              <EmptyState title="No employees" description="Staff profiles will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {employees.map((e) => (
                  <div key={e.id} className="py-2">
                    <div className="font-medium text-slate-900">{e.fullName}</div>
                    <div className="text-xs text-slate-500">{e.employeeCode} • {e.designation}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Transport Fleet">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : vehicles.length === 0 ? (
              <EmptyState title="No vehicles" description="Registered buses and routes will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {vehicles.map((v) => (
                  <div key={v.id} className="flex items-center justify-between py-2">
                    <span className="font-medium text-slate-900">{v.registrationNumber}</span>
                    <Badge tone="info">{v.capacity} seats</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Library Catalog">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : books.length === 0 ? (
              <EmptyState title="No books cataloged" description="Library books will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {books.map((b) => (
                  <div key={b.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-slate-900">{b.title}</div>
                      <div className="text-xs text-slate-500">{b.author}</div>
                    </div>
                    <Badge tone="success">{b.availableCopies} avail</Badge>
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
