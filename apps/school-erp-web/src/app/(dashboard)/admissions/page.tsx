'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { indianPhoneSchema } from '@shivvilon/validation';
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

const enquiryFormSchema = z.object({
  schoolId: z.string().min(1, 'School ID is required'),
  studentName: z.string().trim().min(2).max(120),
  targetClassId: z.string().min(1, 'Class ID is required'),
  guardianName: z.string().trim().min(2).max(120),
  guardianPhone: indianPhoneSchema,
});

type EnquiryForm = z.infer<typeof enquiryFormSchema>;

interface ApplicationItem {
  id: string;
  applicationNumber: string;
  studentFullName: string;
  guardianName: string;
  guardianPhone: string;
  status: string;
}

export default function AdmissionsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryForm>({
    resolver: zodResolver(enquiryFormSchema),
  });

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<ApplicationItem[]>('/admissions/applications');
      setApplications(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load applications');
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
    void loadApplications();
  }, [loadApplications, router]);

  const onCreateEnquiry = async (values: EnquiryForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post('/admissions/enquiries', values);
      setSuccessMsg(`Enquiry captured for ${values.studentName}.`);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to capture enquiry');
    }
  };

  const onApprove = async (applicationId: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/admissions/applications/${applicationId}/approve`, {});
      setSuccessMsg('Application approved and Student profile created.');
      await loadApplications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve application');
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
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions', active: true },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admissions</h1>
          <p className="text-sm text-slate-500">Capture enquiries and approve student admission applications.</p>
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
          <Card title="New Admission Enquiry" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateEnquiry)} className="space-y-3.5">
              <InputField label="School ID" placeholder="School UUID" error={errors.schoolId?.message} {...register('schoolId')} />
              <InputField label="Student Name" placeholder="Aarav Mehta" error={errors.studentName?.message} {...register('studentName')} />
              <InputField label="Target Class ID" placeholder="Class UUID" error={errors.targetClassId?.message} {...register('targetClassId')} />
              <InputField label="Guardian Name" placeholder="Kiran Mehta" error={errors.guardianName?.message} {...register('guardianName')} />
              <InputField label="Guardian Mobile" placeholder="9876543210" error={errors.guardianPhone?.message} {...register('guardianPhone')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Save Enquiry
              </Button>
            </form>
          </Card>

          <Card title="Admission Applications" className="lg:col-span-2">
            {loading ? (
              <div className="space-y-3">
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
              </div>
            ) : applications.length === 0 ? (
              <EmptyState
                title="No applications submitted yet"
                description="Submitted admission applications will appear here for verification and approval."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {applications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{app.studentFullName}</div>
                      <div className="text-xs text-slate-500">
                        {app.applicationNumber} • {app.guardianName} ({app.guardianPhone})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={app.status === 'APPROVED' ? 'success' : 'warning'}>{app.status}</Badge>
                      {app.status !== 'APPROVED' && (
                        <Button
                          variant="primary"
                          onClick={() => void onApprove(app.id)}
                          className="px-3 py-1.5 text-xs"
                        >
                          Approve
                        </Button>
                      )}
                    </div>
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
