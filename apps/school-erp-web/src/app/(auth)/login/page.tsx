'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiClientError } from '@shivvilon/api-client';
import { Button, Card, InputField } from '@shivvilon/ui';
import { loginSchema } from '@shivvilon/validation';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { schoolErpApi, setSchoolErpSession } from '@/lib/api';

type LoginForm = z.infer<typeof loginSchema>;

export default function SchoolErpLoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const res = await schoolErpApi.post<{
        accessToken: string;
        user: {
          email: string;
          memberships: Array<{ tenantId: string }>;
        };
      }>('/auth/login', values);

      const firstTenantId = res.user.memberships[0]?.tenantId;
      if (!firstTenantId) {
        setServerError('No school tenant membership found for this account.');
        return;
      }

      setSchoolErpSession({
        accessToken: res.accessToken,
        tenantId: firstTenantId,
        email: res.user.email,
      });
      router.push('/dashboard');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to reach API Gateway. Please check your connection.');
      }
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <Card
          title="Shivvilon School ERP"
          description="Sign in to your school administration workspace"
        >
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {serverError}
              </div>
            )}
            <InputField
              label="Email"
              type="email"
              placeholder="principal@school.edu.in"
              error={errors.email?.message}
              {...register('email')}
            />
            <InputField
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Sign in
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
