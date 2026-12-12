'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

interface SchoolItem { id: string; name: string; code: string; }
interface UserItem { id: string; fullName: string; role: string; }
interface TaskItem {
  id: string;
  teacherUserId: string;
  title: string;
  description?: string;
  taskType: string;
  dueDate: string;
  completionPercent: number;
  status: string;
  progressNotes?: string;
}
interface TaskSummary {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  averagePercent: number;
}

export default function TeacherTasksPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [teachers, setTeachers] = useState<UserItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [summary, setSummary] = useState<TaskSummary>({ total: 0, completed: 0, inProgress: 0, pending: 0, averagePercent: 0 });
  const [studentCount, setStudentCount] = useState(0);
  const [examCount, setExamCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Assign task form
  const [schoolId, setSchoolId] = useState('');
  const [teacherUserId, setTeacherUserId] = useState('');
  const [title, setTitle] = useState('');
  const [taskType, setTaskType] = useState<'FIXED' | 'DYNAMIC'>('FIXED');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, usrRes, taskRes, stuRes, exRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<{ items: UserItem[] }>('/users'),
        schoolErpApi.get<{ items: TaskItem[]; summary: TaskSummary }>('/academics/tasks'),
        schoolErpApi.get<{ pagination?: { total: number } }>('/students'),
        schoolErpApi.get<unknown[]>('/exams'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const tList = (usrRes.items ?? []).filter((u) => u.role !== 'PARENT' && u.role !== 'STUDENT');
      setSchools(sList);
      setTeachers(tList);
      setTasks(taskRes.items ?? []);
      if (taskRes.summary) setSummary(taskRes.summary);
      setStudentCount(stuRes.pagination?.total ?? 0);
      setExamCount(Array.isArray(exRes) ? exRes.length : 0);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (tList[0]?.id && !teacherUserId) setTeacherUserId(tList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load monitoring data');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId, teacherUserId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onAssignTask = async () => {
    if (!schoolId || !teacherUserId || !title) {
      setError('Select School, Teacher, and enter a Task Title.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/tasks', { schoolId, teacherUserId, title, taskType, dueDate });
      setSuccessMsg(`Assigned ${taskType} task "${title}".`);
      setTitle('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign task'); }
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
        { label: 'Academics & Timetable', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students & Progress', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'Teacher Tasks & Progress', href: '/tasks', active: true },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Teacher Task Management & Progress Monitoring</h1>
          <p className="text-sm text-slate-500">Assign Fixed or Dynamic daily tasks to teachers and monitor overall teacher & student progress.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <Card title="Teachers"><div className="text-2xl font-bold text-indigo-600">{teachers.length}</div></Card>
          <Card title="Avg Task Completion"><div className="text-2xl font-bold text-emerald-600">{summary.averagePercent}%</div></Card>
          <Card title="Enrolled Students"><div className="text-2xl font-bold text-slate-900">{studentCount}</div></Card>
          <Card title="Exam Cycles"><div className="text-2xl font-bold text-slate-900">{examCount}</div></Card>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Assign Teacher Task" className="lg:col-span-1">
            <div className="space-y-3">
              {schools.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">School</label>
                  <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                    {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Assign To (Teacher / Staff)</label>
                <select value={teacherUserId} onChange={(e) => setTeacherUserId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({t.role})</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Task Type</label>
                <select value={taskType} onChange={(e) => setTaskType(e.target.value as 'FIXED' | 'DYNAMIC')} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="FIXED">FIXED (Daily Recurring)</option>
                  <option value="DYNAMIC">DYNAMIC (Ad-hoc / Special)</option>
                </select>
              </div>
              <InputField label="Task Title" placeholder="Complete Grade 1 Math Lesson Plan" value={title} onChange={(e) => setTitle(e.target.value)} />
              <InputField label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              <Button onClick={() => void onAssignTask()} className="w-full">Assign Task</Button>
            </div>
          </Card>

          <Card title={`Teacher Task Progress (${summary.completed}/${summary.total} Completed)`} className="lg:col-span-2">
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : tasks.length === 0 ? (
              <EmptyState title="No tasks assigned yet" description="Assign a Fixed or Dynamic task to a teacher on the left." />
            ) : (
              <div className="divide-y divide-slate-200">
                {tasks.map((task) => {
                  const tch = teachers.find((t) => t.id === task.teacherUserId);
                  return (
                    <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="font-medium text-slate-900">{task.title}</div>
                        <div className="text-xs text-slate-500">
                          {tch?.fullName ?? task.teacherUserId} • Due {task.dueDate.slice(0, 10)}
                          {task.progressNotes ? ` • Note: ${task.progressNotes}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={task.taskType === 'FIXED' ? 'info' : 'warning'}>{task.taskType}</Badge>
                        <Badge tone={task.status === 'COMPLETED' ? 'success' : 'neutral'}>{task.completionPercent}% ({task.status})</Badge>
                        <Button variant="danger" onClick={() => void schoolErpApi.delete(`/academics/tasks/${task.id}`).then(() => loadAll())} className="px-2 py-1 text-xs">Delete</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
