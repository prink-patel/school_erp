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
  schoolId: z.string().min(1, 'Please select or enter a School'),
  studentName: z.string().trim().min(2, 'Student name is required').max(120),
  targetClassId: z.string().trim().min(1, 'Target class is required'),
  guardianName: z.string().trim().min(2, 'Guardian name is required').max(120),
  guardianPhone: indianPhoneSchema,
});

type EnquiryForm = z.infer<typeof enquiryFormSchema>;

interface SchoolItem {
  id: string;
  name: string;
  code: string;
}

interface EnquiryItem {
  id: string;
  schoolId: string;
  studentName: string;
  targetClassId: string;
  guardianName: string;
  guardianPhone: string;
  status: string;
}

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
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryForm>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: { targetClassId: 'GRADE-1' },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schoolsRes, enquiriesRes, appsRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<EnquiryItem[]>('/admissions/enquiries'),
        schoolErpApi.get<ApplicationItem[]>('/admissions/applications'),
      ]);
      const schoolList = Array.isArray(schoolsRes) ? schoolsRes : [];
      setSchools(schoolList);
      if (schoolList[0]?.id) {
        setValue('schoolId', schoolList[0].id);
      }
      setEnquiries(Array.isArray(enquiriesRes) ? enquiriesRes : []);
      setApplications(Array.isArray(appsRes) ? appsRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load admissions data');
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
    void loadData();
  }, [loadData, router]);

  const onCreateEnquiry = async (values: EnquiryForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post('/admissions/enquiries', values);
      setSuccessMsg(`Enquiry captured successfully for "${values.studentName}".`);
      reset({ schoolId: values.schoolId, targetClassId: 'GRADE-1' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to capture enquiry');
    }
  };

  const onConvertToApplication = async (enq: EnquiryItem) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post('/admissions/applications', {
        schoolId: enq.schoolId,
        enquiryId: enq.id,
        academicYearId: '2026-27',
        targetClassId: enq.targetClassId,
        studentFullName: enq.studentName,
        dateOfBirth: '2019-05-15',
        gender: 'MALE',
        guardianName: enq.guardianName,
        guardianPhone: enq.guardianPhone,
      });
      setSuccessMsg(`Application submitted for "${enq.studentName}".`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert enquiry');
    }
  };

  const onDeleteEnquiry = async (id: string, studentName: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/admissions/enquiries/${id}`);
      setSuccessMsg(`Enquiry for "${studentName}" deleted.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete enquiry');
    }
  };

  const onApprove = async (applicationId: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/admissions/applications/${applicationId}/approve`, {});
      setSuccessMsg('Application approved and Student profile created.');
      await loadData();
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
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions', active: true },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'Teacher Tasks & Progress', href: '/tasks' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admissions</h1>
          <p className="text-sm text-slate-500">Capture enquiries, convert to applications, and approve student admissions.</p>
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
              {schools.length > 0 ? (
                <div className="space-y-1.5">
                  <label htmlFor="schoolId" className="block text-sm font-medium text-slate-700">
                    School
                  </label>
                  <select
                    id="schoolId"
                    className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    {...register('schoolId')}
                  >
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                  {errors.schoolId?.message && (
                    <p className="text-xs text-rose-600">{errors.schoolId.message}</p>
                  )}
                </div>
              ) : (
                <InputField label="School ID" placeholder="Create a school first or paste ID" error={errors.schoolId?.message} {...register('schoolId')} />
              )}
              <InputField label="Student Name" placeholder="Aarav Mehta" error={errors.studentName?.message} {...register('studentName')} />
              <InputField label="Target Class" placeholder="GRADE-1" error={errors.targetClassId?.message} {...register('targetClassId')} />
              <InputField label="Guardian Name" placeholder="Kiran Mehta" error={errors.guardianName?.message} {...register('guardianName')} />
              <InputField label="Guardian Mobile" placeholder="9876543210" error={errors.guardianPhone?.message} {...register('guardianPhone')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Save Enquiry
              </Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card title="Captured Enquiries">
              {loading ? (
                <div className="h-16 animate-pulse rounded-md bg-slate-100" />
              ) : enquiries.length === 0 ? (
                <EmptyState
                  title="No enquiries captured yet"
                  description="Fill out the form on the left to capture your first admission enquiry."
                />
              ) : (
                <div className="divide-y divide-slate-200">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium text-slate-900">{enq.studentName}</div>
                        <div className="text-xs text-slate-500">
                          Class: {enq.targetClassId} • {enq.guardianName} ({enq.guardianPhone})
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={enq.status === 'CONVERTED' ? 'success' : 'info'}>{enq.status}</Badge>
                        {enq.status !== 'CONVERTED' && (
                          <Button
                            variant="secondary"
                            onClick={() => void onConvertToApplication(enq)}
                            className="px-3 py-1.5 text-xs"
                          >
                            Convert to Application
                          </Button>
                        )}
                        <Button
                          variant="danger"
                          onClick={() => void onDeleteEnquiry(enq.id, enq.studentName)}
                          className="px-2.5 py-1.5 text-xs"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Admission Applications">
              {loading ? (
                <div className="h-16 animate-pulse rounded-md bg-slate-100" />
              ) : applications.length === 0 ? (
                <EmptyState
                  title="No applications submitted yet"
                  description="Convert a captured enquiry above to submit an admission application."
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
      </div>
    </DashboardShell>
  );
}
