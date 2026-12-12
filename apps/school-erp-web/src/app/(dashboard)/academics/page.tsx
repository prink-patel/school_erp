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
  schoolId: z.string().min(1, 'School is required'),
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  category: z.enum(['CORE', 'ELECTIVE', 'PRACTICAL', 'CO_SCHOLASTIC']),
});

type CreateSubjectForm = z.infer<typeof createSubjectSchema>;

interface SchoolItem { id: string; name: string; code: string; }
interface AcademicYearItem { id: string; name: string; isCurrent: boolean; }
interface SubjectItem { id: string; name: string; code: string; category: string; }

export default function AcademicsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [years, setYears] = useState<AcademicYearItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('CORE');
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateSubjectForm>({
    resolver: zodResolver(createSubjectSchema),
    defaultValues: { category: 'CORE' },
  });

  const loadAcademics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schoolsRes, yearsRes, subjectsRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<AcademicYearItem[]>('/academics/years'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
      ]);
      const schoolList = Array.isArray(schoolsRes) ? schoolsRes : [];
      setSchools(schoolList);
      if (schoolList[0]?.id) setValue('schoolId', schoolList[0].id);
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
  }, [router, setValue]);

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
      reset({ schoolId: values.schoolId, category: 'CORE' });
      await loadAcademics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create subject');
    }
  };

  const onSaveEdit = async () => {
    if (!editingSubject) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/academics/subjects/${editingSubject.id}`, {
        name: editName,
        category: editCategory,
      });
      setSuccessMsg(`Subject "${editName}" updated.`);
      setEditingSubject(null);
      await loadAcademics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update subject');
    }
  };

  const onDeleteSubject = async (id: string, name: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/academics/subjects/${id}`);
      setSuccessMsg(`Subject "${name}" deleted.`);
      await loadAcademics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete subject');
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
            <p className="text-sm text-slate-500">Create, edit, and delete subjects and manage academic years.</p>
          </div>
          <Button variant="secondary" onClick={() => void loadAcademics()}>Refresh</Button>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Add Subject" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateSubject)} className="space-y-3.5">
              {schools.length > 0 ? (
                <div className="space-y-1.5">
                  <label htmlFor="schoolId" className="block text-sm font-medium text-slate-700">School</label>
                  <select id="schoolId" className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" {...register('schoolId')}>
                    {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                  </select>
                </div>
              ) : (
                <InputField label="School ID" placeholder="Create a school first" error={errors.schoolId?.message} {...register('schoolId')} />
              )}
              <InputField label="Subject Name" placeholder="Mathematics" error={errors.name?.message} {...register('name')} />
              <InputField label="Subject Code" placeholder="MATH-101" error={errors.code?.message} {...register('code')} />
              <div className="space-y-1.5">
                <label htmlFor="category" className="block text-sm font-medium text-slate-700">Category</label>
                <select id="category" className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" {...register('category')}>
                  <option value="CORE">Core</option>
                  <option value="ELECTIVE">Elective</option>
                  <option value="PRACTICAL">Practical</option>
                  <option value="CO_SCHOLASTIC">Co-Scholastic</option>
                </select>
              </div>
              <Button type="submit" isLoading={isSubmitting} className="w-full">Create Subject</Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {editingSubject && (
              <Card title={`Edit Subject: ${editingSubject.code}`}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InputField label="Subject Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Category</label>
                    <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                      <option value="CORE">Core</option>
                      <option value="ELECTIVE">Elective</option>
                      <option value="PRACTICAL">Practical</option>
                      <option value="CO_SCHOLASTIC">Co-Scholastic</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => void onSaveEdit()}>Save</Button>
                  <Button variant="secondary" onClick={() => setEditingSubject(null)}>Cancel</Button>
                </div>
              </Card>
            )}

            <Card title="Subjects">
              {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : subjects.length === 0 ? (
                <EmptyState title="No subjects configured" description="Add subjects on the left to build your curriculum and timetable." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="font-medium text-slate-900">{sub.name}</div>
                        <div className="text-xs text-slate-500">{sub.code}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="info">{sub.category}</Badge>
                        <Button variant="secondary" onClick={() => { setEditingSubject(sub); setEditName(sub.name); setEditCategory(sub.category); }} className="px-2.5 py-1 text-xs">Edit</Button>
                        <Button variant="danger" onClick={() => void onDeleteSubject(sub.id, sub.name)} className="px-2.5 py-1 text-xs">Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Academic Years">
              {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : years.length === 0 ? (
                <EmptyState title="No academic years configured" description="Academic years (e.g. 2026-27) will appear here." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {years.map((y) => (
                    <div key={y.id} className="flex items-center justify-between py-3">
                      <span className="font-medium text-slate-900">{y.name}</span>
                      <Badge tone={y.isCurrent ? 'success' : 'neutral'}>{y.isCurrent ? 'CURRENT' : 'ARCHIVED'}</Badge>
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
