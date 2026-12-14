'use client';

import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { clearSchoolErpSession, getStoredAccessToken, getStoredUserEmail, schoolErpApi } from '@/lib/api';
import { getSchoolErpNav } from '@/lib/nav';

interface SchoolItem { id: string; name: string; }
interface VehicleItem { id: string; registrationNumber: string; capacity: number; }
interface BookItem { id: string; title: string; author: string; totalCopies?: number; availableCopies: number; }

export default function OperationsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [activeTab, setActiveTab] = useState<'TRANSPORT' | 'LIBRARY'>('TRANSPORT');
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  // Vehicle form
  const [editVehId, setEditVehId] = useState<string | null>(null);
  const [vehReg, setVehReg] = useState('');
  const [vehCap, setVehCap] = useState(40);

  // Book form
  const [editBookId, setEditBookId] = useState<string | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookCopies, setBookCopies] = useState(5);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, vehRes, bookRes] = await Promise.all([
        schoolErpApi.get<SchoolItem[]>('/schools'),
        schoolErpApi.get<VehicleItem[]>('/transport/vehicles'),
        schoolErpApi.get<BookItem[]>('/operations/books'),
      ]);
      const sList = Array.isArray(schRes) ? schRes : [];
      setSchools(sList);
      if (sList[0]?.id && !schoolId) setSchoolId(sList[0].id);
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

  const onSaveVehicle = async () => {
    if (!schoolId || !vehReg.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      if (editVehId) {
        await schoolErpApi.patch(`/transport/vehicles/${editVehId}`, { registrationNumber: vehReg.trim(), capacity: vehCap });
        setSuccessMsg(`Updated vehicle "${vehReg.trim()}".`);
        setEditVehId(null);
      } else {
        await schoolErpApi.post('/transport/vehicles', { schoolId, registrationNumber: vehReg.trim(), capacity: vehCap });
        setSuccessMsg(`Vehicle "${vehReg.trim()}" registered.`);
      }
      setVehReg('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save vehicle'); }
  };

  const onDeleteVehicle = async (id: string) => {
    try {
      await schoolErpApi.delete(`/transport/vehicles/${id}`);
      setSuccessMsg('Vehicle deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete vehicle'); }
  };

  const onSaveBook = async () => {
    if (!schoolId || !bookTitle.trim() || !bookAuthor.trim()) return;
    setError(null); setSuccessMsg(null);
    try {
      if (editBookId) {
        await schoolErpApi.patch(`/operations/books/${editBookId}`, {
          title: bookTitle.trim(),
          author: bookAuthor.trim(),
          totalCopies: bookCopies,
          availableCopies: bookCopies,
        });
        setSuccessMsg(`Updated book "${bookTitle.trim()}".`);
        setEditBookId(null);
      } else {
        await schoolErpApi.post('/operations/books', {
          schoolId,
          title: bookTitle.trim(),
          author: bookAuthor.trim(),
          totalCopies: bookCopies,
        });
        setSuccessMsg(`Book "${bookTitle.trim()}" added.`);
      }
      setBookTitle(''); setBookAuthor('');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save book'); }
  };

  const onDeleteBook = async (id: string) => {
    try {
      await schoolErpApi.delete(`/operations/books/${id}`);
      setSuccessMsg('Book deleted.');
      await loadAll();
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to delete book'); }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => { clearSchoolErpSession(); router.push('/login'); }}
      navItems={getSchoolErpNav('/operations')}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Transport & Library Operations</h1>
            <p className="text-sm text-slate-500">Separated tabs for school transport fleet and library catalog with full CRUD.</p>
          </div>
          {schools.length > 0 && (
            <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('TRANSPORT')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeTab === 'TRANSPORT' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
          >
            Transport Fleet ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LIBRARY')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeTab === 'LIBRARY' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
          >
            Library Catalog ({books.length})
          </button>
        </div>

        {successMsg && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{successMsg}</div>}
        {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading operations...</div>
        ) : activeTab === 'TRANSPORT' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title={editVehId ? 'Edit Vehicle' : 'Add Vehicle'}>
              <div className="space-y-3">
                <InputField label="Registration Number" value={vehReg} onChange={(e) => setVehReg(e.target.value)} placeholder="GJ-01-AB-1234" />
                <InputField label="Seating Capacity" type="number" min={5} value={vehCap} onChange={(e) => setVehCap(Number(e.target.value))} />
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={onSaveVehicle}>{editVehId ? 'Save Changes' : 'Add Vehicle'}</Button>
                  {editVehId && <Button variant="secondary" onClick={() => { setEditVehId(null); setVehReg(''); }}>Cancel</Button>}
                </div>
              </div>
            </Card>
            <Card title="Registered Vehicles" className="lg:col-span-2">
              {vehicles.length === 0 ? <EmptyState title="No vehicles registered" description="Add your first bus or van." /> : (
                <div className="space-y-2">
                  {vehicles.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                      <div>
                        <span className="font-semibold text-slate-900">{v.registrationNumber}</span>
                        <span className="ml-2 text-xs text-slate-500">{v.capacity} seats</span>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => { setEditVehId(v.id); setVehReg(v.registrationNumber); setVehCap(v.capacity); }}>Edit</Button>
                        <Button size="sm" variant="danger" onClick={() => void onDeleteVehicle(v.id)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title={editBookId ? 'Edit Book' : 'Add Library Book'}>
              <div className="space-y-3">
                <InputField label="Book Title" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} placeholder="Concepts of Physics" />
                <InputField label="Author" value={bookAuthor} onChange={(e) => setBookAuthor(e.target.value)} placeholder="H.C. Verma" />
                <InputField label="Copies" type="number" min={1} value={bookCopies} onChange={(e) => setBookCopies(Number(e.target.value))} />
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={onSaveBook}>{editBookId ? 'Save Changes' : 'Add Book'}</Button>
                  {editBookId && <Button variant="secondary" onClick={() => { setEditBookId(null); setBookTitle(''); setBookAuthor(''); }}>Cancel</Button>}
                </div>
              </div>
            </Card>
            <Card title="Library Books" className="lg:col-span-2">
              {books.length === 0 ? <EmptyState title="No books in catalog" description="Add your first library book." /> : (
                <div className="space-y-2">
                  {books.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                      <div>
                        <div className="font-semibold text-slate-900">{b.title}</div>
                        <div className="text-xs text-slate-500">{b.author} · <Badge variant="info">{b.availableCopies} copies</Badge></div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => { setEditBookId(b.id); setBookTitle(b.title); setBookAuthor(b.author); setBookCopies(b.availableCopies); }}>Edit</Button>
                        <Button size="sm" variant="danger" onClick={() => void onDeleteBook(b.id)}>Delete</Button>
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
