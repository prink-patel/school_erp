'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { formatPaiseToINR, rupeesToPaise } from '@shivvilon/shared-types';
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

const createFeeStructureFormSchema = z.object({
  schoolId: z.string().min(1, 'School is required'),
  academicYearId: z.string().min(1, 'Academic Year is required'),
  classId: z.string().min(1, 'Class is required'),
  name: z.string().trim().min(2).max(120),
  amountRupees: z.coerce.number().positive('Amount must be greater than 0'),
});

type CreateFeeStructureForm = z.infer<typeof createFeeStructureFormSchema>;

interface SchoolItem { id: string; name: string; code: string; }
interface FeeStructureItem { id: string; name: string; totalPaise: number; classId: string; }

export default function FinancePage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [structures, setStructures] = useState<FeeStructureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<FeeStructureItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editRupees, setEditRupees] = useState('');
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateFeeStructureForm>({
    resolver: zodResolver(createFeeStructureFormSchema),
    defaultValues: { academicYearId: '2026-27', classId: 'GRADE-1' },
  });

  const loadStructures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schoolsRes, feeRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<FeeStructureItem[]>('/finance/fee-structures'),
      ]);
      const schoolList = Array.isArray(schoolsRes) ? schoolsRes : [];
      setSchools(schoolList);
      if (schoolList[0]?.id) setValue('schoolId', schoolList[0].id);
      setStructures(Array.isArray(feeRes) ? feeRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load fee structures');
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
    void loadStructures();
  }, [loadStructures, router]);

  const onCreateFeeStructure = async (values: CreateFeeStructureForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const totalPaise = rupeesToPaise(values.amountRupees);
      const created = await schoolErpApi.post<FeeStructureItem>('/finance/fee-structures', {
        schoolId: values.schoolId,
        academicYearId: values.academicYearId,
        classId: values.classId,
        name: values.name,
        totalPaise,
      });
      setSuccessMsg(`Fee structure "${created.name}" (${formatPaiseToINR(created.totalPaise)}) created.`);
      reset({ schoolId: values.schoolId, academicYearId: '2026-27', classId: 'GRADE-1' });
      await loadStructures();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create fee structure');
    }
  };

  const onSaveEdit = async () => {
    if (!editing) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/finance/fee-structures/${editing.id}`, {
        name: editName,
        totalPaise: rupeesToPaise(Number(editRupees)),
      });
      setSuccessMsg(`Fee structure "${editName}" updated.`);
      setEditing(null);
      await loadStructures();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update fee structure');
    }
  };

  const onDelete = async (id: string, name: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/finance/fee-structures/${id}`);
      setSuccessMsg(`Fee structure "${name}" deleted.`);
      await loadStructures();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete fee structure');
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
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance', active: true },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Fees & Finance</h1>
          <p className="text-sm text-slate-500">Create, edit, and delete fee structures (stored in exact integer paise).</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="New Fee Structure" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateFeeStructure)} className="space-y-3.5">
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
              <InputField label="Academic Year" placeholder="2026-27" error={errors.academicYearId?.message} {...register('academicYearId')} />
              <InputField label="Class" placeholder="GRADE-1" error={errors.classId?.message} {...register('classId')} />
              <InputField label="Plan Name" placeholder="Annual Tuition Fee - Grade 1" error={errors.name?.message} {...register('name')} />
              <InputField label="Total Amount (INR)" type="number" step="0.01" placeholder="25000.00" error={errors.amountRupees?.message} {...register('amountRupees')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">Create Fee Structure</Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {editing && (
              <Card title="Edit Fee Structure">
                <div className="grid gap-3 sm:grid-cols-2">
                  <InputField label="Plan Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <InputField label="Amount (INR)" type="number" step="0.01" value={editRupees} onChange={(e) => setEditRupees(e.target.value)} />
                </div>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => void onSaveEdit()}>Save</Button>
                  <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              </Card>
            )}

            <Card title="Configured Fee Structures">
              {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : structures.length === 0 ? (
                <EmptyState title="No fee structures configured" description="Create a fee structure on the left to assign student fee ledgers." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {structures.map((fs) => (
                    <div key={fs.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="font-medium text-slate-900">{fs.name}</div>
                        <div className="text-xs text-slate-500">Class: {fs.classId}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="info">{formatPaiseToINR(fs.totalPaise)}</Badge>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setEditing(fs);
                            setEditName(fs.name);
                            setEditRupees(String(fs.totalPaise / 100));
                          }}
                          className="px-2.5 py-1 text-xs"
                        >
                          Edit
                        </Button>
                        <Button variant="danger" onClick={() => void onDelete(fs.id, fs.name)} className="px-2.5 py-1 text-xs">Delete</Button>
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
