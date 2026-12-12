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

const createExamFormSchema = z.object({
  schoolId: z.string().min(1, 'School ID is required'),
  academicYearId: z.string().min(1, 'Academic Year ID is required'),
  name: z.string().trim().min(2).max(120),
  examType: z.enum(['UNIT_TEST', 'TERM', 'HALF_YEARLY', 'ANNUAL']),
  boardType: z.enum(['CBSE', 'ICSE', 'GSEB', 'STATE_BOARD', 'IB', 'CAMBRIDGE']),
});

type CreateExamForm = z.infer<typeof createExamFormSchema>;

interface ExamItem {
  id: string;
  name: string;
  examType: string;
  boardType: string;
  status: string;
}

export default function ExaminationsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateExamForm>({
    resolver: zodResolver(createExamFormSchema),
    defaultValues: { examType: 'TERM', boardType: 'CBSE' },
  });

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schoolErpApi.get<ExamItem[]>('/exams');
      setExams(Array.isArray(res) ? res : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load exams');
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
    void loadExams();
  }, [loadExams, router]);

  const onCreateExam = async (values: CreateExamForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await schoolErpApi.post<ExamItem>('/exams', values);
      setSuccessMsg(`Exam "${created.name}" (${created.boardType}) created.`);
      reset({ examType: 'TERM', boardType: 'CBSE' });
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create exam');
    }
  };

  const onPublishExam = async (examId: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/exams/${examId}/publish`, {});
      setSuccessMsg('Exam results published and locked.');
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish exam');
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
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations', active: true },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Examinations & Results</h1>
          <p className="text-sm text-slate-500">
            Configure exams, board grading scales (CBSE/ICSE/GSEB), and publish immutable results.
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
          <Card title="Create Examination" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateExam)} className="space-y-3.5">
              <InputField label="School ID" placeholder="School UUID" error={errors.schoolId?.message} {...register('schoolId')} />
              <InputField label="Academic Year ID" placeholder="Academic Year UUID" error={errors.academicYearId?.message} {...register('academicYearId')} />
              <InputField label="Exam Name" placeholder="Half-Yearly Exam 2026" error={errors.name?.message} {...register('name')} />
              <div className="space-y-1.5">
                <label htmlFor="examType" className="block text-sm font-medium text-slate-700">
                  Exam Type
                </label>
                <select
                  id="examType"
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  {...register('examType')}
                >
                  <option value="UNIT_TEST">Unit Test</option>
                  <option value="TERM">Term</option>
                  <option value="HALF_YEARLY">Half-Yearly</option>
                  <option value="ANNUAL">Annual</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="boardType" className="block text-sm font-medium text-slate-700">
                  Grading Board
                </label>
                <select
                  id="boardType"
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  {...register('boardType')}
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="GSEB">GSEB</option>
                  <option value="STATE_BOARD">State Board</option>
                </select>
              </div>
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Create Exam
              </Button>
            </form>
          </Card>

          <Card title="Exam Cycles" className="lg:col-span-2">
            {loading ? (
              <div className="h-16 animate-pulse rounded-md bg-slate-100" />
            ) : exams.length === 0 ? (
              <EmptyState
                title="No examinations scheduled"
                description="Create an examination cycle on the left to enter marks and publish report cards."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {exams.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{ex.name}</div>
                      <div className="text-xs text-slate-500">
                        {ex.examType} • {ex.boardType}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={ex.status === 'PUBLISHED' ? 'success' : 'warning'}>{ex.status}</Badge>
                      {ex.status !== 'PUBLISHED' && (
                        <Button
                          variant="primary"
                          onClick={() => void onPublishExam(ex.id)}
                          className="px-3 py-1.5 text-xs"
                        >
                          Publish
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
