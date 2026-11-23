'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/lib/auth-context';
import { apiClient } from '@/lib/api-client';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck, Lock, Mail, AlertCircle } from 'lucide-react';
import type { AuthResult } from '@/types/auth';

const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid administrative email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginFormSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    try {
      const result = await apiClient<AuthResult>('auth/login', {
        method: 'POST',
        body: data,
        skipAuth: true,
      });

      await login(result);
      toast.success(
        'Authentication Successful',
        `Welcome back, ${result.user.firstName || 'Administrator'}`,
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please verify credentials.';
      setServerError(msg);
      toast.error('Authentication Failed', msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md border-border shadow-xl">
        <CardHeader className="space-y-2 text-center pb-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-slate-900 border border-brand-gold/40 text-brand-gold shadow-md">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight text-foreground pt-2">
            PgInfo Control Plane
          </CardTitle>
          <CardDescription className="text-xs text-muted">
            Authorized Platform Administrator Access Only
          </CardDescription>
        </CardHeader>

        <CardContent>
          {serverError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-muted" />
                <span>Admin Email</span>
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@pginfo.com"
                disabled={isSubmitting}
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-xs font-semibold text-foreground flex items-center gap-1.5"
              >
                <Lock className="h-3.5 w-3.5 text-muted" />
                <span>Password</span>
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                disabled={isSubmitting}
                error={errors.password?.message}
                {...register('password')}
              />
            </div>

            <Button
              type="submit"
              variant="gold"
              className="w-full mt-2"
              size="lg"
              isLoading={isSubmitting}
            >
              Sign In to Platform Admin
            </Button>

            <div className="pt-4 text-center">
              <p className="text-[11px] text-muted leading-relaxed">
                Platform RBAC permissions are verified on every live request.
                Unauthorized access attempts are audited and logged.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

