'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

interface SchoolItem { id: string; name: string; code: string; }
interface YearItem { id: string; name: string; isCurrent: boolean; }
interface SectionItem { id: string; name: string; capacity: number; }
interface ClassItem { id: string; name: string; boardType: string; sections: SectionItem[]; }
interface SubjectItem { id: string; name: string; code: string; category: string; }
interface UserItem { id: string; fullName: string; email: string; role: string; }
interface TimetableItem {
  id: string;
  sectionId: string;
  subjectId: string;
  teacherUserId: string;
  scheduleMode: string;
  dayOfWeek: number;
  periodNumber: number;
  startTime: string;
  endTime: string;
  room?: string;
}

const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function AcademicsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [years, setYears] = useState<YearItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<UserItem[]>([]);
  const [slots, setSlots] = useState<TimetableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Forms state
  const [schoolId, setSchoolId] = useState('');
  const [yearName, setYearName] = useState('2026-27');
  const [className, setClassName] = useState('');
  const [selectedYearId, setSelectedYearId] = useState('');
  const [sectionClassId, setSectionClassId] = useState('');
  const [sectionName, setSectionName] = useState('A');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');

  // Hybrid Timetable state
  const [ttSectionId, setTtSectionId] = useState('');
  const [ttSubjectId, setTtSubjectId] = useState('');
  const [ttTeacherId, setTtTeacherId] = useState('');
  const [ttMode, setTtMode] = useState<'STATIC' | 'DYNAMIC' | 'HYBRID'>('STATIC');
  const [ttDay, setTtDay] = useState(1);
  const [ttPeriod, setTtPeriod] = useState(1);
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('09:45');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, yrRes, clsRes, subRes, usrRes, ttRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<YearItem[]>('/academics/years'),
        schoolErpApi.get<ClassItem[]>('/academics/classes'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
        schoolErpApi.get<{ items: UserItem[] }>('/users'),
        schoolErpApi.get<TimetableItem[]>('/academics/timetable'),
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
      setSlots(Array.isArray(ttRes) ? ttRes : []);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (yList[0]?.id && !selectedYearId) setSelectedYearId(yList[0].id);
      if (cList[0]?.id && !sectionClassId) setSectionClassId(cList[0].id);
      const firstSec = cList.flatMap((c) => c.sections)[0]?.id;
      if (firstSec && !ttSectionId) setTtSectionId(firstSec);
      if (subList[0]?.id && !ttSubjectId) setTtSubjectId(subList[0].id);
      if (tList[0]?.id && !ttTeacherId) setTtTeacherId(tList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load academics');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId, sectionClassId, selectedYearId, ttSectionId, ttSubjectId, ttTeacherId]);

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

  const onCreateClass = async () => {
    if (!schoolId || !selectedYearId || !className) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/classes', { schoolId, academicYearId: selectedYearId, name: className });
      setSuccessMsg(`Class "${className}" created.`);
      setClassName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create class'); }
  };

  const onCreateSection = async () => {
    if (!schoolId || !sectionClassId || !sectionName) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/academics/classes/${sectionClassId}/sections`, { schoolId, name: sectionName });
      setSuccessMsg(`Section "${sectionName}" added.`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to add section'); }
  };

  const onCreateSubject = async () => {
    if (!schoolId || !subjectName || !subjectCode) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/subjects', { schoolId, name: subjectName, code: subjectCode, category: 'CORE' });
      setSuccessMsg(`Subject "${subjectName}" created.`);
      setSubjectName(''); setSubjectCode('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create subject'); }
  };

  const onCreateTimetable = async () => {
    if (!schoolId || !selectedYearId || !ttSectionId || !ttSubjectId || !ttTeacherId) {
      setError('Select School, Academic Year, Section, Subject, and Teacher first.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/timetable', {
        schoolId,
        academicYearId: selectedYearId,
        sectionId: ttSectionId,
        subjectId: ttSubjectId,
        teacherUserId: ttTeacherId,
        scheduleMode: ttMode,
        dayOfWeek: Number(ttDay),
        periodNumber: Number(ttPeriod),
        startTime: ttStart,
        endTime: ttEnd,
      });
      setSuccessMsg(`${ttMode} timetable slot saved (no teacher/section conflict).`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save timetable slot'); }
  };

  const allSections = classes.flatMap((c) => c.sections.map((s) => ({ ...s, className: c.name })));

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={[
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academics & Hybrid Timetable</h1>
            <p className="text-sm text-slate-500">Academic years, classes, sections, subjects, teacher assignment, and Static/Dynamic/Hybrid timetables.</p>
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
          <Card title="1. Academic Year">
            <div className="space-y-3">
              <InputField label="Year Name" value={yearName} onChange={(e) => setYearName(e.target.value)} placeholder="2026-27" />
              <Button onClick={() => void onCreateYear()} className="w-full">Add Academic Year</Button>
              <div className="space-y-1 pt-2">
                {years.map((y) => (
                  <div key={y.id} className="flex items-center justify-between text-sm">
                    <span>{y.name}</span>
                    <Badge tone={y.isCurrent ? 'success' : 'neutral'}>{y.isCurrent ? 'CURRENT' : 'PAST'}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="2. Classes & Sections">
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Academic Year</label>
                <select value={selectedYearId} onChange={(e) => setSelectedYearId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm">
                  {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                </select>
              </div>
              <div className="flex gap-2">
                <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Grade 1" className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm" />
                <Button onClick={() => void onCreateClass()} className="px-3 py-1.5 text-xs">Add Class</Button>
              </div>
              <div className="flex gap-2">
                <select value={sectionClassId} onChange={(e) => setSectionClassId(e.target.value)} className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs">
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input value={sectionName} onChange={(e) => setSectionName(e.target.value)} placeholder="A" className="w-16 rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
                <Button variant="secondary" onClick={() => void onCreateSection()} className="px-2.5 py-1.5 text-xs">+ Section</Button>
              </div>
              <div className="space-y-1 pt-1">
                {classes.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-slate-500">Sections: {c.sections.map((s) => s.name).join(', ') || 'None'}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="3. Subjects">
            <div className="space-y-3">
              <InputField label="Subject Name" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Mathematics" />
              <InputField label="Subject Code" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} placeholder="MATH-101" />
              <Button onClick={() => void onCreateSubject()} className="w-full">Add Subject</Button>
              <div className="divide-y divide-slate-100 pt-1">
                {subjects.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span>{s.name} ({s.code})</span>
                    <button onClick={() => void schoolErpApi.delete(`/academics/subjects/${s.id}`).then(() => loadAll())} className="text-rose-600 hover:underline">Delete</button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <Card title="4. Hybrid Timetable Builder (Static / Dynamic / Hybrid)" description="Assign teachers to class-sections with automatic conflict detection">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Schedule Mode</label>
              <select value={ttMode} onChange={(e) => setTtMode(e.target.value as 'STATIC' | 'DYNAMIC' | 'HYBRID')} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm">
                <option value="STATIC">STATIC (Full Year)</option>
                <option value="DYNAMIC">DYNAMIC (Ad-hoc / Substitution)</option>
                <option value="HYBRID">HYBRID (Mixed Day Override)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Class - Section</label>
              <select value={ttSectionId} onChange={(e) => setTtSectionId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm">
                {allSections.map((s) => <option key={s.id} value={s.id}>{s.className} - {s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Subject</label>
              <select value={ttSubjectId} onChange={(e) => setTtSubjectId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm">
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Teacher (from Users)</label>
              <select value={ttTeacherId} onChange={(e) => setTtTeacherId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm">
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Day</label>
              <select value={ttDay} onChange={(e) => setTtDay(Number(e.target.value))} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm">
                {[1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}
              </select>
            </div>
            <InputField label="Period #" type="number" min={1} max={10} value={ttPeriod} onChange={(e) => setTtPeriod(Number(e.target.value))} />
            <InputField label="Start Time" value={ttStart} onChange={(e) => setTtStart(e.target.value)} />
            <InputField label="End Time" value={ttEnd} onChange={(e) => setTtEnd(e.target.value)} />
          </div>
          <div className="mt-4">
            <Button onClick={() => void onCreateTimetable()}>Assign Timetable Slot</Button>
          </div>

          <div className="mt-6">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : slots.length === 0 ? (
              <EmptyState title="No timetable slots assigned yet" description="Create Academic Year, Class, Section, Subject, and Teacher above, then assign slots here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {slots.map((slot) => {
                  const sec = allSections.find((s) => s.id === slot.sectionId);
                  const sub = subjects.find((s) => s.id === slot.subjectId);
                  const tch = teachers.find((t) => t.id === slot.teacherUserId);
                  return (
                    <div key={slot.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <div>
                        <span className="font-medium">{DAYS[slot.dayOfWeek]} P{slot.periodNumber} ({slot.startTime}–{slot.endTime})</span>
                        <span className="ml-2 text-slate-600">{sec ? `${sec.className}-${sec.name}` : slot.sectionId} • {sub?.name ?? slot.subjectId} • {tch?.fullName ?? slot.teacherUserId}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={slot.scheduleMode === 'STATIC' ? 'info' : 'warning'}>{slot.scheduleMode}</Badge>
                        <Button variant="danger" onClick={() => void schoolErpApi.delete(`/academics/timetable/${slot.id}`).then(() => loadAll())} className="px-2.5 py-1 text-xs">Delete</Button>
                      </div>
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
