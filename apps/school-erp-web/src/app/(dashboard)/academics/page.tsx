'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  clearSchoolErpSession,
  getStoredAccessToken,
  getStoredUserEmail,
  schoolErpApi,
} from '@/lib/api';

const createSubjectSchema = z.object({
  schoolId: z.string().min(1, 'School ID is required'),
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  category: z.enum(['CORE', 'ELECTIVE', 'PRACTICAL', 'CO_SCHOLASTIC']),
});

type CreateSubjectForm = z.infer<typeof createSubjectSchema>;

interface AcademicYearItem {
  id: string;
  name: string;
  isCurrent: boolean;
}

interface SubjectItem {
  id: string;
  name: string;
  code: string;
  category: string;
}

export default function AcademicsPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYearItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSubjectForm>({
    resolver: zodResolver(createSubjectSchema),
    defaultValues: { category: 'CORE' },
  });

  const loadAcademics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [yearsRes, subjectsRes] = await Promise.all([
        schoolErpApi.get<AcademicYearItem[]>('/academics/years'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
      ]);
      setYears(Array.isArray(yearsRes) ? yearsRes : []);
      setSubjects(Array.isArray(subjectsRes) ? subjectsRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load academic data');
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
    void loadAcademics();
  }, [loadAcademics, router]);

  const onCreateSubject = async (values: CreateSubjectForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await schoolErpApi.post<SubjectItem>('/academics/subjects', values);
      setSuccessMsg(`Subject "${created.name}" (${created.code}) created.`);
      reset({ category: 'CORE' });
      await loadAcademics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create subject');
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
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics', href: '/academics', active: true },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academics & Curriculum</h1>
            <p className="text-sm text-slate-500">Manage academic years, subjects, timetable, and homework.</p>
          </div>
          <Button variant="secondary" onClick={() => void loadAcademics()}>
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

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Add Subject" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateSubject)} className="space-y-3.5">
              <InputField label="School ID" placeholder="School UUID" error={errors.schoolId?.message} {...register('schoolId')} />
              <InputField label="Subject Name" placeholder="Mathematics" error={errors.name?.message} {...register('name')} />
              <InputField label="Subject Code" placeholder="MATH-101" error={errors.code?.message} {...register('code')} />
              <div className="space-y-1.5">
                <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                  Category
                </label>
                <select
                  id="category"
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  {...register('category')}
                >
                  <option value="CORE">Core</option>
                  <option value="ELECTIVE">Elective</option>
                  <option value="PRACTICAL">Practical</option>
                  <option value="CO_SCHOLASTIC">Co-Scholastic</option>
                </select>
              </div>
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Create Subject
              </Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card title="Subjects">
              {loading ? (
                <div className="h-16 animate-pulse rounded-md bg-slate-100" />
              ) : subjects.length === 0 ? (
                <EmptyState
                  title="No subjects configured"
                  description="Add subjects on the left to build your curriculum and timetable."
                />
              ) : (
                <div className="divide-y divide-slate-200">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium text-slate-900">{sub.name}</div>
                        <div className="text-xs text-slate-500">{sub.code}</div>
                      </div>
                      <Badge tone="info">{sub.category}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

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
        </div>
      </div>
    </DashboardShell>
  );
}
