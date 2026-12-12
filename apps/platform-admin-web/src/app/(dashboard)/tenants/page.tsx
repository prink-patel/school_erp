'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Badge, Button, Card, DashboardShell, EmptyState, InputField } from '@shivvilon/ui';
import { createTenantSchema } from '@shivvilon/validation';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { clearPlatformSession, getStoredAccessToken, getStoredUserEmail, platformApi } from '@/lib/api';

type CreateTenantForm = z.infer<typeof createTenantSchema>;

interface TenantItem {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  planCode: string;
  status: string;
}

export default function TenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTenantForm>({
    resolver: zodResolver(createTenantSchema),
  });

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformApi.get<{ items: TenantItem[] }>('/tenants');
      setTenants(res.items ?? []);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load tenants');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const token = getStoredAccessToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setUserEmail(getStoredUserEmail() ?? undefined);
    void loadTenants();
  }, [loadTenants, router]);

  const onCreateTenant = async (values: CreateTenantForm) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await platformApi.post<TenantItem>('/tenants', values);
      setSuccessMsg(`Tenant "${created.name}" provisioned successfully.`);
      reset();
      await loadTenants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to provision tenant');
    }
  };

  return (
    <DashboardShell
      brandName="Shivvilon ERP"
      portalLabel="Platform Super Admin"
      userEmail={userEmail}
      onLogout={() => {
        clearPlatformSession();
        router.push('/login');
      }}
      navItems={[
        { label: 'Tenants', href: '/tenants', active: true },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">School Tenants</h1>
          <p className="text-sm text-slate-500">Provision and manage multi-campus school organizations.</p>
        </div>

        {successMsg && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => void loadTenants()} className="px-3 py-1 text-xs">
              Retry
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Provision New Tenant" description="Creates tenant DB record & owner event" className="lg:col-span-1">
            <form onSubmit={handleSubmit(onCreateTenant)} className="space-y-3.5">
              <InputField label="Organization Name" placeholder="Shivvilon Public School" error={errors.name?.message} {...register('name')} />
              <InputField label="Tenant Slug" placeholder="shivvilon-public" error={errors.slug?.message} {...register('slug')} />
              <InputField label="Owner Name" placeholder="Rajesh Patel" error={errors.ownerName?.message} {...register('ownerName')} />
              <InputField label="Owner Email" type="email" placeholder="owner@school.edu.in" error={errors.ownerEmail?.message} {...register('ownerEmail')} />
              <InputField label="Owner Mobile" placeholder="9876543210" error={errors.ownerPhone?.message} {...register('ownerPhone')} />
              <Button type="submit" isLoading={isSubmitting} className="w-full">
                Provision Tenant
              </Button>
            </form>
          </Card>

          <Card title="Active Tenants" description="All onboarded school organizations" className="lg:col-span-2">
            {loading ? (
              <div className="space-y-3">
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
              </div>
            ) : tenants.length === 0 ? (
              <EmptyState
                title="No tenants provisioned yet"
                description="Use the form on the left to onboard your first school organization."
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {tenants.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{t.name}</div>
                      <div className="text-xs text-slate-500">
                        {t.slug} • {t.ownerEmail}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="info">{t.planCode}</Badge>
                      <Badge tone="success">{t.status}</Badge>
                    </div>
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
