'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatPaiseCompact, formatPaise, formatNumber } from '@/lib/formatters';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { ForbiddenState } from '@/components/feedback/empty-state';
import Link from 'next/link';
import {
  Building2,
  Bed,
  IndianRupee,
  AlertTriangle,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';
import type { AdminDashboardData } from '@/types/models';

export default function DashboardPage() {
  const { hasPermission } = useAuth();
  const [dateRange, setDateRange] = useState<'month' | 'quarter' | 'all'>('month');

  const {
    data,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: queryKeys.dashboard({ dateRange }),
    queryFn: () => {
      const now = new Date();
      let params = { from: new Date(0).toISOString(), to: now.toISOString() };
      if (dateRange === 'month') {
        const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        params = { from: from.toISOString(), to: now.toISOString() };
      } else if (dateRange === 'quarter') {
        const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1));
        params = { from: from.toISOString(), to: now.toISOString() };
      }
      return apiClient<AdminDashboardData>('admin/dashboard', { params });
    },
    enabled: hasPermission('dashboard.read'),
    refetchInterval: 30000,
  });

  if (!hasPermission('dashboard.read')) {
    return <ForbiddenState requiredPermission="dashboard.read" />;
  }

  return (
    <div className="space-y-6">
      {/* Top Banner and Quick Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Platform Portfolio Dashboard
          </h1>
          <p className="text-xs text-muted">
            Live cross-tenant operational performance, financial snapshots, and risk monitoring
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex rounded-md border border-border bg-surface p-0.5 text-xs">
            <button
              onClick={() => setDateRange('month')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'month'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setDateRange('quarter')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'quarter'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              Quarter
            </button>
            <button
              onClick={() => setDateRange('all')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              All Time
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
            aria-label="Refresh dashboard metrics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {error && <ErrorPanel error={error} onRetry={() => refetch()} />}

      {/* Critical Operational Signals */}
      {data && (data.support.criticalOpenComplaints > 0 || data.support.overdueCases > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.support.criticalOpenComplaints > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-error-border bg-error-bg/60 p-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-error-text" />
                <div>
                  <h4 className="text-xs font-semibold text-error-text uppercase tracking-wide">
                    Critical Tenant Complaints
                  </h4>
                  <p className="text-sm font-bold text-foreground">
                    {data.support.criticalOpenComplaints} urgent SLA complaints requiring intervention
                  </p>
                </div>
              </div>
              <Link href="/complaints">
                <Button variant="outline" size="sm" className="text-xs gap-1">
                  View Queue <ArrowUpRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          )}

          {data.support.overdueCases > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-warning-border bg-warning-bg/60 p-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-warning-text" />
                <div>
                  <h4 className="text-xs font-semibold text-warning-text uppercase tracking-wide">
                    Overdue Investigation Cases
                  </h4>
                  <p className="text-sm font-bold text-foreground">
                    {data.support.overdueCases} administrative cases past SLA due date
                  </p>
                </div>
              </div>
              <Link href="/governance/cases">
                <Button variant="outline" size="sm" className="text-xs gap-1">
                  Resolve Cases <ArrowUpRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

      {/* High-Level KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Collections */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted uppercase tracking-wider">
              Collected Revenue
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <IndianRupee className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-3/4" />
            ) : (
              <div>
                <div className="text-2xl font-bold text-foreground">
                  {formatPaiseCompact(data?.finance.collectedPaise)}
                </div>
                <p className="text-xs text-muted mt-1 flex items-center gap-1">
                  <span className="font-semibold text-foreground">
                    {formatNumber(data?.finance.collections)}
                  </span>{' '}
                  confirmed collections
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Platform Fees */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted uppercase tracking-wider">
              Platform Take Rate
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-brand-gold/15 text-brand-gold flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-3/4" />
            ) : (
              <div>
                <div className="text-2xl font-bold text-brand-gold-text dark:text-brand-gold">
                  {formatPaiseCompact(data?.finance.platformFeesPaise)}
                </div>
                <p className="text-xs text-muted mt-1">
                  from {formatPaiseCompact(data?.finance.grossRentPaise)} gross rent invoices
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Occupancy */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted uppercase tracking-wider">
              Total Bed Capacity
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Bed className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-3/4" />
            ) : (
              <div>
                <div className="text-2xl font-bold text-foreground">
                  {formatNumber(
                    data?.inventory.bedsByStatus.reduce((acc, curr) => acc + curr._count, 0),
                  )}
                </div>
                <p className="text-xs text-muted mt-1">
                  across {formatNumber(data?.inventory.rooms)} rooms in{' '}
                  {formatNumber(data?.properties.total)} properties
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Organizations & Users */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted uppercase tracking-wider">
              Tenant Organizations
            </CardTitle>
            <div className="h-8 w-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Building2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-3/4" />
            ) : (
              <div>
                <div className="text-2xl font-bold text-foreground">
                  {formatNumber(data?.organizations.total)}
                </div>
                <p className="text-xs text-muted mt-1">
                  <span className="text-success-text font-medium">
                    {data?.organizations.active} active
                  </span>{' '}
                  · {formatNumber(data?.users.total)} registered users
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Status Breakdown Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Inventory Breakdown */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span>Bed Inventory Status</span>
              <Link href="/inventory" className="text-xs text-brand-gold hover:underline font-normal">
                Inspect Beds →
              </Link>
            </CardTitle>
            <CardDescription className="text-xs">
              Live capacity and operational availability
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
            ) : (
              <div className="space-y-3">
                {data?.inventory.bedsByStatus.map((item) => (
                  <div key={item.status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-border-strong" />
                      <span className="font-medium text-foreground">
                        {item.status.replace(/_/g, ' ')}
                      </span>
                    </span>
                    <Badge variant="secondary" className="font-mono">
                      {formatNumber(item._count)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Financial Queue & Action items */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span>Financial Work Queue</span>
              <Link href="/finance/pending" className="text-xs text-brand-gold hover:underline font-normal">
                Review Queue →
              </Link>
            </CardTitle>
            <CardDescription className="text-xs">
              Pending collections and disputed payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-subtle">
                  <span className="text-muted">Pending Collections</span>
                  <div className="text-right">
                    <span className="font-semibold text-foreground">
                      {formatPaise(data?.finance.pendingPaise)}
                    </span>
                    <p className="text-[10px] text-muted">
                      {data?.finance.pendingPayments} payments
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-subtle">
                  <span className="text-muted">Disputed Payments</span>
                  <Badge variant={data?.finance.disputedPayments ? 'error' : 'secondary'}>
                    {data?.finance.disputedPayments} disputes
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-subtle">
                  <span className="text-muted">Owner Transfers Due</span>
                  <span className="font-semibold text-foreground">
                    {formatPaise(data?.finance.ownerTransfersPaise)}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Banking KYC Health */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span>Landlord Payout KYC</span>
              <Link href="/finance/payout-accounts" className="text-xs text-brand-gold hover:underline font-normal">
                Review KYC →
              </Link>
            </CardTitle>
            <CardDescription className="text-xs">
              Bank account verification state machine
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
            ) : (
              <div className="space-y-3">
                {data?.banks.kycByStatus.map((item) => (
                  <div key={item.status} className="flex items-center justify-between text-xs">
                    <span className="text-muted font-medium">
                      {item.status.replace(/_/g, ' ')}
                    </span>
                    <Badge
                      variant={
                        item.status === 'VERIFIED'
                          ? 'success'
                          : item.status === 'SUBMITTED'
                            ? 'warning'
                            : item.status === 'REJECTED'
                              ? 'error'
                              : 'secondary'
                      }
                    >
                      {item._count} accounts
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
