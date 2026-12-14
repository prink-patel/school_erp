'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { computeDynamicParameters, type DynamicParameterDef, formatPaiseToINR, rupeesToPaise } from '@shivvilon/shared-types';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; code: string; }
interface StudentItem { id: string; fullName: string; admissionNumber: string; }
interface FeeStructureItem { id: string; name: string; totalPaise: number; classId: string; }
interface LedgerItem {
  id: string;
  studentId: string;
  feeStructureId: string;
  grossPaise: number;
  concessionPaise: number;
  paidPaise: number;
  status: string;
  payments?: Array<{ id: string; amountPaise: number; mode: string; receipt?: { receiptNumber: string } }>;
}

export default function FinancePage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [structures, setStructures] = useState<FeeStructureItem[]>([]);
  const [ledgers, setLedgers] = useState<LedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Fee Structure form
  const [schoolId, setSchoolId] = useState('');
  const [planName, setPlanName] = useState('');
  const [classId, setClassId] = useState('GRADE-1');
  const [amountRupees, setAmountRupees] = useState('25000');
  const [editFsId, setEditFsId] = useState<string | null>(null);
  const [feeParams, setFeeParams] = useState<DynamicParameterDef[]>([]);
  const [feeInputs, setFeeInputs] = useState<Record<string, number>>({});

  // Assign Ledger form
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignStructureId, setAssignStructureId] = useState('');
  const [concessionRupees, setConcessionRupees] = useState('0');

  // Payment form
  const [payAmountRupees, setPayAmountRupees] = useState<Record<string, string>>({});
  const [payMode, setPayMode] = useState<'CASH' | 'UPI' | 'CARD' | 'CHEQUE' | 'RAZORPAY'>('UPI');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, stuRes, fsRes, ledRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<{ items: StudentItem[] }>('/students'),
        schoolErpApi.get<FeeStructureItem[]>('/finance/fee-structures'),
        schoolErpApi.get<LedgerItem[]>('/finance/ledgers'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      const stList = stuRes.items ?? [];
      const fList = Array.isArray(fsRes) ? fsRes : [];
      setSchools(sList);
      setStudents(stList);
      setStructures(fList);
      setLedgers(Array.isArray(ledRes) ? ledRes : []);

      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      const targetSchool = schoolId || sList[0]?.id;
      if (targetSchool) {
        const pRes = await schoolErpApi.get<DynamicParameterDef[]>(
          `/schools/parameters?schoolId=${encodeURIComponent(targetSchool)}&module=FEES`,
        );
        setFeeParams(Array.isArray(pRes) ? pRes : []);
      }
      if (stList[0]?.id && !assignStudentId) setAssignStudentId(stList[0].id);
      if (fList[0]?.id && !assignStructureId) setAssignStructureId(fList[0].id);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load finance data');
    } finally {
      setLoading(false);
    }
  }, [assignStructureId, assignStudentId, router, schoolId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const dynamicFeeCalc = computeDynamicParameters(feeParams, feeInputs);

  const onCreateStructure = async () => {
    if (!schoolId || !planName) return;
    setError(null); setSuccessMsg(null);
    try {
      if (editFsId) {
        await schoolErpApi.patch(`/finance/fee-structures/${editFsId}`, {
          name: planName,
          classId,
          totalPaise: rupeesToPaise(Number(amountRupees)),
        });
        setSuccessMsg(`Fee structure "${planName}" updated.`);
        setEditFsId(null);
      } else {
        await schoolErpApi.post('/finance/fee-structures', {
          schoolId,
          academicYearId: '2026-27',
          classId,
          name: planName,
          totalPaise: rupeesToPaise(Number(amountRupees)),
        });
        setSuccessMsg(`Fee structure "${planName}" created.`);
      }
      setPlanName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save fee structure'); }
  };

  const onAssignLedger = async () => {
    if (!schoolId || !assignStudentId || !assignStructureId) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/finance/ledgers', {
        schoolId,
        studentId: assignStudentId,
        academicYearId: '2026-27',
        feeStructureId: assignStructureId,
        concessionPaise: rupeesToPaise(Number(concessionRupees || 0)),
        dueDate: '2026-06-30',
      });
      setSuccessMsg('Student fee ledger assigned.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to assign ledger'); }
  };

  const onCollectPayment = async (ledger: LedgerItem) => {
    const rawRupees = Number(payAmountRupees[ledger.id] ?? (ledger.grossPaise - ledger.concessionPaise - ledger.paidPaise) / 100);
    setError(null); setSuccessMsg(null);
    try {
      const res = await schoolErpApi.post<{ receipt?: { receiptNumber: string } }>('/finance/payments/collect', {
        ledgerId: ledger.id,
        amountPaise: rupeesToPaise(rawRupees),
        mode: payMode,
      });
      setSuccessMsg(`Payment captured! Receipt issued: ${res.receipt?.receiptNumber ?? 'OK'}`);
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to collect payment'); }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/finance')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Fees, Ledgers & Receipt Collection</h1>
            <p className="text-sm text-slate-500">Full integer-paise fee structures, student ledger assignment, and counter/Razorpay receipt generation.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          )}
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 md:grid-cols-2">
          <Card title="1. Fee Structures">
            <div className="grid gap-3 sm:grid-cols-3">
              <InputField label="Plan Name" value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Annual Tuition" />
              <InputField label="Class" value={classId} onChange={(e) => setClassId(e.target.value)} />
              <InputField label="Amount (INR)" type="number" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} />
            </div>
            {feeParams.length > 0 && (
              <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 space-y-2">
                <div className="text-xs font-semibold text-indigo-700">Dynamic Fee Parameters</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {feeParams.filter((p) => p.calculationType === 'INPUT').map((p) => (
                    <InputField
                      key={p.id}
                      label={p.label}
                      type="number"
                      value={feeInputs[p.key] ?? p.defaultValue}
                      onChange={(e) => setFeeInputs((prev) => ({ ...prev, [p.key]: Number(e.target.value) }))}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-indigo-900">Calculated Total: ₹{dynamicFeeCalc.total.toLocaleString('en-IN')}</span>
                  <Button size="sm" variant="secondary" onClick={() => setAmountRupees(String(dynamicFeeCalc.total))}>Apply Total</Button>
                </div>
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Button onClick={() => void onCreateStructure()}>{editFsId ? 'Save Changes' : 'Create Fee Structure'}</Button>
              {editFsId && <Button variant="secondary" onClick={() => { setEditFsId(null); setPlanName(''); }}>Cancel</Button>}
            </div>
            <div className="mt-4 divide-y divide-slate-200">
              {structures.map((fs) => (
                <div key={fs.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{fs.name} ({fs.classId})</span>
                  <div className="flex items-center gap-2">
                    <Badge tone="info">{formatPaiseToINR(fs.totalPaise)}</Badge>
                    <button onClick={() => { setEditFsId(fs.id); setPlanName(fs.name); setClassId(fs.classId); setAmountRupees(String(fs.totalPaise / 100)); }} className="text-xs text-indigo-600 hover:underline">Edit</button>
                    <button onClick={() => void schoolErpApi.delete(`/finance/fee-structures/${fs.id}`).then(() => loadAll())} className="text-xs text-rose-600 hover:underline">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="2. Assign Fee Ledger to Student">
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Student</label>
                <select value={assignStudentId} onChange={(e) => setAssignStudentId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  {students.map((st) => <option key={st.id} value={st.id}>{st.fullName} ({st.admissionNumber})</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Fee Structure</label>
                <select value={assignStructureId} onChange={(e) => setAssignStructureId(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  {structures.map((fs) => <option key={fs.id} value={fs.id}>{fs.name} — {formatPaiseToINR(fs.totalPaise)}</option>)}
                </select>
              </div>
              <InputField label="Concession / Scholarship (INR)" type="number" value={concessionRupees} onChange={(e) => setConcessionRupees(e.target.value)} />
              <Button onClick={() => void onAssignLedger()} className="w-full">Assign Student Ledger</Button>
            </div>
          </Card>
        </div>

        <Card title="3. Student Fee Ledgers & Payment Collection" description="Collect fees and generate sequential receipts">
          {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : ledgers.length === 0 ? (
            <EmptyState title="No student ledgers assigned yet" description="Assign a fee structure to a student above to collect payments and issue receipts." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Student</th>
                    <th className="py-2 pr-4">Net Payable</th>
                    <th className="py-2 pr-4">Paid</th>
                    <th className="py-2 pr-4">Balance</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Receipts</th>
                    <th className="py-2">Collect Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ledgers.map((l) => {
                    const stu = students.find((s) => s.id === l.studentId);
                    const net = l.grossPaise - l.concessionPaise;
                    const bal = Math.max(0, net - l.paidPaise);
                    return (
                      <tr key={l.id}>
                        <td className="py-3 pr-4 font-medium">{stu ? `${stu.fullName} (${stu.admissionNumber})` : l.studentId}</td>
                        <td className="py-3 pr-4">{formatPaiseToINR(net)}</td>
                        <td className="py-3 pr-4 text-emerald-700">{formatPaiseToINR(l.paidPaise)}</td>
                        <td className="py-3 pr-4 font-semibold">{formatPaiseToINR(bal)}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={l.status === 'PAID' ? 'success' : l.status === 'PARTIAL' ? 'warning' : 'danger'}>{l.status}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {l.payments?.map((p) => p.receipt?.receiptNumber).filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="py-3">
                          {bal > 0 && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                                value={payAmountRupees[l.id] ?? String(bal / 100)}
                                onChange={(e) => setPayAmountRupees((prev) => ({ ...prev, [l.id]: e.target.value }))}
                              />
                              <select value={payMode} onChange={(e) => setPayMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'CHEQUE' | 'RAZORPAY')} className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs">
                                <option value="UPI">UPI</option>
                                <option value="CASH">CASH</option>
                                <option value="CARD">CARD</option>
                                <option value="RAZORPAY">RAZORPAY</option>
                              </select>
                              <Button onClick={() => void onCollectPayment(l)} className="px-2.5 py-1 text-xs">Collect</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
