'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; code: string; }
interface UserItem { id: string; fullName: string; role: string; }
interface SubtaskItem { id: string; title: string; done: boolean; }
interface CommentItem { id: string; authorName: string; text: string; createdAt: string; }

interface TaskItem {
  id: string;
  issueKey?: string | null;
  schoolId: string;
  teacherUserId: string;
  title: string;
  description?: string | null;
  issueType?: string;
  priority?: string;
  taskType: string;
  storyPoints?: number;
  sprintName?: string | null;
  labels?: string[];
  subtasks?: SubtaskItem[];
  comments?: CommentItem[];
  dueDate: string;
  completionPercent: number;
  status: string;
  progressNotes?: string | null;
}

const COLUMNS = [
  { key: 'BACKLOG', label: 'Backlog', color: 'bg-slate-100 border-slate-200' },
  { key: 'TODO', label: 'To Do', color: 'bg-sky-50 border-sky-200' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'bg-amber-50 border-amber-200' },
  { key: 'IN_REVIEW', label: 'In Review', color: 'bg-indigo-50 border-indigo-200' },
  { key: 'DONE', label: 'Done', color: 'bg-emerald-50 border-emerald-200' },
] as const;

function normalizeStatus(status: string): string {
  if (status === 'PENDING') return 'TODO';
  if (status === 'COMPLETED') return 'DONE';
  return status;
}

function priorityBadgeVariant(priority?: string): 'danger' | 'warning' | 'info' | 'default' {
  if (priority === 'URGENT' || priority === 'HIGH') return 'danger';
  if (priority === 'MEDIUM') return 'warning';
  if (priority === 'LOW') return 'info';
  return 'default';
}

