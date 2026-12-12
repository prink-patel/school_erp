'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearTeacherSession, getStoredAccessToken, getStoredUserEmail, teacherApi } from '@/lib/api';

interface TaskItem { id: string; title: string; taskType: string; completionPercent: number; status: string; }
interface LectureItem { id: string; topicPlanned: string; topicCovered?: string | null; lectureDate: string; periodNumber: number; status: string; }
interface StudentItem { id: string; fullName: string; admissionNumber: string; currentClassId: string; }
interface SubjectItem { id: string; name: string; }
interface SchoolItem { id: string; name: string; }

export default function TeacherDashboardPage() {
  const router = useRouter();
  const [schoolId, setSchoolId] = useState('');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [lectures, setLectures] = useState<LectureItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Interactive forms
  const [lectureCovered, setLectureCovered] = useState<Record<string, string>>({});
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwSubjectId, setHwSubjectId] = useState('');
  const [cmpStudentId, setCmpStudentId] = useState('');
  const [cmpDesc, setCmpDesc] = useState('');
  const [attStudentId, setAttStudentId] = useState('');
  const [attStatus, setAttStatus] = useState<'PRESENT' | 'ABSENT' | 'LATE'>('PRESENT');
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [myUserId, setMyUserId] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState<'FIXED' | 'DYNAMIC'>('DYNAMIC');
  const [newLecClassId, setNewLecClassId] = useState('');
  const [newLecTopic, setNewLecTopic] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, schRes, stuRes, subRes] = await Promise.all([
        teacherApi.get<{ id: string }>('/auth/me'),
        teacherApi.get<SchoolItem[]>('/schools'),
        teacherApi.get<{ items: StudentItem[] }>('/students'),
        teacherApi.get<SubjectItem[]>('/academics/subjects'),
      ]);
      const [taskRes, lecRes, clsRes] = await Promise.all([
        teacherApi.get<{ items: TaskItem[] }>(`/academics/tasks?teacherUserId=${meRes.id}`),
        teacherApi.get<LectureItem[]>(`/academics/lectures?teacherUserId=${meRes.id}`),
        teacherApi.get<Array<{ id: string; name: string }>>('/academics/classes'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const stList = stuRes.items ?? [];
      const sbList = Array.isArray(subRes) ? subRes : [];
      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (stList[0]?.id && !cmpStudentId) setCmpStudentId(stList[0].id);
      if (stList[0]?.id && !attStudentId) setAttStudentId(stList[0].id);
      if (sbList[0]?.id && !hwSubjectId) setHwSubjectId(sbList[0].id);
      const cList = Array.isArray(clsRes) ? clsRes : [];
      setClasses(cList);
      setMyUserId(meRes.id);
      if (cList[0]?.id && !newLecClassId) setNewLecClassId(cList[0].id);

      setTasks(taskRes.items ?? []);
      setLectures(Array.isArray(lecRes) ? lecRes : []);
      setStudents(stList);
      setSubjects(sbList);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load teacher workspace');
    } finally {
      setLoading(false);
    }
  }, [attStudentId, cmpStudentId, hwSubjectId, router, schoolId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadData();
  }, [loadData, router]);

  const onLogLecture = async (lectureId: string, planned: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.patch(`/academics/lectures/${lectureId}/log`, {
        topicCovered: lectureCovered[lectureId] || planned,
        status: 'COMPLETED',
      });
      setSuccessMsg('Lecture log saved.');
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to log lecture'); }
  };

  const onAssignLesson = async () => {
    if (!schoolId || !hwTitle || !hwDesc || !hwSubjectId) return;
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.post('/academics/homework', {
        schoolId,
        sectionId: 'DEFAULT',
        subjectId: hwSubjectId,
        title: hwTitle,
        description: hwDesc,
        dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      });
      setSuccessMsg(`Lesson/Homework "${hwTitle}" assigned.`);
      setHwTitle(''); setHwDesc('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign lesson'); }
  };

  const onMarkAttendance = async () => {
    if (!schoolId || !attStudentId) return;
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.post('/attendance/student/bulk', {
        schoolId,
        sectionId: 'DEFAULT',
        date: new Date().toISOString().slice(0, 10),
        mode: 'DAILY',
        entries: [{ studentId: attStudentId, status: attStatus }],
      });
      setSuccessMsg(`Marked attendance (${attStatus}).`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to mark attendance'); }
  };

  const onAddComplaint = async () => {
    if (!schoolId || !cmpStudentId || !cmpDesc) return;
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.post('/academics/complaints', {
        schoolId,
        studentId: cmpStudentId,
        category: 'DISCIPLINE',
        severity: 'MEDIUM',
        description: cmpDesc,
      });
      setSuccessMsg('Student complaint logged.');
      setCmpDesc('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to log complaint'); }
  };

  const onReportProgress = async (taskId: string, percent: number) => {
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.patch(`/academics/tasks/${taskId}/progress`, { completionPercent: percent });
      setSuccessMsg(`Task progress updated to ${percent}%.`);
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to update progress'); }
  };

  const onCreateSelfTask = async () => {
    if (!schoolId || !myUserId || !newTaskTitle) return;
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.post('/academics/tasks', {
        schoolId,
        teacherUserId: myUserId,
        title: newTaskTitle,
        taskType: newTaskType,
        dueDate: new Date().toISOString().slice(0, 10),
      });
      setSuccessMsg(`Task "${newTaskTitle}" created.`);
      setNewTaskTitle('');
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create task'); }
  };

  const onCreateSelfLecture = async () => {
    if (!schoolId || !myUserId || !newLecClassId || !hwSubjectId || !newLecTopic) return;
    setError(null); setSuccessMsg(null);
    try {
      await teacherApi.post('/academics/lectures', {
        schoolId,
        teacherUserId: myUserId,
        classId: newLecClassId,
        subjectId: hwSubjectId,
        lectureDate: new Date().toISOString().slice(0, 10),
        periodNumber: 1,
        topicPlanned: newLecTopic,
      });
      setSuccessMsg(`Lecture "${newLecTopic}" added.`);
      setNewLecTopic('');
      await loadData();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create lecture'); }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="Teacher Portal"
      userEmail={userEmail}
      onLogout={() => { clearTeacherSession(); router.push('/login'); }}
      navItems={[{ label: 'Teacher Workspace', href: '/dashboard', active: true }]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Workspace</h1>
          <p className="text-sm text-slate-500">Log lectures, assign lessons, mark student attendance, log complaints, and update task progress.</p>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="1. My Lectures & Lecture Log">
            <div className="mb-3 flex flex-wrap gap-2">
              <select value={newLecClassId} onChange={(e) => setNewLecClassId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input value={newLecTopic} onChange={(e) => setNewLecTopic(e.target.value)} placeholder="New lecture topic..." className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs" />
              <Button onClick={() => void onCreateSelfLecture()} className="px-2.5 py-1 text-xs">+ Lecture</Button>
            </div>
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : lectures.length === 0 ? (
              <EmptyState title="No lectures assigned" description="Assigned lectures will appear here for logging." />
            ) : (
              <div className="divide-y divide-slate-200">
                {lectures.map((l) => (
                  <div key={l.id} className="space-y-2 py-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{l.topicPlanned} ({l.lectureDate.slice(0, 10)} P{l.periodNumber})</span>
                      <Badge tone={l.status === 'COMPLETED' ? 'success' : 'warning'}>{l.status}</Badge>
                    </div>
                    {l.status !== 'COMPLETED' && (
                      <div className="flex gap-2">
                        <input
                          placeholder="Topic covered..."
                          value={lectureCovered[l.id] ?? ''}
                          onChange={(e) => setLectureCovered((p) => ({ ...p, [l.id]: e.target.value }))}
                          className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <Button onClick={() => void onLogLecture(l.id, l.topicPlanned)} className="px-2.5 py-1 text-xs">Log Complete</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="2. My Tasks & Progress">
            <div className="mb-3 flex flex-wrap gap-2">
              <select value={newTaskType} onChange={(e) => setNewTaskType(e.target.value as 'FIXED' | 'DYNAMIC')} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">
                <option value="FIXED">FIXED</option>
                <option value="DYNAMIC">DYNAMIC</option>
              </select>
              <input value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="New task title..." className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs" />
              <Button onClick={() => void onCreateSelfTask()} className="px-2.5 py-1 text-xs">+ Task</Button>
            </div>
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : tasks.length === 0 ? (
              <EmptyState title="No tasks assigned" description="Tasks assigned by Principal/Admin will appear here." />
            ) : (
              <div className="divide-y divide-slate-200">
                {tasks.map((t) => (
                  <div key={t.id} className="space-y-2 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">{t.title}</span>
                      <Badge tone={t.status === 'COMPLETED' ? 'success' : 'warning'}>{t.completionPercent}%</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => void onReportProgress(t.id, 50)} className="px-2.5 py-1 text-xs">50%</Button>
                      <Button onClick={() => void onReportProgress(t.id, 100)} className="px-2.5 py-1 text-xs">100% Complete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="3. Mark Student Attendance">
            <div className="space-y-3">
              <select value={attStudentId} onChange={(e) => setAttStudentId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNumber})</option>)}
              </select>
              <select value={attStatus} onChange={(e) => setAttStatus(e.target.value as 'PRESENT' | 'ABSENT' | 'LATE')} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="PRESENT">PRESENT</option>
                <option value="ABSENT">ABSENT</option>
                <option value="LATE">LATE</option>
              </select>
              <Button onClick={() => void onMarkAttendance()} className="w-full">Save Attendance</Button>
            </div>
          </Card>

          <Card title="4. Assign Lesson / Homework">
            <div className="space-y-2.5">
              <select value={hwSubjectId} onChange={(e) => setHwSubjectId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
              <InputField label="Lesson / Homework Title" value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="Practice Exercise 2.1" />
              <InputField label="Description" value={hwDesc} onChange={(e) => setHwDesc(e.target.value)} placeholder="Solve questions 1 to 10" />
              <Button onClick={() => void onAssignLesson()} className="w-full">Assign Lesson</Button>
            </div>
          </Card>
        </div>

        <Card title="5. Add Student Complaint / Discipline Note">
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={cmpStudentId} onChange={(e) => setCmpStudentId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNumber})</option>)}
            </select>
            <input value={cmpDesc} onChange={(e) => setCmpDesc(e.target.value)} placeholder="Complaint details..." className="rounded-md border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
          </div>
          <Button variant="danger" onClick={() => void onAddComplaint()} className="mt-3">Submit Complaint</Button>
        </Card>
      </div>
    </DashboardShell>
  );
}
