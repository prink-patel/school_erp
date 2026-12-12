'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

interface SchoolItem { id: string; name: string; code: string; }
interface YearItem { id: string; name: string; isCurrent: boolean; }
interface SectionItem { id: string; name: string; classNumber?: string | null; capacity: number; }
interface ClassItem { id: string; name: string; boardType: string; sections: SectionItem[]; }
interface SubjectItem { id: string; classId?: string | null; name: string; code: string; category: string; }
interface UserItem { id: string; fullName: string; email: string; role: string; }
interface LectureItem {
  id: string;
  teacherUserId: string;
  classId: string;
  sectionId?: string | null;
  subjectId: string;
  lectureDate: string;
  periodNumber: number;
  topicPlanned: string;
  topicCovered?: string | null;
  status: string;
  remarks?: string | null;
}

export default function AcademicsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [years, setYears] = useState<YearItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<UserItem[]>([]);
  const [lectures, setLectures] = useState<LectureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Forms state
  const [schoolId, setSchoolId] = useState('');
  const [yearName, setYearName] = useState('2026-27');
  const [dhoranName, setDhoranName] = useState('');
  const [selectedYearId, setSelectedYearId] = useState('');
  const [sittingClassId, setSittingClassId] = useState('');
  const [divisionName, setDivisionName] = useState('A');
  const [classNumber, setClassNumber] = useState('Room 101');
  const [subjectClassId, setSubjectClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');

  // Lecture assignment state
  const [lecTeacherId, setLecTeacherId] = useState('');
  const [lecClassId, setLecClassId] = useState('');
  const [lecSubjectId, setLecSubjectId] = useState('');
  const [lecDate, setLecDate] = useState(new Date().toISOString().slice(0, 10));
  const [lecPeriod, setLecPeriod] = useState(1);
  const [lecTopic, setLecTopic] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, yrRes, clsRes, subRes, usrRes, lecRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<YearItem[]>('/academics/years'),
        schoolErpApi.get<ClassItem[]>('/academics/classes'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
        schoolErpApi.get<{ items: UserItem[] }>('/users'),
        schoolErpApi.get<LectureItem[]>('/academics/lectures'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const yList = Array.isArray(yrRes) ? yrRes : [];
      const cList = Array.isArray(clsRes) ? clsRes : [];
      const subList = Array.isArray(subRes) ? subRes : [];
      const tList = (usrRes.items ?? []).filter((u) => u.role === 'TEACHER' || u.role === 'CLASS_TEACHER');

      setSchools(sList);
      setYears(yList);
      setClasses(cList);
      setSubjects(subList);
      setTeachers(tList);
      setLectures(Array.isArray(lecRes) ? lecRes : []);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (yList[0]?.id && !selectedYearId) setSelectedYearId(yList[0].id);
      if (cList[0]?.id && !sittingClassId) setSittingClassId(cList[0].id);
      if (cList[0]?.id && !subjectClassId) setSubjectClassId(cList[0].id);
      if (cList[0]?.id && !lecClassId) setLecClassId(cList[0].id);
      if (subList[0]?.id && !lecSubjectId) setLecSubjectId(subList[0].id);
      if (tList[0]?.id && !lecTeacherId) setLecTeacherId(tList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load academics');
    } finally {
      setLoading(false);
    }
  }, [lecClassId, lecSubjectId, lecTeacherId, router, schoolId, selectedYearId, sittingClassId, subjectClassId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onCreateYear = async () => {
    if (!schoolId || !yearName) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/years', {
        schoolId,
        name: yearName,
        startDate: '2026-04-01',
        endDate: '2027-03-31',
        isCurrent: true,
      });
      setSuccessMsg(`Academic Year "${yearName}" created.`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create year'); }
  };

  const onCreateDhoran = async () => {
    if (!schoolId || !selectedYearId || !dhoranName) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/classes', { schoolId, academicYearId: selectedYearId, name: dhoranName });
      setSuccessMsg(`Standard / Dhoran "${dhoranName}" created.`);
      setDhoranName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create standard'); }
  };

  const onCreateSitting = async () => {
    if (!schoolId || !sittingClassId || !divisionName) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/academics/classes/${sittingClassId}/sections`, {
        schoolId,
        name: divisionName,
        classNumber,
      });
      setSuccessMsg(`Class Number "${classNumber}" (Div ${divisionName}) assigned for Dhoran sitting.`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign class sitting'); }
  };

  const onCreateSubject = async () => {
    if (!schoolId || !subjectName || !subjectCode) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/subjects', {
        schoolId,
        classId: subjectClassId || undefined,
        name: subjectName,
        code: subjectCode,
        category: 'CORE',
      });
      setSuccessMsg(`Subject "${subjectName}" mapped to selected Dhoran.`);
      setSubjectName(''); setSubjectCode('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create subject'); }
  };

  const onAssignLecture = async () => {
    if (!schoolId || !lecTeacherId || !lecClassId || !lecSubjectId || !lecTopic) {
      setError('Select Teacher, Dhoran, Subject, and Topic.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/lectures', {
        schoolId,
        teacherUserId: lecTeacherId,
        classId: lecClassId,
        subjectId: lecSubjectId,
        lectureDate: lecDate,
        periodNumber: Number(lecPeriod),
        topicPlanned: lecTopic,
      });
      setSuccessMsg(`Lecture "${lecTopic}" assigned to teacher.`);
      setLecTopic('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign lecture'); }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users' },
        { label: 'Academics & Timetable', href: '/academics', active: true },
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Standard (Dhoran), Class Sitting, Subjects & Lectures</h1>
            <p className="text-sm text-slate-500">School-wise Dhoran, Class Number sitting arrangement, Dhoran-wise Subjects, Lecture Assignment & Lecture Logs.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          )}
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-3">
          <Card title="1. Academic Year & Dhoran (Standard)">
            <div className="space-y-3">
              <div className="flex gap-2">
                <input value={yearName} onChange={(e) => setYearName(e.target.value)} placeholder="2026-27" className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm" />
                <Button onClick={() => void onCreateYear()} className="px-3 py-1.5 text-xs">+ Year</Button>
              </div>
              <select value={selectedYearId} onChange={(e) => setSelectedYearId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm">
                {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
              </select>
              <div className="flex gap-2">
                <input value={dhoranName} onChange={(e) => setDhoranName(e.target.value)} placeholder="Dhoran 1 / Std 1" className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm" />
                <Button onClick={() => void onCreateDhoran()} className="px-3 py-1.5 text-xs">+ Dhoran</Button>
              </div>
            </div>
          </Card>

          <Card title="2. Class Number & Dhoran Sitting">
            <div className="space-y-2.5">
              <select value={sittingClassId} onChange={(e) => setSittingClassId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm">
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Class Number / Room" value={classNumber} onChange={(e) => setClassNumber(e.target.value)} placeholder="Room 101" />
                <InputField label="Division" value={divisionName} onChange={(e) => setDivisionName(e.target.value)} placeholder="A" />
              </div>
              <Button onClick={() => void onCreateSitting()} className="w-full">Assign Class Sitting</Button>
              <div className="space-y-1 pt-1 text-xs text-slate-600">
                {classes.map((c) => (
                  <div key={c.id}>
                    <strong>{c.name}:</strong> {c.sections.map((s) => `${s.classNumber ?? 'Room'} (${s.name})`).join(', ') || 'No sitting'}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="3. Dhoran-wise Subjects">
            <div className="space-y-2.5">
              <select value={subjectClassId} onChange={(e) => setSubjectClassId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm">
                <option value="">All Standards</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <InputField label="Subject Name" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Mathematics" />
              <InputField label="Subject Code" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} placeholder="MATH-101" />
              <Button onClick={() => void onCreateSubject()} className="w-full">Add Subject</Button>
              <div className="divide-y divide-slate-100 pt-1 text-xs">
                {subjects.map((s) => {
                  const dhoran = classes.find((c) => c.id === s.classId)?.name ?? 'All';
                  return (
                    <div key={s.id} className="flex items-center justify-between py-1">
                      <span>{s.name} ({dhoran})</span>
                      <button onClick={() => void schoolErpApi.delete(`/academics/subjects/${s.id}`).then(() => loadAll())} className="text-rose-600 hover:underline">Delete</button>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>

        <Card title="4. Assign Lecture & Monitor Lecture Log" description="Assign lectures to teachers and monitor topics planned vs covered">
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={lecTeacherId} onChange={(e) => setLecTeacherId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </select>
            <select value={lecClassId} onChange={(e) => setLecClassId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={lecSubjectId} onChange={(e) => setLecSubjectId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <InputField label="Lecture Date" type="date" value={lecDate} onChange={(e) => setLecDate(e.target.value)} />
            <InputField label="Period #" type="number" value={lecPeriod} onChange={(e) => setLecPeriod(Number(e.target.value))} />
            <InputField label="Planned Topic" value={lecTopic} onChange={(e) => setLecTopic(e.target.value)} placeholder="Chapter 1: Numbers" />
          </div>
          <Button onClick={() => void onAssignLecture()} className="mt-3">Assign Lecture</Button>

          <div className="mt-5">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : lectures.length === 0 ? (
              <EmptyState title="No lectures logged yet" description="Assign a lecture above; teachers can log completion on the Teacher Portal (:3002)." />
            ) : (
              <div className="divide-y divide-slate-200">
                {lectures.map((l) => {
                  const tch = teachers.find((t) => t.id === l.teacherUserId)?.fullName ?? l.teacherUserId;
                  const cls = classes.find((c) => c.id === l.classId)?.name ?? l.classId;
                  const sub = subjects.find((s) => s.id === l.subjectId)?.name ?? l.subjectId;
                  return (
                    <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <div>
                        <div className="font-medium text-slate-900">{l.topicPlanned} — {cls} ({sub})</div>
                        <div className="text-xs text-slate-500">
                          Teacher: {tch} • {l.lectureDate.slice(0, 10)} P{l.periodNumber}
                          {l.topicCovered ? ` • Covered: ${l.topicCovered}` : ''}
                        </div>
                      </div>
                      <Badge tone={l.status === 'COMPLETED' ? 'success' : 'warning'}>{l.status}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
