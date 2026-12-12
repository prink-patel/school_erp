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
  schoolId: z.string().min(1, 'School ID is required'),
  academicYearId: z.string().min(1, 'Academic Year ID is required'),
  classId: z.string().min(1, 'Class ID is required'),
  name: z.string().trim().min(2).max(120),
  amountRupees: z.coerce.number().positive('Amount must be greater than 0'),
});

type CreateFeeStructureForm = z.infer<typeof createFeeStructureFormSchema>;

interface FeeStructureItem {
  id: string;
  name: string;
  totalPaise: number;
  classId: string;
}

export default function FinancePage() {
  const router = useRouter();
  const [structures, setStructures] = useState<FeeStructureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateFeeStructureForm>({
    resolver: zodResolver(createFeeStructureFormSchema),
  });

  const loadStructures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<FeeStructureItem[]>('/finance/fee-structures');
      setStructures(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load fee structures');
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
      setSuccessMsg(
        `Fee structure "${created.name}" (${formatPaiseToINR(created.totalPaise)}) created.`,
      );
      reset();
      await loadStructures();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create fee structure');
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
          <p className="text-sm text-slate-500">
            Configure fee structures (stored in exact integer paise) and Razorpay/counter collections.
          </p>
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
          <Card title="New Fee Structure" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateFeeStructure)} className="space-y-3.5">
              <InputField label="School ID" placeholder="School UUID" error={errors.schoolId?.message} {...register('schoolId')} />
              <InputField label="Academic Year ID" placeholder="Academic Year UUID" error={errors.academicYearId?.message} {...register('academicYearId')} />
              <InputField label="Class ID" placeholder="Class UUID" error={errors.classId?.message} {...register('classId')} />
              <InputField label="Plan Name" placeholder="Annual Tuition Fee - Grade 1" error={errors.name?.message} {...register('name')} />
              <InputField label="Total Amount (INR)" type="number" step="0.01" placeholder="25000.00" error={errors.amountRupees?.message} {...register('amountRupees')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Create Fee Structure
              </Button>
            </form>
          </Card>

          <Card title="Configured Fee Structures" className="lg:col-span-2">
            {loading ? (
              <div className="h-16 animate-pulse rounded-md bg-slate-100" />
            ) : structures.length === 0 ? (
              <EmptyState
                title="No fee structures configured"
                description="Create a fee structure on the left to assign student fee ledgers."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {structures.map((fs) => (
                  <div key={fs.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{fs.name}</div>
                      <div className="text-xs text-slate-500">Class ID: {fs.classId}</div>
                    </div>
                    <Badge tone="info">{formatPaiseToINR(fs.totalPaise)}</Badge>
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
