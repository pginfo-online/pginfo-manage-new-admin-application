'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDate, formatPaise } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge, Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Eye, RefreshCw, ShieldCheck } from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AdminPaymentItem, PaymentStatus, PaymentMode } from '@/types/models';

export default function PaymentsPage() {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [modeFilter, setModeFilter] = useState<PaymentMode | 'all'>('all');

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    mode: modeFilter === 'all' ? undefined : modeFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.finance.payments(queryParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminPaymentItem>>('admin/finance/payments', {
        params: queryParams,
      }),
    enabled: hasPermission('finance.read'),
  });

  const { data: paymentDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: queryKeys.finance.payment(selectedPaymentId || ''),
    queryFn: () =>
      apiClient<{
        id: string;
        amount: number;
        status: PaymentStatus;
        paymentMode: PaymentMode;
        collectionDate: string;
        referenceNumber: string | null;
        createdAt: string;
        organization: { id: string; name: string };
        property: { id: string; name: string };
        resident?: {
          id: string;
          user: { firstName: string; lastName: string | null; email: string; mobile: string | null };
        } | null;
        billingRecord?: {
          id: string;
          billingMonth: number;
          billingYear: number;
          amount: number;
        } | null;
      }>(`admin/finance/payments/${selectedPaymentId}`),
    enabled: !!selectedPaymentId && hasPermission('finance.read'),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  if (!hasPermission('finance.read')) {
    return <ForbiddenState requiredPermission="finance.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Payments Register
          </h1>
          <p className="text-xs text-muted">
            Platform transaction register with minor-unit paise precision and settlement immutability
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Financial Invariant Guardrail Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-xs text-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Settled Payment Invariant:</strong> In accordance with financial safety controls,
          confirmed and settled payments cannot be mutated directly by admin actions. Suspicious or
          disputed collections enter an investigation case queue.
        </p>
      </div>

      {/* Filter and Search */}
      <Card className="border-border p-4">
        <div className="flex flex-col lg:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                placeholder="Search by reference number, tenant, or property..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="h-9">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted whitespace-nowrap">Status:</span>
              <select
                aria-label="Payment status filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as PaymentStatus | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Statuses</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
                <option value="DISPUTED">DISPUTED</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted whitespace-nowrap">Mode:</span>
              <select
                aria-label="Payment method filter"
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value as PaymentMode | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Modes</option>
                <option value="UPI">UPI</option>
                <option value="RAZORPAY">RAZORPAY</option>
                <option value="BANK_TRANSFER">BANK TRANSFER</option>
                <option value="CASH">CASH</option>
                <option value="CHEQUE">CHEQUE</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {error && <ErrorPanel error={error} onRetry={() => refetch()} />}

      <Card className="border-border">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            title="No Payments Found"
            description="No transactions matched your current criteria."
            isFiltered={Boolean(search || statusFilter !== 'all' || modeFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setStatusFilter('all');
              setModeFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount (₹)</TableHead>
                  <TableHead>Tenant Resident</TableHead>
                  <TableHead>Organization & Property</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Reference / UTR</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Collection Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-bold text-foreground text-sm">
                      {formatPaise(p.amount)}
                    </TableCell>

                    <TableCell className="text-xs">
                      {p.resident ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">
                            {p.resident.user.firstName} {p.resident.user.lastName || ''}
                          </span>
                          <span className="text-[10px] text-muted font-mono">
                            {p.resident.user.email}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted italic">Unlinked tenant</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-medium text-foreground">{p.property.name}</span>
                      <span className="text-[10px] text-muted block">
                        {p.organization.name}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs font-mono">
                      <Badge variant="secondary" className="text-[10px]">
                        {p.paymentMode}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs font-mono text-muted">
                      {p.referenceNumber || '—'}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(p.collectionDate)}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedPaymentId(p.id)}
                        title="View transaction verification details"
                        className="h-8 w-8 text-muted hover:text-foreground"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="border-t border-border p-2">
              <PaginationControls
                meta={data.meta}
                onPageChange={(p) => setPage(p)}
                onLimitChange={(l) => {
                  setLimit(l);
                  setPage(1);
                }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Payment Details Modal */}
      <Dialog
        open={Boolean(selectedPaymentId)}
        onOpenChange={(open) => !open && setSelectedPaymentId(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Payment Verification</DialogTitle>
            <DialogDescription>
              Authoritative transaction audit and ledger allocation record
            </DialogDescription>
          </DialogHeader>

          {isLoadingDetail || !paymentDetail ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-4 py-2 text-xs">
              <div className="flex items-center justify-between p-4 rounded-lg bg-surface-subtle border border-border">
                <div>
                  <span className="text-muted block text-xs">Settled Amount:</span>
                  <span className="text-2xl font-bold text-foreground">
                    {formatPaise(paymentDetail.amount)}
                  </span>
                  <span className="text-[10px] text-muted block font-mono">
                    ({paymentDetail.amount} minor paise)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-muted block text-xs">Transaction Status:</span>
                  <StatusBadge status={paymentDetail.status} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded border border-border bg-surface">
                <div>
                  <span className="text-muted block">Payment Method:</span>
                  <span className="font-semibold text-foreground font-mono">
                    {paymentDetail.paymentMode}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Reference / UTR:</span>
                  <span className="font-mono text-foreground font-medium">
                    {paymentDetail.referenceNumber || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Collection Timestamp:</span>
                  <span className="text-foreground">
                    {formatDate(paymentDetail.collectionDate)}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Created At:</span>
                  <span className="text-foreground">
                    {formatDate(paymentDetail.createdAt)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded border border-border bg-surface">
                <span className="text-muted block mb-1">Payer Details:</span>
                <span className="font-semibold text-foreground">
                  {paymentDetail.resident
                    ? `${paymentDetail.resident.user.firstName} ${
                        paymentDetail.resident.user.lastName || ''
                      }`
                    : 'Unassigned payer'}
                </span>
                <span className="text-muted block text-[11px] font-mono">
                  {paymentDetail.resident?.user.email} ·{' '}
                  {paymentDetail.resident?.user.mobile}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
