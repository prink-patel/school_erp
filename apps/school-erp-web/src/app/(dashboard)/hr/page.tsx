'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { computeDynamicParameters, type DynamicParameterDef } from '@shivvilon/shared-types';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; }
interface EmployeeItem {
  id: string;
  schoolId: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  joiningDate?: string;
}

export default function HrPayrollPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [hrParams, setHrParams] = useState<DynamicParameterDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Add / Edit Employee
  const [editingId, setEditingId] = useState<string | null>(null);
  const [empCode, setEmpCode] = useState('');
  const [empName, setEmpName] = useState('');
  const [empDesig, setEmpDesig] = useState('Teacher');
  const [empDept, setEmpDept] = useState('Academics');

  // Dynamic Salary Calculator
  const [salaryInputs, setSalaryInputs] = useState<Record<string, number>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, empRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<EmployeeItem[]>('/hr/employees'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      setSchools(sList);
      const targetSchool = schoolId || sList[0]?.id || '';
      if (targetSchool && !schoolId) setSchoolId(targetSchool);
      setEmployees(Array.isArray(empRes) ? empRes : []);

      if (targetSchool) {
        const pRes = await schoolErpApi.get<DynamicParameterDef[]>(
          `/schools/parameters?schoolId=${encodeURIComponent(targetSchool)}&module=HR_PAYROLL`,
        );
        setHrParams(Array.isArray(pRes) ? pRes : []);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load HR data');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onSaveEmployee = async () => {
    if (!schoolId || !empName.trim() || (!editingId && !empCode.trim())) {
      setError('School, Employee Code, and Full Name are required.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      if (editingId) {
        await schoolErpApi.patch(`/hr/employees/${editingId}`, {
          fullName: empName.trim(),
          designation: empDesig.trim(),
          department: empDept.trim(),
        });
        setSuccessMsg(`Updated employee "${empName.trim()}".`);
        setEditingId(null);
      } else {
        await schoolErpApi.post('/hr/employees', {
          schoolId,
          employeeCode: empCode.trim(),
          fullName: empName.trim(),
          designation: empDesig.trim(),
          department: empDept.trim(),
          joiningDate: new Date().toISOString().slice(0, 10),
        });
        setSuccessMsg(`Added employee "${empName.trim()}".`);
      }
      setEmpCode(''); setEmpName('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee');
    }
  };

  const onDeleteEmployee = async (id: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/hr/employees/${id}`);
      setSuccessMsg('Employee deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete employee');
    }
  };

  const payrollCalc = useMemo(() => computeDynamicParameters(hrParams, salaryInputs), [hrParams, salaryInputs]);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/hr')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">HR & Payroll Management</h1>
            <p className="text-sm text-slate-500">Manage staff directory with full CRUD and dynamic payroll parameter calculations.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title={editingId ? 'Edit Staff Member' : 'Add Staff Member'} className="lg:col-span-1">
            <div className="space-y-3">
              {!editingId && (
                <InputField label="Employee Code" value={empCode} onChange={(e) => setEmpCode(e.target.value)} placeholder="EMP-001" />
              )}
              <InputField label="Full Name" value={empName} onChange={(e) => setEmpName(e.target.value)} placeholder="Meera Nair" />
              <InputField label="Designation" value={empDesig} onChange={(e) => setEmpDesig(e.target.value)} />
              <InputField label="Department" value={empDept} onChange={(e) => setEmpDept(e.target.value)} />
              <div className="flex gap-2">
                <Button className="flex-1" onClick={onSaveEmployee}>{editingId ? 'Save Changes' : 'Add Employee'}</Button>
                {editingId && (
                  <Button variant="secondary" onClick={() => { setEditingId(null); setEmpCode(''); setEmpName(''); }}>Cancel</Button>
                )}
              </div>
            </div>
          </Card>

          <Card title="Staff Directory" description={`${employees.length} staff member(s)`} className="lg:col-span-2">
            {loading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading staff...</div>
            ) : employees.length === 0 ? (
              <EmptyState title="No employees added" description="Add staff members using the form on the left." />
            ) : (
              <div className="space-y-2">
                {employees.map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{e.fullName}</span>
                        <Badge variant="info">{e.employeeCode}</Badge>
                      </div>
                      <div className="text-xs text-slate-500">{e.designation} · {e.department}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(e.id);
                          setEmpCode(e.employeeCode);
                          setEmpName(e.fullName);
                          setEmpDesig(e.designation);
                          setEmpDept(e.department);
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => void onDeleteEmployee(e.id)}>Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card
          title="Dynamic Payroll Parameter Calculator"
          description={hrParams.length > 0 ? 'Calculated live from your HR_PAYROLL parameters' : 'Configure HR_PAYROLL parameters in Dynamic Parameters to enable custom salary formulas.'}
        >
          {hrParams.length === 0 ? (
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">No HR_PAYROLL parameters configured yet.</span>
              <Button variant="secondary" onClick={() => router.push('/parameters')}>Configure Parameters</Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                {hrParams.filter((p) => p.calculationType === 'INPUT').map((p) => (
                  <InputField
                    key={p.id}
                    label={`${p.label} (${p.key})`}
                    type="number"
                    value={salaryInputs[p.key] ?? p.defaultValue}
                    onChange={(e) => setSalaryInputs((prev) => ({ ...prev, [p.key]: Number(e.target.value) }))}
                  />
                ))}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                {payrollCalc.breakdown.map((b) => (
                  <div key={b.key} className="flex justify-between text-sm">
                    <span>{b.label}</span>
                    <span className="font-semibold">₹{b.computedValue.toLocaleString('en-IN')}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-emerald-700">
                  <span>Net Calculated Pay</span>
                  <span>₹{payrollCalc.total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
