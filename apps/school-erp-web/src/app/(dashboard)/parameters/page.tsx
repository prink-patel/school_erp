'use client';

import { ApiClientError } from '@shivvilon/api-client';
import {
  computeDynamicParameters,
  type DynamicCalculationType,
  type DynamicModuleType,
  type DynamicParameterDef,
} from '@shivvilon/shared-types';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; }

const MODULES: Array<{ value: DynamicModuleType; label: string }> = [
  { value: 'EXAMINATIONS', label: 'Examinations & Grading' },
  { value: 'FEES', label: 'Fees & Finance' },
  { value: 'HR_PAYROLL', label: 'HR & Payroll' },
  { value: 'STUDENT_PROGRESS', label: 'Student Progress Index' },
  { value: 'CUSTOM', label: 'Custom Module' },
];

export default function DynamicParametersPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [activeModule, setActiveModule] = useState<DynamicModuleType>('EXAMINATIONS');
  const [params, setParams] = useState<DynamicParameterDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Create / Edit Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [inputType, setInputType] = useState<'NUMBER' | 'PERCENTAGE' | 'CURRENCY'>('NUMBER');
  const [calculationType, setCalculationType] = useState<DynamicCalculationType>('INPUT');
  const [defaultValue, setDefaultValue] = useState(0);
  const [weightage, setWeightage] = useState(0);
  const [formula, setFormula] = useState('');
  const [sortOrder, setSortOrder] = useState(1);

  // Live Simulator
  const [simInputs, setSimInputs] = useState<Record<string, number>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const schRes = await schoolErpApi.get<SchoolItem[]>('/schools');
      const sList = Array.isArray(schRes) ? schRes : [];
      setSchools(sList);
      const targetSchool = schoolId || sList[0]?.id || '';
      if (targetSchool && !schoolId) setSchoolId(targetSchool);
      if (targetSchool) {
        const pRes = await schoolErpApi.get<DynamicParameterDef[]>(
          `/schools/parameters?schoolId=${encodeURIComponent(targetSchool)}&module=${encodeURIComponent(activeModule)}`,
        );
        setParams(Array.isArray(pRes) ? pRes : []);
      } else {
        setParams([]);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load dynamic parameters');
    } finally {
      setLoading(false);
    }
  }, [activeModule, router, schoolId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const resetForm = () => {
    setEditingId(null);
    setKeyInput('');
    setLabelInput('');
    setInputType('NUMBER');
    setCalculationType('INPUT');
    setDefaultValue(0);
    setWeightage(0);
    setFormula('');
    setSortOrder(params.length + 1);
  };

  const onSaveParameter = async () => {
    if (!schoolId || !labelInput.trim() || (!editingId && !keyInput.trim())) {
      setError('School, Parameter Key, and Label are required.');
      return;
    }
    setError(null); setSuccessMsg(null);
    try {
      if (editingId) {
        await schoolErpApi.patch(`/schools/parameters/${editingId}`, {
          label: labelInput.trim(),
          inputType,
          calculationType,
          defaultValue,
          weightage: calculationType === 'PERCENTAGE' ? weightage : null,
          formula: formula.trim() || null,
          sortOrder,
        });
        setSuccessMsg(`Updated parameter "${labelInput.trim()}".`);
      } else {
        await schoolErpApi.post('/schools/parameters', {
          schoolId,
          module: activeModule,
          key: keyInput.trim(),
          label: labelInput.trim(),
          inputType,
          calculationType,
          defaultValue,
          weightage: calculationType === 'PERCENTAGE' ? weightage : undefined,
          formula: formula.trim() || undefined,
          sortOrder,
        });
        setSuccessMsg(`Added parameter "${labelInput.trim()}".`);
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save parameter');
    }
  };

  const onDeleteParameter = async (id: string) => {
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.delete(`/schools/parameters/${id}`);
      setSuccessMsg('Parameter deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete parameter');
    }
  };

  const simResult = useMemo(() => computeDynamicParameters(params, simInputs), [params, simInputs]);

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/parameters')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dynamic Parameters & Formula Engine</h1>
            <p className="text-sm text-slate-500">Define custom fields, weights, percentages, and live calculation formulas for any school module.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>

        {/* Module Tabs */}
        <div className="flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => { setActiveModule(m.value); resetForm(); }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeModule === m.value ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title={editingId ? 'Edit Parameter' : 'Add Dynamic Parameter'} className="lg:col-span-1">
            <div className="space-y-3">
              {!editingId && (
                <InputField
                  label="Variable Key (used in formulas)"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="e.g., theory, basic_pay, hra"
                />
              )}
              <InputField
                label="Display Label"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="e.g., Theory Marks (70%)"
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Input Type</label>
                  <select value={inputType} onChange={(e) => setInputType(e.target.value as typeof inputType)} className="w-full rounded-md border border-slate-300 px-2 py-2 text-xs">
                    <option value="NUMBER">Number</option>
                    <option value="PERCENTAGE">Percentage</option>
                    <option value="CURRENCY">Currency (₹)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Calculation</label>
                  <select value={calculationType} onChange={(e) => setCalculationType(e.target.value as DynamicCalculationType)} className="w-full rounded-md border border-slate-300 px-2 py-2 text-xs">
                    <option value="INPUT">User Input</option>
                    <option value="FIXED">Fixed Value</option>
                    <option value="PERCENTAGE">% of Base</option>
                    <option value="FORMULA">Custom Formula</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Default Value" type="number" value={defaultValue} onChange={(e) => setDefaultValue(Number(e.target.value))} />
                <InputField label="Order" type="number" min={1} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
              </div>
              {calculationType === 'PERCENTAGE' && (
                <InputField label="Percentage (%)" type="number" value={weightage} onChange={(e) => setWeightage(Number(e.target.value))} />
              )}
              {(calculationType === 'FORMULA' || calculationType === 'PERCENTAGE') && (
                <InputField
                  label={calculationType === 'PERCENTAGE' ? 'Base Variable / Formula (blank = running total)' : 'Formula Expression'}
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="e.g., theory * 0.7 + practical * 0.3"
                />
              )}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={onSaveParameter}>{editingId ? 'Save Changes' : 'Add Parameter'}</Button>
                {editingId && <Button variant="secondary" onClick={resetForm}>Cancel</Button>}
              </div>
            </div>
          </Card>

          <Card title="Configured Parameters" description={`${params.length} parameter(s) in ${activeModule}`} className="lg:col-span-2">
            {loading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading parameters...</div>
            ) : params.length === 0 ? (
              <EmptyState title="No parameters configured" description="Add parameters on the left to build custom dynamic calculations." />
            ) : (
              <div className="space-y-2">
                {params.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{p.label}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-indigo-700">{p.key}</span>
                        <Badge variant="info">{p.calculationType}</Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Order #{p.sortOrder} · Default: {p.defaultValue}
                        {p.weightage != null ? ` · ${p.weightage}%` : ''}
                        {p.formula ? ` · Formula: ${p.formula}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(p.id);
                          setKeyInput(p.key);
                          setLabelInput(p.label);
                          setInputType(p.inputType);
                          setCalculationType(p.calculationType);
                          setDefaultValue(p.defaultValue);
                          setWeightage(p.weightage ?? 0);
                          setFormula(p.formula ?? '');
                          setSortOrder(p.sortOrder);
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => void onDeleteParameter(p.id)}>Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Live Dynamic Calculator */}
        {params.length > 0 && (
          <Card title="Live Dynamic Calculation Simulator" description="Enter sample input values to test your parameter formulas in real time.">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                {params.filter((p) => p.calculationType === 'INPUT').map((p) => (
                  <InputField
                    key={p.id}
                    label={`${p.label} (${p.key})`}
                    type="number"
                    value={simInputs[p.key] ?? p.defaultValue}
                    onChange={(e) => setSimInputs((prev) => ({ ...prev, [p.key]: Number(e.target.value) }))}
                  />
                ))}
                {params.every((p) => p.calculationType !== 'INPUT') && (
                  <div className="text-sm text-slate-500">All parameters in this module are Fixed / Calculated.</div>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Output Breakdown</div>
                {simResult.breakdown.map((b) => (
                  <div key={b.key} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{b.label} <span className="font-mono text-xs text-slate-400">({b.key})</span></span>
                    <span className="font-semibold text-slate-900">{b.computedValue}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-indigo-700">
                  <span>Calculated Total</span>
                  <span>{simResult.total}</span>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
