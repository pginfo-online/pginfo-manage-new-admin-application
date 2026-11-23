'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDate, formatPaise } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import {
  AlertCircle,
  RefreshCw,
  FolderPlus,
  Clock,
  AlertTriangle,
  Receipt,
} from 'lucide-react';
import type { AdminPendingWorkQueue } from '@/types/models';

export default function PendingFinancePage() {
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState<'disputed' | 'pending' | 'invoices' | 'payouts'>('disputed');

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.finance.pending(),
    queryFn: ({ signal }) => apiClient<AdminPendingWorkQueue>('admin/finance/pending', { signal }),
    enabled: hasPermission('finance.read'),
    refetchInterval: 30000,
  });

  if (!hasPermission('finance.read')) {
    return <ForbiddenState requiredPermission="finance.read" />;
  }

  const disputedPayments = data?.payments.filter((payment) => payment.status === 'DISPUTED') ?? [];
  const pendingPayments = data?.payments.filter((payment) => payment.status === 'PENDING') ?? [];
  const invoices = data?.invoices ?? [];
  const disputedCount = disputedPayments.length;
  const pendingCount = pendingPayments.length;
  const unpaidCount = invoices.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Financial Exception & Pending Queue
          </h1>
          <p className="text-xs text-muted">
            Prioritized work queue for disputed payments, uncleared collections, and overdue tenant invoices
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/governance/cases">
            <Button variant="gold" size="sm" className="gap-1.5">
              <FolderPlus className="h-3.5 w-3.5" />
              Open Investigation Case
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {data?.summary.truncated && <p role="status" className="text-sm text-muted">Showing the oldest items in each queue. Use the finance register to browse additional records.</p>}
      {error && <ErrorPanel error={error} onRetry={() => refetch()} />}

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'disputed' | 'pending' | 'invoices' | 'payouts')}
      >
        <TabsList className="h-auto max-w-full flex-wrap border border-border bg-surface">
          <TabsTrigger value="disputed" className="gap-2 text-xs">
            <AlertTriangle className="h-3.5 w-3.5 text-error-text" />
            Disputed Payments ({disputedCount})
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2 text-xs">
            <Clock className="h-3.5 w-3.5 text-warning-text" />
            Uncleared Collections ({pendingCount})
          </TabsTrigger>
          <TabsTrigger value="invoices" className="gap-2 text-xs">
            <Receipt className="h-3.5 w-3.5 text-blue-500" />
            Unpaid Invoices ({unpaidCount})
          </TabsTrigger>
          <TabsTrigger value="payouts">Payout accounts ({data?.payoutAccounts.length ?? 0})</TabsTrigger>
        </TabsList>

        {/* DISPUTED PAYMENTS */}
        <TabsContent value="disputed">
          <Card className="border-border">
            {isLoading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : disputedCount === 0 ? (
              <EmptyState
                icon={<AlertCircle className="h-10 w-10 text-emerald-500" />}
                title="Zero Payment Disputes"
                description="There are currently no active payment disputes requiring platform mediation."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableRow>
                      <TableHead>Amount</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Organization</TableHead>
                      <TableHead>Mode</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Logged Date</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {disputedPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-bold text-error-text text-sm">
                        {formatPaise(p.amount)}
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="font-medium text-foreground">
                          {p.resident
                            ? `${p.resident.firstName} ${p.resident.lastName || ''}`
                            : 'Unknown'}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.organizationId}
                      </TableCell>
                      <TableCell className="text-xs font-mono">{p.mode}</TableCell>
                      <TableCell className="text-xs font-mono">{p.reference || '—'}</TableCell>
                      <TableCell className="text-xs text-muted">
                        {formatDate(p.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/governance/cases?targetType=Payment&targetId=${p.id}`}>
                          <Button variant="outline" size="sm" className="text-xs gap-1">
                            Launch Case
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* PENDING COLLECTIONS */}
        <TabsContent value="pending">
          <Card className="border-border">
            {isLoading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : pendingCount === 0 ? (
              <EmptyState
                title="No Pending Collections"
                description="All initiated collections have been confirmed or settled."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Mode</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Collection Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-semibold text-foreground">
                        {formatPaise(p.amount)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.resident
                          ? `${p.resident.firstName} ${p.resident.lastName || ''}`
                          : 'Unknown'}
                      </TableCell>
                      <TableCell className="text-xs">{p.organizationId}</TableCell>
                      <TableCell className="text-xs font-mono">{p.mode}</TableCell>
                      <TableCell className="text-xs font-mono">{p.reference || '—'}</TableCell>
                      <TableCell className="text-xs text-muted">
                        {formatDate(p.createdAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* UNPAID INVOICES */}
        <TabsContent value="invoices">
          <Card className="border-border">
            {isLoading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : unpaidCount === 0 ? (
              <EmptyState
                title="No Outstanding Invoices"
                description="There are no uncleared or unpaid rent invoices on the platform."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice Number</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Gross Amount</TableHead>
                    <TableHead>Platform Fee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs font-bold text-foreground">
                        {inv.invoiceNumber}
                      </TableCell>
                      <TableCell className="text-xs">{inv.organizationId}</TableCell>
                      <TableCell className="text-xs font-semibold text-foreground">
                        {formatPaise(inv.amount)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-brand-gold-text dark:text-brand-gold">
                        {formatPaise(inv.platformFee)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={inv.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted">
                        {formatDate(inv.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>
        <TabsContent value="payouts">
          <Card className="space-y-3 p-4">
            {isLoading ? <Skeleton className="h-20" /> : data?.payoutAccounts.length ?
              data.payoutAccounts.map((account) => <div className="flex flex-wrap items-center gap-3 border-b border-border py-3 last:border-0" key={account.id}>
                <div className="flex-1"><strong>{account.businessName}</strong><p className="text-xs text-muted">{account.accountNumberMasked}</p></div>
                <StatusBadge status={account.status} /><StatusBadge status={account.kycStatus} />
              </div>) : <p className="text-sm text-muted">No payout accounts awaiting review.</p>}
            {hasPermission('banks.read') && <Link className="text-sm underline" href="/finance/payout-accounts">Open payout accounts</Link>}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
