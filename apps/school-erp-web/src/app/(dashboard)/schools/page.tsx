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

const createSchoolFormSchema = z.object({
  name: z.string().trim().min(2, 'School name is required').max(150),
  code: z
    .string()
    .trim()
    .min(2, 'School code is required')
    .max(20)
    .regex(/^[A-Z0-9_-]+$/, 'Uppercase letters, numbers, - or _ only'),
  primaryBoard: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']),
  affiliationNo: z.string().trim().max(50).optional(),
});

type CreateSchoolForm = z.infer<typeof createSchoolFormSchema>;

interface SchoolItem {
  id: string;
  name: string;
  code: string;
  primaryBoard: string;
  affiliationNo?: string | null;
  campuses?: Array<{ id: string; name: string }>;
}

export default function SchoolsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editingSchool, setEditingSchool] = useState<SchoolItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editBoard, setEditBoard] = useState('CBSE');
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSchoolForm>({
    resolver: zodResolver(createSchoolFormSchema),
    defaultValues: { primaryBoard: 'CBSE' },
  });

  const loadSchools = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<SchoolItem[]>('/schools');
      setSchools(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load schools');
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
    void loadSchools();
  }, [loadSchools, router]);

  const onCreateSchool = async (values: CreateSchoolForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await schoolErpApi.post<SchoolItem>('/schools', values);
      setSuccessMsg(`School "${created.name}" (${created.primaryBoard}) created.`);
      reset({ primaryBoard: 'CBSE' });
      await loadSchools();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create school');
    }
  };

  const onSaveEdit = async () => {
    if (!editingSchool) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/schools/${editingSchool.id}`, {
        name: editName,
        primaryBoard: editBoard,
      });
      setSuccessMsg(`School "${editName}" updated.`);
      setEditingSchool(null);
      await loadSchools();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update school');
    }
  };

  const onDeleteSchool = async (id: string, name: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/schools/${id}`);
      setSuccessMsg(`School "${name}" deleted.`);
      await loadSchools();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete school');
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
        { label: 'Schools & Campuses', href: '/schools', active: true },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Schools & Campuses</h1>
          <p className="text-sm text-slate-500">Create, edit, and manage schools and boards (CBSE/ICSE/GSEB/State).</p>
        </div>

        {successMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => void loadSchools()} className="px-3 py-1 text-xs">Retry</Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Add School" description="Register a school under this organization" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateSchool)} className="space-y-3.5">
              <InputField label="School Name" placeholder="Shivvilon High School" error={errors.name?.message} {...register('name')} />
              <InputField label="School Code" placeholder="SHS-01" error={errors.code?.message} {...register('code')} />
              <div className="space-y-1.5">
                <label htmlFor="primaryBoard" className="block text-sm font-medium text-slate-700">Primary Board</label>
                <select
                  id="primaryBoard"
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  {...register('primaryBoard')}
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="GSEB">GSEB</option>
                  <option value="STATE_BOARD">State Board</option>
                  <option value="IB">IB</option>
                  <option value="CAMBRIDGE">Cambridge</option>
                </select>
              </div>
              <InputField label="Affiliation No (Optional)" placeholder="430123" error={errors.affiliationNo?.message} {...register('affiliationNo')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">Create School</Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {editingSchool && (
              <Card title={`Edit School: ${editingSchool.code}`}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InputField label="School Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Primary Board</label>
                    <select
                      value={editBoard}
                      onChange={(e) => setEditBoard(e.target.value)}
                      className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="CBSE">CBSE</option>
                      <option value="ICSE">ICSE</option>
                      <option value="GSEB">GSEB</option>
                      <option value="STATE_BOARD">State Board</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => void onSaveEdit()}>Save</Button>
                  <Button variant="secondary" onClick={() => setEditingSchool(null)}>Cancel</Button>
                </div>
              </Card>
            )}

            <Card title="Registered Schools" description="Schools belonging to your active tenant">
              {loading ? (
                <div className="space-y-3">
                  <div className="h-12 animate-pulse rounded-md bg-slate-100" />
                  <div className="h-12 animate-pulse rounded-md bg-slate-100" />
                </div>
              ) : schools.length === 0 ? (
                <EmptyState title="No schools configured yet" description="Add your first school using the form to begin setting up campuses and academic years." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {schools.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="font-medium text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-500">
                          Code: {s.code} {s.affiliationNo ? `• Affiliation: ${s.affiliationNo}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="info">{s.primaryBoard}</Badge>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setEditingSchool(s);
                            setEditName(s.name);
                            setEditBoard(s.primaryBoard);
                          }}
                          className="px-2.5 py-1 text-xs"
                        >
                          Edit
                        </Button>
                        <Button variant="danger" onClick={() => void onDeleteSchool(s.id, s.name)} className="px-2.5 py-1 text-xs">
                          Delete
                        </Button>
                      </div>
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