export default function JiraTasksPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [staff, setStaff] = useState<UserItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // View & Filters
  const [viewMode, setViewMode] = useState<'BOARD' | 'LIST'>('BOARD');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  // Create Modal
  const [showCreate, setShowCreate] = useState(false);
  const [schoolId, setSchoolId] = useState('');
  const [teacherUserId, setTeacherUserId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [issueType, setIssueType] = useState<'TASK' | 'LECTURE_PREP' | 'EXAM_DUTY' | 'ADMIN' | 'EVENT'>('TASK');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [taskType, setTaskType] = useState<'FIXED' | 'DYNAMIC'>('FIXED');
  const [storyPoints, setStoryPoints] = useState(3);
  const [sprintName, setSprintName] = useState('Week 1');
  const [labelsInput, setLabelsInput] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  // Detail Modal
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newCommentText, setNewCommentText] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, usrRes, taskRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<{ items: UserItem[] }>('/users'),
        schoolErpApi.get<{ items: TaskItem[] }>('/academics/tasks'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const uList = (usrRes.items ?? []).filter((u) => u.role !== 'PARENT' && u.role !== 'STUDENT');
      setSchools(sList);
      setStaff(uList);
      setTasks(taskRes.items ?? []);
      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (uList[0]?.id && !teacherUserId) setTeacherUserId(uList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load Jira board');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId, teacherUserId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const q = searchQuery.trim().toLowerCase();
      if (q && !t.title.toLowerCase().includes(q) && !(t.issueKey ?? '').toLowerCase().includes(q)) return false;
      if (filterAssignee !== 'ALL' && t.teacherUserId !== filterAssignee) return false;
      if (filterPriority !== 'ALL' && (t.priority ?? 'MEDIUM') !== filterPriority) return false;
      if (filterType !== 'ALL' && (t.issueType ?? 'TASK') !== filterType) return false;
      return true;
    });
  }, [tasks, searchQuery, filterAssignee, filterPriority, filterType]);

  const onCreateIssue = async () => {
    if (!schoolId || !teacherUserId || !title.trim()) {
      setError('Select School, Assignee, and enter an Issue Summary.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      const labels = labelsInput.split(',').map((s) => s.trim()).filter(Boolean);
      await schoolErpApi.post('/academics/tasks', {
        schoolId,
        teacherUserId,
        title: title.trim(),
        description: description.trim() || undefined,
        issueType,
        priority,
        status: 'TODO',
        taskType,
        storyPoints,
        sprintName: sprintName.trim() || undefined,
        labels,
        dueDate,
      });
      setSuccessMsg(`Created issue "${title.trim()}" on the board.`);
      setTitle(''); setDescription(''); setLabelsInput('');
      setShowCreate(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create issue');
    }
  };

  const onQuickStatusChange = async (taskId: string, nextStatus: string) => {
    setError(null);
    try {
      await schoolErpApi.patch(`/academics/tasks/${taskId}`, { status: nextStatus });
      await loadAll();
      if (selectedTask?.id === taskId) {
        setSelectedTask((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move issue');
    }
  };

  const onSaveSelectedTask = async () => {
    if (!selectedTask) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/academics/tasks/${selectedTask.id}`, {
        title: selectedTask.title,
        description: selectedTask.description ?? '',
        issueType: selectedTask.issueType ?? 'TASK',
        priority: selectedTask.priority ?? 'MEDIUM',
        status: normalizeStatus(selectedTask.status),
        storyPoints: selectedTask.storyPoints ?? 1,
        sprintName: selectedTask.sprintName ?? '',
        teacherUserId: selectedTask.teacherUserId,
        dueDate: selectedTask.dueDate.slice(0, 10),
        subtasks: selectedTask.subtasks ?? [],
        comments: selectedTask.comments ?? [],
      });
      setSuccessMsg(`Updated ${selectedTask.issueKey ?? 'issue'}.`);
      setSelectedTask(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update issue');
    }
  };

  const onDeleteTask = async (taskId: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/academics/tasks/${taskId}`);
      setSuccessMsg('Issue deleted.');
      if (selectedTask?.id === taskId) setSelectedTask(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete issue');
    }
  };

  const staffName = (id: string) => staff.find((u) => u.id === id)?.fullName ?? 'Unassigned';

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/tasks')}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Task Board (Jira Workspace)</h1>
            <p className="text-sm text-slate-500">Systematic sprint board with issue keys, priorities, story points, subtasks, and comments.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('BOARD')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${viewMode === 'BOARD' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Kanban Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${viewMode === 'LIST' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Backlog / List
              </button>
            </div>
            <Button onClick={() => setShowCreate(true)}>+ Create Issue</Button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-4">
          <InputField
            placeholder="Search key (SHIV-101) or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="ALL">All Assignees</option>
            {staff.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>)}
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="ALL">All Issue Types</option>
            <option value="TASK">Task</option>
            <option value="LECTURE_PREP">Lecture Prep</option>
            <option value="EXAM_DUTY">Exam Duty</option>
            <option value="ADMIN">Admin</option>
            <option value="EVENT">Event</option>
          </select>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading Jira workspace...</div>
        ) : viewMode === 'BOARD' ? (
          <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-5">
            {COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => normalizeStatus(t.status) === col.key);
              return (
                <div key={col.key} className={`flex min-w-[240px] flex-col rounded-xl border p-3 ${col.color}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">{col.label}</span>
                    <Badge variant="default">{colTasks.length}</Badge>
                  </div>
                  <div className="space-y-2.5">
                    {colTasks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300/80 p-4 text-center text-xs text-slate-400">
                        No issues
                      </div>
                    ) : (
                      colTasks.map((t) => {
                        const subDone = (t.subtasks ?? []).filter((s) => s.done).length;
                        const subTotal = (t.subtasks ?? []).length;
                        return (
                          <div
                            key={t.id}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-300 hover:shadow"
                            onClick={() => setSelectedTask({ ...t, status: normalizeStatus(t.status) })}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-1">
                              <span className="font-mono text-[11px] font-semibold text-indigo-600">{t.issueKey ?? 'TASK'}</span>
                              <Badge variant={priorityBadgeVariant(t.priority)}>{t.priority ?? 'MEDIUM'}</Badge>
                            </div>
                            <div className="text-sm font-medium text-slate-900 line-clamp-2">{t.title}</div>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <Badge variant="default">{t.issueType ?? 'TASK'}</Badge>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {t.storyPoints ?? 1} pts
                              </span>
                              {subTotal > 0 && (
                                <span className="text-[11px] text-slate-500">☑ {subDone}/{subTotal}</span>
                              )}
                            </div>
                            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                              <span className="truncate max-w-[120px]">{staffName(t.teacherUserId)}</span>
                              <span>{t.dueDate.slice(0, 10)}</span>
                            </div>
                            <div className="mt-2 flex gap-1" onClick={(e) => e.stopPropagation()}>
                              <select
                                aria-label="Move status"
                                value={normalizeStatus(t.status)}
                                onChange={(e) => void onQuickStatusChange(t.id, e.target.value)}
                                className="w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] text-slate-700"
                              >
                                {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                              </select>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card title="Backlog & Issue List" description={`${filteredTasks.length} matching issue(s)`}>
            {filteredTasks.length === 0 ? (
              <EmptyState title="No issues found" description="Create your first Jira issue or adjust filters." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Key</th>
                      <th className="py-2 pr-3">Summary</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Priority</th>
                      <th className="py-2 pr-3">Assignee</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Pts</th>
                      <th className="py-2 pr-3">Due</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTasks.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-indigo-600">{t.issueKey ?? 'TASK'}</td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">{t.title}</td>
                        <td className="py-2.5 pr-3 text-xs">{t.issueType ?? 'TASK'}</td>
                        <td className="py-2.5 pr-3"><Badge variant={priorityBadgeVariant(t.priority)}>{t.priority ?? 'MEDIUM'}</Badge></td>
                        <td className="py-2.5 pr-3 text-xs text-slate-600">{staffName(t.teacherUserId)}</td>
                        <td className="py-2.5 pr-3">
                          <select
                            value={normalizeStatus(t.status)}
                            onChange={(e) => void onQuickStatusChange(t.id, e.target.value)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                          >
                            {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                          </select>
                        </td>
                        <td className="py-2.5 pr-3 text-xs">{t.storyPoints ?? 1}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">{t.dueDate.slice(0, 10)}</td>
                        <td className="py-2.5 text-right space-x-1">
                          <Button size="sm" variant="secondary" onClick={() => setSelectedTask({ ...t, status: normalizeStatus(t.status) })}>Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => void onDeleteTask(t.id)}>Delete</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* Create Issue Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-lg font-bold text-slate-900">Create Jira Issue</h2>
                <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">✕</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">School</label>
                  <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Issue Type</label>
                  <select value={issueType} onChange={(e) => setIssueType(e.target.value as typeof issueType)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="TASK">Task</option>
                    <option value="LECTURE_PREP">Lecture Prep</option>
                    <option value="EXAM_DUTY">Exam Duty</option>
                    <option value="ADMIN">Admin</option>
                    <option value="EVENT">Event</option>
                  </select>
                </div>
              </div>
              <InputField label="Summary (Title)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Prepare Std 10 Science Question Bank" />
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" placeholder="Acceptance criteria & instructions..." />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Assignee</label>
                  <select value={teacherUserId} onChange={(e) => setTeacherUserId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {staff.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <InputField label="Story Points" type="number" min={1} max={21} value={storyPoints} onChange={(e) => setStoryPoints(Number(e.target.value))} />
                <InputField label="Sprint / Cycle" value={sprintName} onChange={(e) => setSprintName(e.target.value)} />
                <InputField label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Schedule Mode</label>
                  <select value={taskType} onChange={(e) => setTaskType(e.target.value as 'FIXED' | 'DYNAMIC')} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="FIXED">Fixed (Recurring)</option>
                    <option value="DYNAMIC">Dynamic (One-off)</option>
                  </select>
                </div>
                <InputField label="Labels (comma separated)" value={labelsInput} onChange={(e) => setLabelsInput(e.target.value)} placeholder="cbse, science, urgent" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button onClick={onCreateIssue}>Create Issue</Button>
              </div>
            </div>
          </div>
        )}

        {/* Issue Detail & Edit Modal */}
        {selectedTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-600">{selectedTask.issueKey ?? 'TASK'}</span>
                  <Badge variant={priorityBadgeVariant(selectedTask.priority)}>{selectedTask.priority ?? 'MEDIUM'}</Badge>
                </div>
                <button type="button" onClick={() => setSelectedTask(null)} className="text-slate-400 hover:text-slate-700">✕</button>
              </div>

              <InputField
                label="Summary"
                value={selectedTask.title}
                onChange={(e) => setSelectedTask({ ...selectedTask, title: e.target.value })}
              />
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={selectedTask.description ?? ''}
                  onChange={(e) => setSelectedTask({ ...selectedTask, description: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Status</label>
                  <select value={selectedTask.status} onChange={(e) => setSelectedTask({ ...selectedTask, status: e.target.value })} className="w-full rounded-md border border-slate-300 px-2 py-2 text-xs">
                    {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Priority</label>
                  <select value={selectedTask.priority ?? 'MEDIUM'} onChange={(e) => setSelectedTask({ ...selectedTask, priority: e.target.value })} className="w-full rounded-md border border-slate-300 px-2 py-2 text-xs">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Assignee</label>
                  <select value={selectedTask.teacherUserId} onChange={(e) => setSelectedTask({ ...selectedTask, teacherUserId: e.target.value })} className="w-full rounded-md border border-slate-300 px-2 py-2 text-xs">
                    {staff.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                  </select>
                </div>
                <InputField
                  label="Story Points"
                  type="number"
                  value={selectedTask.storyPoints ?? 1}
                  onChange={(e) => setSelectedTask({ ...selectedTask, storyPoints: Number(e.target.value) })}
                />
              </div>

              {/* Subtasks */}
              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <div className="text-xs font-semibold uppercase text-slate-600">Subtasks</div>
                {(selectedTask.subtasks ?? []).map((st) => (
                  <div key={st.id} className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.done}
                        onChange={(e) =>
                          setSelectedTask({
                            ...selectedTask,
                            subtasks: (selectedTask.subtasks ?? []).map((item) =>
                              item.id === st.id ? { ...item, done: e.target.checked } : item,
                            ),
                          })
                        }
                      />
                      <span className={st.done ? 'line-through text-slate-400' : 'text-slate-800'}>{st.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTask({
                          ...selectedTask,
                          subtasks: (selectedTask.subtasks ?? []).filter((item) => item.id !== st.id),
                        })
                      }
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Add subtask..."
                    className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!newSubtaskTitle.trim()) return;
                      setSelectedTask({
                        ...selectedTask,
                        subtasks: [
                          ...(selectedTask.subtasks ?? []),
                          { id: crypto.randomUUID(), title: newSubtaskTitle.trim(), done: false },
                        ],
                      });
                      setNewSubtaskTitle('');
                    }}
                  >
                    + Add
                  </Button>
                </div>
              </div>

              {/* Comments */}
              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <div className="text-xs font-semibold uppercase text-slate-600">Comments</div>
                {(selectedTask.comments ?? []).map((c) => (
                  <div key={c.id} className="rounded bg-slate-50 px-3 py-2 text-xs">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{c.authorName}</span>
                      <span className="text-slate-400">{c.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{c.text}</p>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!newCommentText.trim()) return;
                      setSelectedTask({
                        ...selectedTask,
                        comments: [
                          ...(selectedTask.comments ?? []),
                          {
                            id: crypto.randomUUID(),
                            authorName: userEmail ?? 'Admin',
                            text: newCommentText.trim(),
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      });
                      setNewCommentText('');
                    }}
                  >
                    Comment
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <Button variant="danger" onClick={() => void onDeleteTask(selectedTask.id)}>Delete Issue</Button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setSelectedTask(null)}>Cancel</Button>
                  <Button onClick={onSaveSelectedTask}>Save Changes</Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
