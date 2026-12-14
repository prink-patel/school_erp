'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; code: string; }
interface YearItem { id: string; name: string; isCurrent: boolean; }
interface SectionItem { id: string; name: string; classNumber?: string | null; capacity: number; }
interface ClassItem { id: string; name: string; boardType: string; sections: SectionItem[]; }
interface SubjectItem { id: string; classId?: string | null; name: string; code: string; category: string; }

export default function AcademicsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [years, setYears] = useState<YearItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [activeTab, setActiveTab] = useState<'STANDARDS' | 'SUBJECTS' | 'YEARS'>('STANDARDS');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Forms
  const [schoolId, setSchoolId] = useState('');
  const [yearName, setYearName] = useState('2026-27');
  const [selectedYearId, setSelectedYearId] = useState('');

  const [editClassId, setEditClassId] = useState<string | null>(null);
  const [dhoranName, setDhoranName] = useState('');

  const [sittingClassId, setSittingClassId] = useState('');
  const [divisionName, setDivisionName] = useState('A');
  const [classNumber, setClassNumber] = useState('Room 101');

  const [editSubjectId, setEditSubjectId] = useState<string | null>(null);
  const [subjectClassId, setSubjectClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, yrRes, clsRes, subRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<YearItem[]>('/academics/years'),
        schoolErpApi.get<ClassItem[]>('/academics/classes'),
        schoolErpApi.get<SubjectItem[]>('/academics/subjects'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const yList = Array.isArray(yrRes) ? yrRes : [];
      const cList = Array.isArray(clsRes) ? clsRes : [];
      setSchools(sList);
      setYears(yList);
      setClasses(cList);
      setSubjects(Array.isArray(subRes) ? subRes : []);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      if (yList[0]?.id && !selectedYearId) setSelectedYearId(yList[0].id);
      if (cList[0]?.id && !sittingClassId) setSittingClassId(cList[0].id);
      if (cList[0]?.id && !subjectClassId) setSubjectClassId(cList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load academics');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId, selectedYearId, sittingClassId, subjectClassId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onSaveYear = async () => {
    if (!schoolId || !yearName.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/academics/years', {
        schoolId,
        name: yearName.trim(),
        startDate: '2026-04-01',
        endDate: '2027-03-31',
        isCurrent: true,
      });
      setSuccessMsg(`Created Academic Year ${yearName}.`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to create year'); }
  };

  const onDeleteYear = async (id: string) => {
    try {
      await schoolErpApi.delete(`/academics/years/${id}`);
      setSuccessMsg('Academic Year deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete year'); }
  };

  const onSaveDhoran = async () => {
    if (!schoolId || !dhoranName.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      if (editClassId) {
        await schoolErpApi.patch(`/academics/classes/${editClassId}`, { name: dhoranName.trim() });
        setSuccessMsg(`Updated Standard "${dhoranName.trim()}".`);
        setEditClassId(null);
      } else {
        if (!selectedYearId) { setError('Create an Academic Year first.'); return; }
        await schoolErpApi.post('/academics/classes', {
          schoolId,
          academicYearId: selectedYearId,
          name: dhoranName.trim(),
          sortOrder: classes.length + 1,
        });
        setSuccessMsg(`Added Standard "${dhoranName.trim()}".`);
      }
      setDhoranName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save standard'); }
  };

  const onDeleteClass = async (id: string) => {
    try {
      await schoolErpApi.delete(`/academics/classes/${id}`);
      setSuccessMsg('Standard deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete standard'); }
  };

  const onAddSection = async () => {
    if (!schoolId || !sittingClassId || !divisionName.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post(`/academics/classes/${sittingClassId}/sections`, {
        schoolId,
        name: divisionName.trim(),
        classNumber: classNumber.trim() || undefined,
        capacity: 40,
      });
      setSuccessMsg(`Assigned Division ${divisionName} (${classNumber}).`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign room'); }
  };

  const onDeleteSection = async (id: string) => {
    try {
      await schoolErpApi.delete(`/academics/sections/${id}`);
      setSuccessMsg('Division deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete division'); }
  };

  const onSaveSubject = async () => {
    if (!schoolId || !subjectName.trim() || !subjectCode.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      if (editSubjectId) {
        await schoolErpApi.patch(`/academics/subjects/${editSubjectId}`, {
          name: subjectName.trim(),
          code: subjectCode.trim().toUpperCase(),
          classId: subjectClassId || undefined,
        });
        setSuccessMsg(`Updated subject "${subjectName.trim()}".`);
        setEditSubjectId(null);
      } else {
        await schoolErpApi.post('/academics/subjects', {
          schoolId,
          classId: subjectClassId || undefined,
          name: subjectName.trim(),
          code: subjectCode.trim().toUpperCase(),
        });
        setSuccessMsg(`Added subject "${subjectName.trim()}".`);
      }
      setSubjectName(''); setSubjectCode('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save subject'); }
  };

  const onDeleteSubject = async (id: string) => {
    try {
      await schoolErpApi.delete(`/academics/subjects/${id}`);
      setSuccessMsg('Subject deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete subject'); }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/academics')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Academics & Classes</h1>
            <p className="text-sm text-slate-500">Manage Academic Years, Standards (Dhoran), Class Numbers/Divisions, and Subjects with full CRUD.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setActiveTab('STANDARDS')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeTab === 'STANDARDS' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            Standards & Class Rooms ({classes.length})
          </button>
          <button type="button" onClick={() => setActiveTab('SUBJECTS')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeTab === 'SUBJECTS' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            Subjects ({subjects.length})
          </button>
          <button type="button" onClick={() => setActiveTab('YEARS')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeTab === 'YEARS' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            Academic Years ({years.length})
          </button>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading academics...</div>
        ) : activeTab === 'YEARS' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Add Academic Year">
              <div className="space-y-3">
                <InputField label="Year Name" value={yearName} onChange={(e) => setYearName(e.target.value)} placeholder="2026-27" />
                <Button className="w-full" onClick={onSaveYear}>Create Academic Year</Button>
              </div>
            </Card>
            <Card title="Academic Years" className="lg:col-span-2">
              {years.length === 0 ? <EmptyState title="No academic years" description="Create your first academic year." /> : (
                <div className="space-y-2">
                  {years.map((y) => (
                    <div key={y.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{y.name}</span>
                        {y.isCurrent && <Badge variant="success">Current</Badge>}
                      </div>
                      <Button size="sm" variant="danger" onClick={() => void onDeleteYear(y.id)}>Delete</Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : activeTab === 'STANDARDS' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4">
              <Card title={editClassId ? 'Edit Standard' : 'Add Standard (Dhoran)'}>
                <div className="space-y-3">
                  {!editClassId && years.length > 0 && (
                    <select value={selectedYearId} onChange={(e) => setSelectedYearId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                      {years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                    </select>
                  )}
                  <InputField label="Standard Name" value={dhoranName} onChange={(e) => setDhoranName(e.target.value)} placeholder="Std 10 / Dhoran 10" />
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={onSaveDhoran}>{editClassId ? 'Save Changes' : 'Add Standard'}</Button>
                    {editClassId && <Button variant="secondary" onClick={() => { setEditClassId(null); setDhoranName(''); }}>Cancel</Button>}
                  </div>
                </div>
              </Card>
              <Card title="Assign Division & Room">
                <div className="space-y-3">
                  <select value={sittingClassId} onChange={(e) => setSittingClassId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <InputField label="Division" value={divisionName} onChange={(e) => setDivisionName(e.target.value)} />
                    <InputField label="Class Number" value={classNumber} onChange={(e) => setClassNumber(e.target.value)} />
                  </div>
                  <Button className="w-full" onClick={onAddSection}>Assign Division</Button>
                </div>
              </Card>
            </div>
            <Card title="Standards & Divisions" className="lg:col-span-2">
              {classes.length === 0 ? <EmptyState title="No standards yet" description="Add your first Standard (Dhoran)." /> : (
                <div className="space-y-3">
                  {classes.map((c) => (
                    <div key={c.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{c.name}</span>
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="secondary" onClick={() => { setEditClassId(c.id); setDhoranName(c.name); }}>Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => void onDeleteClass(c.id)}>Delete</Button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(c.sections ?? []).map((s) => (
                          <div key={s.id} className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs">
                            <span>Div {s.name}{s.classNumber ? ` (${s.classNumber})` : ''}</span>
                            <button type="button" onClick={() => void onDeleteSection(s.id)} className="text-rose-600 hover:font-bold">×</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title={editSubjectId ? 'Edit Subject' : 'Add Subject'}>
              <div className="space-y-3">
                <select value={subjectClassId} onChange={(e) => setSubjectClassId(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <InputField label="Subject Name" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Mathematics" />
                <InputField label="Subject Code" value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} placeholder="MATH-10" />
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={onSaveSubject}>{editSubjectId ? 'Save Changes' : 'Add Subject'}</Button>
                  {editSubjectId && <Button variant="secondary" onClick={() => { setEditSubjectId(null); setSubjectName(''); setSubjectCode(''); }}>Cancel</Button>}
                </div>
              </div>
            </Card>
            <Card title="Subjects List" className="lg:col-span-2">
              {subjects.length === 0 ? <EmptyState title="No subjects yet" description="Add subjects for your standards." /> : (
                <div className="space-y-2">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                      <div>
                        <span className="font-semibold text-slate-900">{sub.name}</span>
                        <span className="ml-2 font-mono text-xs text-slate-500">{sub.code}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => { setEditSubjectId(sub.id); setSubjectName(sub.name); setSubjectCode(sub.code); setSubjectClassId(sub.classId ?? ''); }}>Edit</Button>
                        <Button size="sm" variant="danger" onClick={() => void onDeleteSubject(sub.id)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
