'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { indianPhoneSchema } from '@shivvilon/validation';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

const directStudentSchema = z.object({
  schoolId: z.string().min(1, 'School is required'),
  academicYearId: z.string().min(1, 'Academic year is required'),
  currentClassId: z.string().min(1, 'Class is required'),
  currentSectionId: z.string().optional(),
  fullName: z.string().trim().min(2).max(120),
  dateOfBirth: z.string().min(1, 'DOB is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  guardianName: z.string().trim().min(2).max(120),
  guardianRelation: z.enum(['FATHER', 'MOTHER', 'GUARDIAN']),
  guardianPhone: indianPhoneSchema,
  guardianEmail: z.string().email().optional().or(z.literal('')),
});

type DirectStudentForm = z.infer<typeof directStudentSchema>;

interface SchoolItem { id: string; name: string; code: string; }
interface StudentItem {
  id: string;
  admissionNumber: string;
  fullName: string;
  gender: string;
  status: string;
  currentClassId: string;
  academicYearId: string;
  guardians?: Array<{ relation: string; guardian: { fullName: string; phone: string } }>;
}

export default function StudentsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<DirectStudentForm>({
    resolver: zodResolver(directStudentSchema),
    defaultValues: { academicYearId: '2026-27', currentClassId: 'GRADE-1', gender: 'MALE', guardianRelation: 'FATHER' },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, stuRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<{ items: StudentItem[] }>('/students'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      setSchools(sList);
      if (sList[0]?.id) setValue('schoolId', sList[0].id);
      setStudents(stuRes.items ?? []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [router, setValue]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadData();
  }, [loadData, router]);

  const onCreateDirectStudent = async (values: DirectStudentForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const school = schools.find((s) => s.id === values.schoolId);
      const res = await schoolErpApi.post<{ student: StudentItem }>('/students/direct', {
        ...values,
        guardianEmail: values.guardianEmail || undefined,
        schoolCode: school?.code,
      });
      setSuccessMsg(`Student "${res.student.fullName}" registered with Admission No: ${res.student.admissionNumber}`);
      reset({ schoolId: values.schoolId, academicYearId: '2026-27', currentClassId: 'GRADE-1', gender: 'MALE', guardianRelation: 'FATHER' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register student');
    }
  };

  const onWithdrawTc = async (studentId: string, fullName: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const tc = await schoolErpApi.post<{ tcNumber: string }>(`/students/${studentId}/withdraw-tc`, {
        reason: 'Parent requested Transfer Certificate',
      });
      setSuccessMsg(`Transfer Certificate ${tc.tcNumber} issued for ${fullName}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue TC');
    }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={[
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics & Timetable', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students & Progress', href: '/students', active: true },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'Teacher Tasks & Progress', href: '/tasks' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Students & Direct Registration</h1>
          <p className="text-sm text-slate-500">Directly register students with complete guardian details, view profiles, and issue Transfer Certificates.</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Direct Student Registration" description="All required student & guardian fields" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateDirectStudent)} className="space-y-3">
              {schools.length > 0 ? (
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">School</label>
                  <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('schoolId')}>
                    {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                  </select>
                </div>
              ) : (
                <InputField label="School ID" error={errors.schoolId?.message} {...register('schoolId')} />
              )}
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Academic Year" error={errors.academicYearId?.message} {...register('academicYearId')} />
                <InputField label="Class" error={errors.currentClassId?.message} {...register('currentClassId')} />
              </div>
              <InputField label="Student Full Name" placeholder="Aarav Mehta" error={errors.fullName?.message} {...register('fullName')} />
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Date of Birth" type="date" error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Gender</label>
                  <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('gender')}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <InputField label="Guardian Name" placeholder="Kiran Mehta" error={errors.guardianName?.message} {...register('guardianName')} />
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Relation</label>
                  <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('guardianRelation')}>
                    <option value="FATHER">Father</option>
                    <option value="MOTHER">Mother</option>
                    <option value="GUARDIAN">Guardian</option>
                  </select>
                </div>
                <InputField label="Guardian Mobile" placeholder="9876543210" error={errors.guardianPhone?.message} {...register('guardianPhone')} />
              </div>
              <InputField label="Guardian Email (Optional)" type="email" placeholder="parent@example.com" error={errors.guardianEmail?.message} {...register('guardianEmail')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">Register Student</Button>
            </form>
          </Card>

          <Card title={`Enrolled Students (${students.length})`} className="lg:col-span-2">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : students.length === 0 ? (
              <EmptyState title="No students enrolled yet" description="Use Direct Registration on the left or approve an admission application." />
            ) : (
              <div className="divide-y divide-slate-200">
                {students.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <div className="font-medium text-slate-900">{s.fullName}</div>
                      <div className="text-xs text-slate-500">
                        Adm No: {s.admissionNumber} • {s.currentClassId} ({s.academicYearId})
                        {s.guardians?.[0] ? ` • Guardian: ${s.guardians[0].guardian.fullName} (${s.guardians[0].guardian.phone})` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={s.status === 'ACTIVE' ? 'success' : 'neutral'}>{s.status}</Badge>
                      {s.status === 'ACTIVE' && (
                        <Button variant="secondary" onClick={() => void onWithdrawTc(s.id, s.fullName)} className="px-2.5 py-1 text-xs">
                          Issue TC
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
