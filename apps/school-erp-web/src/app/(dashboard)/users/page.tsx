'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { indianPhoneSchema } from '@shivvilon/validation';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  clearSchoolErpSession,
  getStoredAccessToken,
  getStoredUserEmail,
  schoolErpApi,
} from '@/lib/api';

const createUserFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  phone: indianPhoneSchema,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum([
    'TEACHER',
    'CLASS_TEACHER',
    'PARENT',
    'STUDENT',
    'PRINCIPAL',
    'ADMINISTRATOR',
    'ADMISSION_OFFICER',
    'ACCOUNTANT',
    'HR_MANAGER',
    'LIBRARIAN',
    'TRANSPORT_MANAGER',
    'SECURITY_STAFF',
  ]),
  schoolId: z.string().optional(),
});

type CreateUserForm = z.infer<typeof createUserFormSchema>;

interface SchoolItem {
  id: string;
  name: string;
  code: string;
}

interface TenantUserItem {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: string;
  schoolId?: string | null;
}

function getPortalHint(role: string): string {
  if (role === 'TEACHER' || role === 'CLASS_TEACHER') return 'Teacher Portal (:3002)';
  if (role === 'PARENT' || role === 'STUDENT') return 'Family Portal (:3003)';
  return 'School ERP (:3000)';
}

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<TenantUserItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { role: 'TEACHER' },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, schoolsRes] = await Promise.all([
        schoolErpApi.get<{ items: TenantUserItem[] }>('/users'),
        schoolErpApi.get<SchoolItem[]>('/schools'),
      ]);
      setUsers(usersRes.items ?? []);
      const schoolList = Array.isArray(schoolsRes) ? schoolsRes : [];
      setSchools(schoolList);
      if (schoolList[0]?.id) {
        setValue('schoolId', schoolList[0].id);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [router, setValue]);

  useEffect(() => {
    if (!getStoredAccessToken()) {
      router.push('/login');
      return;
    }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadData();
  }, [loadData, router]);

  const onCreateUser = async (values: CreateUserForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const payload = {
        ...values,
        schoolId: values.schoolId || undefined,
      };
      const created = await schoolErpApi.post<{ email: string }>('/users', payload);
      setSuccessMsg(
        `Credentials created for "${created.email}" (${values.role}). They can now sign in on ${getPortalHint(values.role)}.`,
      );
      reset({ role: values.role, schoolId: values.schoolId });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user credentials');
    }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="School Administration"
      userEmail={userEmail}
      onLogout={() => {
        clearSchoolErpSession();
        router.push('/login');
      }}
      navItems={[
        { label: 'Schools & Campuses', href: '/schools' },
        { label: 'Users & Credentials', href: '/users', active: true },
        { label: 'Academics', href: '/academics' },
        { label: 'Admissions', href: '/admissions' },
        { label: 'Students', href: '/students' },
        { label: 'Attendance & Leaves', href: '/attendance' },
        { label: 'Fees & Finance', href: '/finance' },
        { label: 'Examinations', href: '/examinations' },
        { label: 'HR & Operations', href: '/operations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users & Credentials</h1>
          <p className="text-sm text-slate-500">
            Dynamically create and manage login credentials for Teachers, Parents, Students, and School Staff.
          </p>
        </div>

        {successMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card
            title="Create User Credentials"
            description="Assign role & portal access"
            className="lg:col-span-1"
          >
            <form onSubmit={handleSubmit(onCreateUser)} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="role" className="block text-sm font-medium text-slate-700">
                  Role
                </label>
                <select
                  id="role"
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  {...register('role')}
                >
                  <option value="TEACHER">Teacher (Teacher Portal)</option>
                  <option value="CLASS_TEACHER">Class Teacher (Teacher Portal)</option>
                  <option value="PARENT">Parent (Family Portal)</option>
                  <option value="STUDENT">Student (Family Portal)</option>
                  <option value="PRINCIPAL">Principal (School ERP)</option>
                  <option value="ADMINISTRATOR">Administrator (School ERP)</option>
                  <option value="ADMISSION_OFFICER">Admission Officer (School ERP)</option>
                  <option value="ACCOUNTANT">Accountant (School ERP)</option>
                  <option value="HR_MANAGER">HR Manager (School ERP)</option>
                  <option value="LIBRARIAN">Librarian (School ERP)</option>
                  <option value="TRANSPORT_MANAGER">Transport Manager (School ERP)</option>
                  <option value="SECURITY_STAFF">Security Staff (School ERP)</option>
                </select>
              </div>

              {schools.length > 0 && (
                <div className="space-y-1.5">
                  <label htmlFor="schoolId" className="block text-sm font-medium text-slate-700">
                    School (Optional)
                  </label>
                  <select
                    id="schoolId"
                    className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    {...register('schoolId')}
                  >
                    <option value="">All Schools in Organization</option>
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <InputField label="Full Name" placeholder="Priya Sharma" error={errors.fullName?.message} {...register('fullName')} />
              <InputField label="Login Email" type="email" placeholder="priya.teacher@shivvilon.edu.in" error={errors.email?.message} {...register('email')} />
              <InputField label="Mobile Number" placeholder="9876543210" error={errors.phone?.message} {...register('phone')} />
              <InputField label="Initial Password" type="password" placeholder="Min 8 characters" error={errors.password?.message} {...register('password')} />

              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Create Credentials
              </Button>
            </form>
          </Card>

          <Card
            title="Active Users & Credentials"
            description="All accounts provisioned under this school organization"
            className="lg:col-span-2"
          >
            {loading ? (
              <div className="space-y-3">
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
              </div>
            ) : users.length === 0 ? (
              <EmptyState
                title="No users found"
                description="Create your first Teacher, Parent, Student, or Staff login on the left."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {u.email} {u.phone ? `• ${u.phone}` : ''} • {getPortalHint(u.role)}
                      </div>
                    </div>
                    <Badge tone="info">{u.role}</Badge>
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
