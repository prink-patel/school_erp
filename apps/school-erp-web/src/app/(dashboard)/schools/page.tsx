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
  code: z.string().trim().min(2).max(20).regex(/^[A-Z0-9_-]+$/, 'Uppercase letters, numbers, - or _ only'),
  primaryBoard: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']),
  affiliationNo: z.string().trim().max(50).optional(),
});

type CreateSchoolForm = z.infer<typeof createSchoolFormSchema>;

interface CampusItem { id: string; name: string; code: string; city: string; state: string; }
interface SchoolItem {
  id: string;
  name: string;
  code: string;
  primaryBoard: string;
  affiliationNo?: string | null;
  campuses?: CampusItem[];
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
  const [campusSchoolId, setCampusSchoolId] = useState<string>('');
  const [campusName, setCampusName] = useState('');
  const [campusCode, setCampusCode] = useState('');
  const [campusCity, setCampusCity] = useState('');
  const [campusState, setCampusState] = useState('');
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CreateSchoolForm>({
    resolver: zodResolver(createSchoolFormSchema),
    defaultValues: { primaryBoard: 'CBSE' },
  });

  const loadSchools = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<SchoolItem[]>('/schools');
      const list = Array.isArray(res) ? res : [];
      setSchools(list);
      if (list[0]?.id && !campusSchoolId) setCampusSchoolId(list[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load schools');
    } finally {
      setLoading(false);
    }
  }, [campusSchoolId, router]);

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

  const onAddCampus = async () => {
    if (!campusSchoolId || !campusName || !campusCode || !campusCity || !campusState) {
      setError('Please fill all campus fields (Name, Code, City, State).');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/schools/${campusSchoolId}/campuses`, {
        name: campusName,
        code: campusCode.toUpperCase(),
        city: campusCity,
        state: campusState,
      });
      setSuccessMsg(`Campus "${campusName}" added.`);
      setCampusName('');
      setCampusCode('');
      setCampusCity('');
      setCampusState('');
      await loadSchools();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add campus');
    }
  };

  const onSaveEdit = async () => {
    if (!editingSchool) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/schools/${editingSchool.id}`, { name: editName, primaryBoard: editBoard });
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
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Schools & Campuses', href: '/schools', active: true },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics & Timetable', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students & Progress', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'Teacher Tasks & Progress', href: '/tasks' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Multi-School & Campus Management</h1>
          <p className="text-sm text-slate-500">Manage multiple schools, educational boards, and physical campuses under your SaaS account.</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <Card title="Add School" description="Register a new school">
              <form onSubmit={handleSubmit(onCreateSchool)} className="space-y-3">
                <InputField label="School Name" placeholder="Shivvilon High School" error={errors.name?.message} {...register('name')} />
                <InputField label="School Code" placeholder="SHS-01" error={errors.code?.message} {...register('code')} />
                <div className="space-y-1.5">
                  <label htmlFor="primaryBoard" className="block text-sm font-medium text-slate-700">Primary Board</label>
                  <select id="primaryBoard" className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" {...register('primaryBoard')}>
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

            {schools.length > 0 && (
              <Card title="Add Campus" description="Attach a physical campus to a school">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">School</label>
                    <select value={campusSchoolId} onChange={(e) => setCampusSchoolId(e.target.value)} className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                      {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                    </select>
                  </div>
                  <InputField label="Campus Name" placeholder="Main Campus" value={campusName} onChange={(e) => setCampusName(e.target.value)} />
                  <InputField label="Campus Code" placeholder="CMP-01" value={campusCode} onChange={(e) => setCampusCode(e.target.value)} />
                  <div className="grid grid-cols-2 gap-2">
                    <InputField label="City" placeholder="Ahmedabad" value={campusCity} onChange={(e) => setCampusCity(e.target.value)} />
                    <InputField label="State" placeholder="Gujarat" value={campusState} onChange={(e) => setCampusState(e.target.value)} />
                  </div>
                  <Button onClick={() => void onAddCampus()} className="w-full">Add Campus</Button>
                </div>
              </Card>
            )}
          </div>

          <div className="space-y-6 lg:col-span-2">
            {editingSchool && (
              <Card title={`Edit School: ${editingSchool.code}`}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <InputField label="School Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Primary Board</label>
                    <select value={editBoard} onChange={(e) => setEditBoard(e.target.value)} className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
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

            <Card title="Registered Schools & Campuses">
              {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : schools.length === 0 ? (
                <EmptyState title="No schools configured yet" description="Add your first school using the form on the left." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {schools.map((s) => (
                    <div key={s.id} className="space-y-2 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-slate-900">{s.name}</div>
                          <div className="text-xs text-slate-500">Code: {s.code} {s.affiliationNo ? `• Affiliation: ${s.affiliationNo}` : ''}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone="info">{s.primaryBoard}</Badge>
                          <Button variant="secondary" onClick={() => { setEditingSchool(s); setEditName(s.name); setEditBoard(s.primaryBoard); }} className="px-2.5 py-1 text-xs">Edit</Button>
                          <Button variant="danger" onClick={() => void onDeleteSchool(s.id, s.name)} className="px-2.5 py-1 text-xs">Delete</Button>
                        </div>
                      </div>
                      {s.campuses && s.campuses.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-2">
                          {s.campuses.map((c) => (
                            <Badge key={c.id} tone="neutral">{c.name} ({c.city})</Badge>
                          ))}
                        </div>
                      )}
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
