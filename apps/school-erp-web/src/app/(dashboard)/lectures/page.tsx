'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; }
interface ClassItem { id: string; name: string; }
interface SubjectItem { id: string; name: string; code: string; }
interface UserItem { id: string; fullName: string; role: string; }
interface LectureItem {
  id: string;
  teacherUserId: string;
  classId: string;
  subjectId: string;
  lectureDate: string;
  periodNumber: number;
  topicPlanned: string;
  topicCovered?: string | null;
  status: string;
  remarks?: string | null;
}

export default function LecturesPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<UserItem[]>([]);
  const [lectures, setLectures] = useState<LectureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Filter
  const [filterTeacher, setFilterTeacher] = useState('ALL');

  // Create form
  const [schoolId, setSchoolId] = useState('');
  const [teacherUserId, setTeacherUserId] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [lectureDate, setLectureDate] = useState(new Date().toISOString().slice(0, 10));
  const [periodNumber, setPeriodNumber] = useState(1);
  const [topicPlanned, setTopicPlanned] = useState('');

  // Inline log update
  const [loggingLecture, setLoggingLecture] = useState<LectureItem | null>(null);
  const [topicCovered, setTopicCovered] = useState('');
  const [logStatus, setLogStatus] = useState<'COMPLETED' | 'RESCHEDULED'>('COMPLETED');
  const [remarks, setRemarks] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, clsRes, subRes, usrRes, lecRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<ClassItem[]>('/academics/classes'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
        schoolErpApi.get<{ items: UserItem[] }>('/users'),
        schoolErpApi.get<LectureItem[]>('/academics/lectures'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const cList = Array.isArray(clsRes) ? clsRes : [];
      const sbList = Array.isArray(subRes) ? subRes : [];
      const tList = (usrRes.items ?? []).filter((u) => u.role === 'TEACHER' || u.role === 'CLASS_TEACHER' || u.role === 'PRINCIPAL');
      setSchools(sList);
      setClasses(cList);
      setSubjects(sbList);
      setTeachers(tList);
      setLectures(Array.isArray(lecRes) ? lecRes : []);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (tList[0]?.id && !teacherUserId) setTeacherUserId(tList[0].id);
      if (cList[0]?.id && !classId) setClassId(cList[0].id);
      if (sbList[0]?.id && !subjectId) setSubjectId(sbList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load lectures');
    } finally {
      setLoading(false);
    }
  }, [classId, router, schoolId, subjectId, teacherUserId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onCreateLecture = async () => {
    if (!schoolId || !teacherUserId || !classId || !subjectId || !topicPlanned.trim()) {
      setError('Select School, Teacher, Standard, Subject, and Topic.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/lectures', {
        schoolId,
        teacherUserId,
        classId,
        subjectId,
        lectureDate,
        periodNumber,
        topicPlanned: topicPlanned.trim(),
      });
      setSuccessMsg(`Scheduled lecture "${topicPlanned.trim()}".`);
      setTopicPlanned('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule lecture');
    }
  };

  const onSaveLog = async () => {
    if (!loggingLecture || !topicCovered.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/academics/lectures/${loggingLecture.id}/log`, {
        topicCovered: topicCovered.trim(),
        status: logStatus,
        remarks: remarks.trim() || undefined,
      });
      setSuccessMsg('Lecture log updated.');
      setLoggingLecture(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lecture log');
    }
  };

  const onDeleteLecture = async (id: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/academics/lectures/${id}`);
      setSuccessMsg('Lecture deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete lecture');
    }
  };

  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.fullName ?? 'Teacher';
  const className = (id: string) => classes.find((c) => c.id === id)?.name ?? 'Standard';
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Subject';

  const visibleLectures = lectures.filter((l) => filterTeacher === 'ALL' || l.teacherUserId === filterTeacher);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/lectures')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lectures & Syllabus Log</h1>
          <p className="text-sm text-slate-500">Schedule teacher lectures, track topics covered, and manage period logs.</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Schedule Lecture" className="lg:col-span-1">
            <div className="space-y-3">
              {schools.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">School</label>
                  <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Teacher</label>
                <select value={teacherUserId} onChange={(e) => setTeacherUserId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Standard</label>
                  <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full rounded-md border border-slate-300 px-2 py-2 text-sm">
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full rounded-md border border-slate-300 px-2 py-2 text-sm">
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Date" type="date" value={lectureDate} onChange={(e) => setLectureDate(e.target.value)} />
                <InputField label="Period #" type="number" min={1} max={12} value={periodNumber} onChange={(e) => setPeriodNumber(Number(e.target.value))} />
              </div>
              <InputField label="Topic Planned" value={topicPlanned} onChange={(e) => setTopicPlanned(e.target.value)} placeholder="e.g., Quadratic Equations" />
              <Button className="w-full" onClick={onCreateLecture}>Schedule Lecture</Button>
            </div>
          </Card>

          <Card title="Lecture Log" description={`${visibleLectures.length} scheduled lecture(s)`} className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between gap-2">
              <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm">
                <option value="ALL">All Teachers</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </div>

            {loading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading lectures...</div>
            ) : visibleLectures.length === 0 ? (
              <EmptyState title="No lectures scheduled" description="Use the form on the left to schedule a lecture." />
            ) : (
              <div className="space-y-2.5">
                {visibleLectures.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{l.topicPlanned}</span>
                        <Badge variant={l.status === 'COMPLETED' ? 'success' : l.status === 'RESCHEDULED' ? 'warning' : 'info'}>{l.status}</Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {teacherName(l.teacherUserId)} · {className(l.classId)} · {subjectName(l.subjectId)} · {l.lectureDate.slice(0, 10)} (Period {l.periodNumber})
                      </div>
                      {l.topicCovered && <div className="mt-1 text-xs text-emerald-700">Covered: {l.topicCovered}</div>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setLoggingLecture(l);
                          setTopicCovered(l.topicCovered ?? l.topicPlanned);
                          setLogStatus(l.status === 'RESCHEDULED' ? 'RESCHEDULED' : 'COMPLETED');
                          setRemarks(l.remarks ?? '');
                        }}
                      >
                        Log / Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => void onDeleteLecture(l.id)}>Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {loggingLecture && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="text-base font-bold text-slate-900">Update Lecture Log</h2>
                <button type="button" onClick={() => setLoggingLecture(null)} className="text-slate-400">✕</button>
              </div>
              <InputField label="Topic Covered" value={topicCovered} onChange={(e) => setTopicCovered(e.target.value)} />
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Status</label>
                <select value={logStatus} onChange={(e) => setLogStatus(e.target.value as 'COMPLETED' | 'RESCHEDULED')} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                  <option value="COMPLETED">Completed</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                </select>
              </div>
              <InputField label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setLoggingLecture(null)}>Cancel</Button>
                <Button onClick={onSaveLog}>Save Log</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
