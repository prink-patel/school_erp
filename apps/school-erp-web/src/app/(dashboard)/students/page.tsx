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
import { getSchoolErpNav } from '@/lib/nav';

const directStudentSchema = z.object({
  schoolId: z.string().min(1, 'School is required'),
  academicYearId: z.string().min(1, 'Academic year is required'),
  currentClassId: z.string().min(1, 'Dhoran / Standard is required'),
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
interface ClassItem { id: string; name: string; sections: Array<{ id: string; name: string; classNumber?: string | null }>; }
interface StudentItem {
  id: string;
  admissionNumber: string;
  fullName: string;
  gender: string;
  status: string;
  currentClassId: string;
  currentSectionId?: string | null;
  academicYearId: string;
  guardians?: Array<{ relation: string; guardian: { fullName: string; phone: string; email?: string } }>;
}
interface ComplaintItem { id: string; category: string; severity: string; description: string; status: string; }
interface ResultItem { id: string; examId: string; totalObtained: number; totalMax: number; percentage: number; overallGrade: string; resultStatus: string; }
interface HomeworkItem { id: string; title: string; dueDate: string; }

export default function StudentsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Student 360 & History inspector
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);
  const [filterDhoran, setFilterDhoran] = useState<string>('ALL');
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [editStudentName, setEditStudentName] = useState('');
  const [lessons, setLessons] = useState<HomeworkItem[]>([]);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<DirectStudentForm>({
    resolver: zodResolver(directStudentSchema),
    defaultValues: { academicYearId: '2026-27', gender: 'MALE', guardianRelation: 'FATHER' },
  });

  const watchedClassId = watch('currentClassId');
  const availableSections = classes.find((c) => c.id === watchedClassId || c.name === watchedClassId)?.sections ?? [];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, clsRes, stuRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<ClassItem[]>('/academics/classes'),
        schoolErpApi.get<{ items: StudentItem[] }>('/students'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const cList = Array.isArray(clsRes) ? clsRes : [];
      setSchools(sList);
      setClasses(cList);
      if (sList[0]?.id) setValue('schoolId', sList[0].id);
      if (cList[0]?.id) setValue('currentClassId', cList[0].id);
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

  const inspectStudent = async (stu: StudentItem) => {
    setSelectedStudent(stu);
    try {
      const [cmpRes, resRes, hwRes] = await Promise.all([
        schoolErpApi.get<ComplaintItem[]>(`/academics/complaints?studentId=${stu.id}`),
        schoolErpApi.get<ResultItem[]>(`/exams/student/${stu.id}/results`),
        schoolErpApi.get<HomeworkItem[]>('/academics/homework'),
      ]);
      setComplaints(Array.isArray(cmpRes) ? cmpRes : []);
      setResults(Array.isArray(resRes) ? resRes : []);
      setLessons(Array.isArray(hwRes) ? hwRes : []);
    } catch {
      // Non-fatal
    }
  };

  const onCreateDirectStudent = async (values: DirectStudentForm) => {
    setError(null); setSuccessMsg(null);
    try {
      const school = schools.find((s) => s.id === values.schoolId);
      const res = await schoolErpApi.post<{ student: StudentItem }>('/students/direct', {
        ...values,
        guardianEmail: values.guardianEmail || undefined,
        schoolCode: school?.code,
      });
      setSuccessMsg(`Student "${res.student.fullName}" registered (${res.student.admissionNumber}).`);
      reset({ schoolId: values.schoolId, academicYearId: '2026-27', currentClassId: values.currentClassId, gender: 'MALE', guardianRelation: 'FATHER' });
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to register student'); }
  };

  const filteredStudents = filterDhoran === 'ALL' ? students : students.filter((s) => s.currentClassId === filterDhoran);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/students')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student 360°, Dhoran Sitting & History</h1>
            <p className="text-sm text-slate-500">Register students with Dhoran & Class Sitting, inspect Parents Info, Lessons, Complaints, Marks & Multi-Standard History.</p>
          </div>
          <select value={filterDhoran} onChange={(e) => setFilterDhoran(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="ALL">All Dhoran / Standards</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Direct Student Registration" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateDirectStudent)} className="space-y-3">
              {schools.length > 0 && (
                <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('schoolId')}>
                  {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select>
              )}
              {classes.length > 0 ? (
                <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('currentClassId')}>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              ) : (
                <InputField label="Dhoran / Standard" placeholder="Dhoran 1" error={errors.currentClassId?.message} {...register('currentClassId')} />
              )}
              {availableSections.length > 0 && (
                <select className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('currentSectionId')}>
                  <option value="">Assign Class Sitting...</option>
                  {availableSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>{sec.classNumber ?? 'Room'} (Div {sec.name})</option>
                  ))}
                </select>
              )}
              <InputField label="Student Full Name" placeholder="Aarav Mehta" error={errors.fullName?.message} {...register('fullName')} />
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Date of Birth" type="date" error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />
                <select className="mt-6 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" {...register('gender')}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <InputField label="Parent / Guardian Name" placeholder="Kiran Mehta" error={errors.guardianName?.message} {...register('guardianName')} />
              <InputField label="Parent Mobile" placeholder="9876543210" error={errors.guardianPhone?.message} {...register('guardianPhone')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">Register Student</Button>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {selectedStudent && (
              <Card title={`Student 360° Profile: ${selectedStudent.fullName} (${selectedStudent.admissionNumber})`} actions={<Button variant="secondary" onClick={() => setSelectedStudent(null)} className="px-2.5 py-1 text-xs">Close</Button>}>
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <div className="font-semibold text-slate-800">Dhoran & Class Sitting</div>
                    <p className="text-slate-600">
                      Dhoran: {classes.find((c) => c.id === selectedStudent.currentClassId)?.name ?? selectedStudent.currentClassId} • Year: {selectedStudent.academicYearId}
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Parents Info</div>
                    <p className="text-slate-600">
                      {selectedStudent.guardians?.[0]
                        ? `${selectedStudent.guardians[0].guardian.fullName} (${selectedStudent.guardians[0].relation}) • ${selectedStudent.guardians[0].guardian.phone}`
                        : 'No guardian linked'}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-semibold text-slate-900">Marks History ({results.length})</div>
                    {results.length === 0 ? <p className="mt-1 text-slate-500">No published exams yet.</p> : results.map((r) => (
                      <div key={r.id} className="mt-1">{r.totalObtained}/{r.totalMax} ({r.percentage}%) — {r.overallGrade} ({r.resultStatus})</div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-semibold text-slate-900">Complaints ({complaints.length})</div>
                    {complaints.length === 0 ? <p className="mt-1 text-slate-500">No complaints recorded.</p> : complaints.map((c) => (
                      <div key={c.id} className="mt-1">[{c.severity}] {c.description} ({c.status})</div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-semibold text-slate-900">Lessons / Homework ({lessons.length})</div>
                    {lessons.slice(0, 3).map((l) => <div key={l.id} className="mt-1">{l.title} (Due {l.dueDate.slice(0, 10)})</div>)}
                  </div>
                </div>
              </Card>
            )}

            <Card title={`Enrolled Students (${filteredStudents.length})`}>
              {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : filteredStudents.length === 0 ? (
                <EmptyState title="No students found" description="Register a student on the left or change the Dhoran filter." />
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredStudents.map((s) => {
                    const dhoran = classes.find((c) => c.id === s.currentClassId)?.name ?? s.currentClassId;
                    return (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div>
                          {editingStudent?.id === s.id ? (
                            <div className="flex items-center gap-2">
                              <input value={editStudentName} onChange={(e) => setEditStudentName(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-sm" />
                              <Button
                                size="sm"
                                onClick={async () => {
                                  await schoolErpApi.patch(`/students/${s.id}`, { fullName: editStudentName.trim() });
                                  setEditingStudent(null);
                                  setSuccessMsg('Student updated.');
                                  await loadData();
                                }}
                              >
                                Save
                              </Button>
                              <Button size="sm" variant="secondary" onClick={() => setEditingStudent(null)}>Cancel</Button>
                            </div>
                          ) : (
                            <>
                              <div className="font-medium text-slate-900">{s.fullName}</div>
                              <div className="text-xs text-slate-500">Adm No: {s.admissionNumber} • {dhoran}</div>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone={s.status === 'ACTIVE' ? 'success' : 'neutral'}>{s.status}</Badge>
                          <Button variant="secondary" onClick={() => void inspectStudent(s)} className="px-2.5 py-1 text-xs">View 360°</Button>
                          <Button variant="secondary" onClick={() => { setEditingStudent(s); setEditStudentName(s.fullName); }} className="px-2.5 py-1 text-xs">Edit</Button>
                          <Button variant="danger" onClick={async () => { await schoolErpApi.delete(`/students/${s.id}`); setSuccessMsg('Student deleted.'); await loadData(); }} className="px-2.5 py-1 text-xs">Delete</Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
