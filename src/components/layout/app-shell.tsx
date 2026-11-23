'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Breadcrumbs } from './breadcrumbs';
import { ToastContainer } from '@/components/ui/toast';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorPanel } from '@/components/feedback/error-panel';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { admin, error, isAuthenticated, isLoading, logout, refetchMe } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isLoginPage) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, isLoginPage, router]);

  if (isLoginPage) {
    return (
      <main className="min-h-screen w-full bg-background">
        {children}
        <ToastContainer />
      </main>
    );
  }

  if (isLoading || !isAuthenticated) {
    return (
      <main className="mx-auto max-w-5xl space-y-5 p-6" role="status">
        <span className="sr-only">Verifying platform access</span>
        <Skeleton className="h-12 w-56" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-28 rounded-xl" />)}
        </div>
      </main>
    );
  }

  if (error || !admin) {
    return <main className="mx-auto max-w-xl space-y-4 p-6">
      <ErrorPanel error={error ?? new Error('Administrator access is required.')} title="Unable to verify administrator access" onRetry={refetchMe} />
      <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={() => void logout()}>Sign in with another account</button>
    </main>;
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-surface focus:p-3">Skip to content</a>
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main id="admin-main" className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Breadcrumbs />
          {children}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

