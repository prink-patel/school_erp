'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { computeDynamicParameters, type DynamicParameterDef } from '@shivvilon/shared-types';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; code: string; primaryBoard: string; }
interface YearItem { id: string; name: string; isCurrent: boolean; }
interface SubjectItem { id: string; name: string; code: string; }
interface StudentItem { id: string; fullName: string; admissionNumber: string; }
interface ExamSubjectItem { id: string; classId: string; subjectId: string; maxMarks: number; passingMarks: number; }
interface ExamItem { id: string; name: string; examType: string; boardType: string; status: string; subjects: ExamSubjectItem[]; }
interface ReportCard { totalObtained: number; totalMax: number; percentage: number; overallGrade: string; resultStatus: string; }

export default function ExaminationsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [years, setYears] = useState<YearItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Create exam (board automatically inherited from selected school!)
  const [schoolId, setSchoolId] = useState('');
  const [academicYearId, setAcademicYearId] = useState('2026-27');
  const [examName, setExamName] = useState('');
  const [examType, setExamType] = useState<'UNIT_TEST' | 'TERM' | 'HALF_YEARLY' | 'ANNUAL'>('TERM');

  // Add subject & marks
  const [selectedExamId, setSelectedExamId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [passingMarks, setPassingMarks] = useState(33);

  const [marksExamSubjectId, setMarksExamSubjectId] = useState('');
  const [marksStudentId, setMarksStudentId] = useState('');
  const [theoryMarks, setTheoryMarks] = useState(85);
  const [reportCard, setReportCard] = useState<ReportCard | null>(null);
  const [examParams, setExamParams] = useState<DynamicParameterDef[]>([]);
  const [paramInputs, setParamInputs] = useState<Record<string, number>>({});
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editExamName, setEditExamName] = useState('');

  const selectedSchool = schools.find((s) => s.id === schoolId);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, yrRes, subRes, stuRes, exRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<YearItem[]>('/academics/years'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
        schoolErpApi.get<{ items: StudentItem[] }>('/students'),
        schoolErpApi.get<ExamItem[]>('/exams'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const yList = Array.isArray(yrRes) ? yrRes : [];
      const sbList = Array.isArray(subRes) ? subRes : [];
      const stList = stuRes.items ?? [];
      const eList = Array.isArray(exRes) ? exRes : [];
      setSchools(sList);
      setYears(yList);
      setSubjects(sbList);
      setStudents(stList);
      setExams(eList);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      const targetSchool = schoolId || sList[0]?.id;
      if (targetSchool) {
        const pRes = await schoolErpApi.get<DynamicParameterDef[]>(
          `/schools/parameters?schoolId=${encodeURIComponent(targetSchool)}&module=EXAMINATIONS`,
        );
        setExamParams(Array.isArray(pRes) ? pRes : []);
      }
      if (yList[0]?.name) setAcademicYearId(yList[0].name);
      if (sbList[0]?.id && !subjectId) setSubjectId(sbList[0].id);
      if (stList[0]?.id && !marksStudentId) setMarksStudentId(stList[0].id);
      if (eList[0]?.id && !selectedExamId) setSelectedExamId(eList[0].id);
      const firstExSub = eList.flatMap((e) => e.subjects)[0]?.id;
      if (firstExSub && !marksExamSubjectId) setMarksExamSubjectId(firstExSub);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load examinations');
    } finally {
      setLoading(false);
    }
  }, [marksExamSubjectId, marksStudentId, router, schoolId, selectedExamId, subjectId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onCreateExam = async () => {
    if (!schoolId || !examName) return;
    setError(null); setSuccessMsg(null);
    const inheritedBoard = selectedSchool?.primaryBoard ?? 'CBSE';
    try {
      await schoolErpApi.post('/exams', {
        schoolId,
        academicYearId,
        name: examName,
        examType,
        boardType: inheritedBoard,
      });
      setSuccessMsg(`Exam "${examName}" created using school board (${inheritedBoard}).`);
      setExamName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create exam'); }
  };

  const onAddSubject = async () => {
    if (!selectedExamId || !subjectId) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/exams/${selectedExamId}/subjects`, {
        classId: 'GRADE-1',
        subjectId,
        maxMarks: Number(maxMarks),
        passingMarks: Number(passingMarks),
      });
      setSuccessMsg('Subject added to exam.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to add subject'); }
  };

  const dynamicMarksResult = computeDynamicParameters(examParams, paramInputs);

  const onEnterMarks = async () => {
    if (!marksExamSubjectId || !marksStudentId) return;
    setError(null); setSuccessMsg(null);
    const finalMarks = examParams.length > 0 ? Math.round(dynamicMarksResult.total) : Number(theoryMarks);
    try {
      await schoolErpApi.post(`/exams/subjects/${marksExamSubjectId}/marks/bulk`, {
        entries: [{ studentId: marksStudentId, theoryMarks: finalMarks }],
      });
      setSuccessMsg(`Student marks saved (${finalMarks}).`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save marks'); }
  };

  const onSaveExamEdit = async () => {
    if (!editingExamId || !editExamName.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.patch(`/exams/${editingExamId}`, { name: editExamName.trim() });
      setSuccessMsg('Exam updated.');
      setEditingExamId(null);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to update exam'); }
  };

  const onPublish = async (examId: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/exams/${examId}/publish`, {});
      setSuccessMsg('Exam results published & locked!');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to publish'); }
  };

  const onViewReportCard = async (examId: string) => {
    if (!marksStudentId) return;
    setError(null);
    try {
      const rc = await schoolErpApi.get<ReportCard>(`/exams/${examId}/report-card/${marksStudentId}`);
      setReportCard(rc);
    } catch (err) { setError(err instanceof Error ? err.message : 'Report card not found'); }
  };

  const allExamSubjects = exams.flatMap((e) =>
    e.subjects.map((es) => ({
      ...es,
      examName: e.name,
      subjectName: subjects.find((s) => s.id === es.subjectId)?.name ?? es.subjectId,
    })),
  );

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/examinations')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Examinations & Result Monitoring</h1>
            <p className="text-sm text-slate-500">Grading board is automatically inherited from your selected school.</p>
          </div>
          {schools.length > 0 && (
            <div className="flex items-center gap-2">
              <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              </select>
              {selectedSchool && <Badge tone="info">Board: {selectedSchool.primaryBoard}</Badge>}
            </div>
          )}
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-3">
          <Card title="1. Create Exam">
            <div className="space-y-3">
              <InputField label="Exam Name" value={examName} onChange={(e) => setExamName(e.target.value)} placeholder="Half-Yearly 2026" />
              <select value={examType} onChange={(e) => setExamType(e.target.value as 'UNIT_TEST' | 'TERM' | 'HALF_YEARLY' | 'ANNUAL')} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="UNIT_TEST">Unit Test</option>
                <option value="TERM">Term</option>
                <option value="HALF_YEARLY">Half-Yearly</option>
                <option value="ANNUAL">Annual</option>
              </select>
              {years.length > 0 && (
                <select value={academicYearId} onChange={(e) => setAcademicYearId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  {years.map((y) => <option key={y.id} value={y.name}>{y.name}</option>)}
                </select>
              )}
              <div className="text-xs text-slate-500">
                Grading Scale: <strong>{selectedSchool?.primaryBoard ?? 'CBSE'}</strong> (inherited from School)
              </div>
              <Button onClick={() => void onCreateExam()} className="w-full">Create Exam</Button>
            </div>
          </Card>

          <Card title="2. Add Subject to Exam">
            <div className="space-y-3">
              <select value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
              </select>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Max Marks" type="number" value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} />
                <InputField label="Pass Marks" type="number" value={passingMarks} onChange={(e) => setPassingMarks(Number(e.target.value))} />
              </div>
              <Button onClick={() => void onAddSubject()} className="w-full">Add Subject</Button>
            </div>
          </Card>

          <Card title="3. Enter Student Marks">
            <div className="space-y-3">
              <select value={marksExamSubjectId} onChange={(e) => setMarksExamSubjectId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {allExamSubjects.map((es) => <option key={es.id} value={es.id}>{es.examName} — {es.subjectName}</option>)}
              </select>
              <select value={marksStudentId} onChange={(e) => setMarksStudentId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {students.map((st) => <option key={st.id} value={st.id}>{st.fullName} ({st.admissionNumber})</option>)}
              </select>
              {examParams.length > 0 ? (
                <div className="space-y-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5">
                  <div className="text-[11px] font-semibold text-indigo-700">Dynamic Assessment Parameters</div>
                  {examParams.filter((p) => p.calculationType === 'INPUT').map((p) => (
                    <InputField
                      key={p.id}
                      label={p.label}
                      type="number"
                      value={paramInputs[p.key] ?? p.defaultValue}
                      onChange={(e) => setParamInputs((prev) => ({ ...prev, [p.key]: Number(e.target.value) }))}
                    />
                  ))}
                  <div className="flex justify-between text-xs font-bold text-indigo-900 pt-1">
                    <span>Computed Total:</span>
                    <span>{dynamicMarksResult.total}</span>
                  </div>
                </div>
              ) : (
                <InputField label="Marks Obtained" type="number" value={theoryMarks} onChange={(e) => setTheoryMarks(Number(e.target.value))} />
              )}
              <Button onClick={() => void onEnterMarks()} className="w-full">Save Marks</Button>
            </div>
          </Card>
        </div>

        {reportCard && (
          <Card title="Student Report Card Preview">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div><span className="text-slate-500">Marks:</span> <strong>{reportCard.totalObtained} / {reportCard.totalMax}</strong></div>
              <div><span className="text-slate-500">Percentage:</span> <strong>{reportCard.percentage}%</strong></div>
              <div><span className="text-slate-500">Grade:</span> <Badge tone="info">{reportCard.overallGrade}</Badge></div>
              <div><span className="text-slate-500">Result:</span> <Badge tone={reportCard.resultStatus === 'PASS' ? 'success' : 'danger'}>{reportCard.resultStatus}</Badge></div>
            </div>
          </Card>
        )}

        <Card title="Exam Cycles & Result Publishing">
          {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : exams.length === 0 ? (
            <EmptyState title="No examinations scheduled" description="Create an exam above to configure subjects, enter marks, and publish report cards." />
          ) : (
            <div className="divide-y divide-slate-200">
              {exams.map((ex) => (
                <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    {editingExamId === ex.id ? (
                      <div className="flex items-center gap-2">
                        <input value={editExamName} onChange={(e) => setEditExamName(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <Button size="sm" onClick={() => void onSaveExamEdit()}>Save</Button>
                        <Button size="sm" variant="secondary" onClick={() => setEditingExamId(null)}>Cancel</Button>
                      </div>
                    ) : (
                      <>
                        <div className="font-medium text-slate-900">{ex.name}</div>
                        <div className="text-xs text-slate-500">{ex.examType} • {ex.boardType} • {ex.subjects.length} Subjects</div>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={ex.status === 'PUBLISHED' ? 'success' : 'warning'}>{ex.status}</Badge>
                    {ex.status !== 'PUBLISHED' ? (
                      <>
                        <Button variant="secondary" onClick={() => { setEditingExamId(ex.id); setEditExamName(ex.name); }} className="px-2.5 py-1 text-xs">Edit</Button>
                        <Button onClick={() => void onPublish(ex.id)} className="px-3 py-1 text-xs">Publish Results</Button>
                        <Button variant="danger" onClick={() => void schoolErpApi.delete(`/exams/${ex.id}`).then(() => loadAll())} className="px-2.5 py-1 text-xs">Delete</Button>
                      </>
                    ) : (
                      <Button variant="secondary" onClick={() => void onViewReportCard(ex.id)} className="px-3 py-1 text-xs">View Report Card</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
