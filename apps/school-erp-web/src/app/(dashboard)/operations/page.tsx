'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';

interface SchoolItem { id: string; name: string; code: string; }
interface EmployeeItem { id: string; employeeCode: string; fullName: string; designation: string; department: string; }
interface VehicleItem { id: string; registrationNumber: string; capacity: number; }
interface BookItem { id: string; title: string; author: string; availableCopies: number; }

export default function OperationsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Forms
  const [empCode, setEmpCode] = useState('');
  const [empName, setEmpName] = useState('');
  const [empDesig, setEmpDesig] = useState('Teacher');
  const [empDept, setEmpDept] = useState('Academics');

  const [vehReg, setVehReg] = useState('');
  const [vehCap, setVehCap] = useState(40);

  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookCopies, setBookCopies] = useState(5);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, empRes, vehRes, bookRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<EmployeeItem[]>('/hr/employees'),
        schoolErpApi.get<VehicleItem[]>('/transport/vehicles'),
        schoolErpApi.get<BookItem[]>('/operations/books'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      setSchools(sList);
      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
      setEmployees(Array.isArray(empRes) ? empRes : []);
      setVehicles(Array.isArray(vehRes) ? vehRes : []);
      setBooks(Array.isArray(bookRes) ? bookRes : []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) { router.push('/login'); return; }
      setError(err instanceof Error ? err.message : 'Failed to load operations data');
    } finally {
      setLoading(false);
    }
  }, [router, schoolId]);

  useEffect(() => {
    if (!getStoredAccessToken()) { router.push('/login'); return; }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadAll();
  }, [loadAll, router]);

  const onCreateEmployee = async () => {
    if (!schoolId || !empCode || !empName) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/hr/employees', {
        schoolId,
        employeeCode: empCode,
        fullName: empName,
        designation: empDesig,
        department: empDept,
        joiningDate: new Date().toISOString().slice(0, 10),
      });
      setSuccessMsg(`Employee "${empName}" added.`);
      setEmpCode(''); setEmpName('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to add employee'); }
  };

  const onCreateVehicle = async () => {
    if (!schoolId || !vehReg) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/transport/vehicles', {
        schoolId,
        registrationNumber: vehReg.toUpperCase(),
        capacity: Number(vehCap),
      });
      setSuccessMsg(`Vehicle "${vehReg.toUpperCase()}" added.`);
      setVehReg('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to add vehicle'); }
  };

  const onCreateBook = async () => {
    if (!schoolId || !bookTitle || !bookAuthor) return;
    setError(null); setSuccessMsg(null);
    try {
      await schoolErpApi.post('/operations/books', {
        schoolId,
        title: bookTitle,
        author: bookAuthor,
        totalCopies: Number(bookCopies),
      });
      setSuccessMsg(`Book "${bookTitle}" added to library.`);
      setBookTitle(''); setBookAuthor('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to add book'); }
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
        { label: 'Teacher Tasks & Progress', href: '/tasks' },
        { label: 'HR & Operations', href: '/operations', active: true },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">HR, Transport & Library Operations</h1>
            <p className="text-sm text-slate-500">Manage employees, school buses, and library catalog dynamically.</p>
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
          <Card title="Staff & HR">
            <div className="space-y-2.5 pb-4">
              <InputField label="Employee Code" placeholder="EMP-001" value={empCode} onChange={(e) => setEmpCode(e.target.value)} />
              <InputField label="Full Name" placeholder="Meera Joshi" value={empName} onChange={(e) => setEmpName(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <InputField label="Designation" value={empDesig} onChange={(e) => setEmpDesig(e.target.value)} />
                <InputField label="Department" value={empDept} onChange={(e) => setEmpDept(e.target.value)} />
              </div>
              <Button onClick={() => void onCreateEmployee()} className="w-full">Add Employee</Button>
            </div>
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : employees.length === 0 ? (
              <EmptyState title="No employees" description="Add your first employee above." />
            ) : (
              <div className="divide-y divide-slate-200">
                {employees.map((e) => (
                  <div key={e.id} className="py-2">
                    <div className="font-medium text-slate-900">{e.fullName}</div>
                    <div className="text-xs text-slate-500">{e.employeeCode} • {e.designation} ({e.department})</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Transport Fleet">
            <div className="space-y-2.5 pb-4">
              <InputField label="Vehicle Registration #" placeholder="GJ-01-AB-1234" value={vehReg} onChange={(e) => setVehReg(e.target.value)} />
              <InputField label="Seat Capacity" type="number" value={vehCap} onChange={(e) => setVehCap(Number(e.target.value))} />
              <Button onClick={() => void onCreateVehicle()} className="w-full">Add Vehicle</Button>
            </div>
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : vehicles.length === 0 ? (
              <EmptyState title="No vehicles" description="Add school buses above." />
            ) : (
              <div className="divide-y divide-slate-200">
                {vehicles.map((v) => (
                  <div key={v.id} className="flex items-center justify-between py-2">
                    <span className="font-medium text-slate-900">{v.registrationNumber}</span>
                    <Badge tone="info">{v.capacity} seats</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Library Catalog">
            <div className="space-y-2.5 pb-4">
              <InputField label="Book Title" placeholder="NCERT Science Class 8" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} />
              <InputField label="Author" placeholder="NCERT" value={bookAuthor} onChange={(e) => setBookAuthor(e.target.value)} />
              <InputField label="Copies" type="number" value={bookCopies} onChange={(e) => setBookCopies(Number(e.target.value))} />
              <Button onClick={() => void onCreateBook()} className="w-full">Add Book</Button>
            </div>
            {loading ? <div className="h-16 animate-pulse rounded-md bg-slate-100" /> : books.length === 0 ? (
              <EmptyState title="No books cataloged" description="Add library books above." />
            ) : (
              <div className="divide-y divide-slate-200">
                {books.map((b) => (
                  <div key={b.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium text-slate-900">{b.title}</div>
                      <div className="text-xs text-slate-500">{b.author}</div>
                    </div>
                    <Badge tone="success">{b.availableCopies} avail</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
