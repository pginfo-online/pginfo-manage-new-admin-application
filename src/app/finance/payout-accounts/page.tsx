'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDate } from '@/lib/formatters';
import { toast } from '@/lib/toast';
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
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Landmark,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type {
  AdminPayoutAccountItem,
  KycStatus,
  PayoutAccountStatus,
} from '@/types/models';

export default function PayoutAccountsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [kycFilter, setKycFilter] = useState<KycStatus | 'all'>('all');

  const [reviewingAccount, setReviewingAccount] =
    useState<AdminPayoutAccountItem | null>(null);
  const [nextKycStatus, setNextKycStatus] = useState<KycStatus>('VERIFIED');
  const [nextAccountStatus, setNextAccountStatus] =
    useState<PayoutAccountStatus>('ACTIVE');
  const [revealedBank, setRevealedBank] = useState<{ id: string; accountNumber: string } | null>(null);
  const bankDetails = useMutation({
    mutationFn: (id: string) =>
      apiClient<{ accountNumber: string }>(`admin/finance/payout-accounts/${id}/bank-details`, { method: 'POST' }),
    onSuccess: (data, id) => {
      setRevealedBank({ id, accountNumber: data.accountNumber });
      bankDetails.reset();
    },
  });
  const [reviewReason, setReviewReason] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    kycStatus: kycFilter === 'all' ? undefined : kycFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.finance.payoutAccounts(queryParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminPayoutAccountItem>>(
        'admin/finance/payout-accounts',
        { params: queryParams },
      ),
    enabled: hasPermission('banks.read'),
  });

  const reviewMutation = useMutation({
    mutationFn: async ({
      id,
      kycStatus,
      status,
      reason,
    }: {
      id: string;
      kycStatus: KycStatus;
      status?: PayoutAccountStatus;
      reason: string;
    }) => {
      return apiClient(`admin/finance/payout-accounts/${id}/review`, {
        method: 'PATCH',
        body: { kycStatus, status, reason },
      });
    },
    onSuccess: () => {
      toast.success(
        'KYC Review Completed',
        'Landlord payout account transition saved with audit log.',
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.finance.payoutAccounts(),
      });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'finance', 'pending'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      setReviewingAccount(null);
      setRevealedBank(null);
      setReviewReason('');
      setReviewError(null);
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error ? err.message : 'KYC Review failed';
      setReviewError(msg);
      toast.error('Review Rejected', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingAccount) return;
    if (reviewReason.trim().length < 5) {
      setReviewError('Audit rationale must be at least 5 characters');
      return;
    }
    if (nextKycStatus === 'VERIFIED' && nextAccountStatus === 'REJECTED') {
      setReviewError('A verified payout account cannot be marked as rejected');
      return;
    }
    reviewMutation.mutate({
      id: reviewingAccount.id,
      kycStatus: nextKycStatus,
      status: nextAccountStatus,
      reason: reviewReason.trim(),
    });
  };

  if (!hasPermission('banks.read')) {
    return <ForbiddenState requiredPermission="banks.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Landlord Payout Accounts & KYC
          </h1>
          <p className="text-xs text-muted">
            Inspect bank beneficiary details, IFSC codes, and perform KYC status reviews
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

      {/* Filter and Search */}
      <Card className="border-border p-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                placeholder="Search by business name or masked account..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="h-9">
              Search
            </Button>
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-muted whitespace-nowrap">KYC Status:</span>
            <select
              aria-label="Landlord payout KYC status filter"
              value={kycFilter}
              onChange={(e) => {
                setKycFilter(e.target.value as KycStatus | 'all');
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="all">All KYC Statuses</option>
              <option value="SUBMITTED">SUBMITTED (Pending Review)</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="PENDING">PENDING</option>
              <option value="REJECTED">REJECTED</option>
            </select>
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
            title="No Payout Accounts Found"
            description="No landlord payout accounts match the current filter criteria."
            isFiltered={Boolean(search || kycFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setKycFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Beneficiary Business</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Masked Account</TableHead>
                  <TableHead>IFSC Code</TableHead>
                  <TableHead>KYC Status</TableHead>
                  <TableHead>Account Status</TableHead>
                  <TableHead>Updated At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((acc) => (
                  <TableRow key={acc.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Landmark className="h-4 w-4 text-brand-gold" />
                        <span className="font-semibold text-foreground">
                          {acc.businessName}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-medium text-foreground">
                        {acc.organization.name}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs font-mono">
                      {acc.accountNumberMasked}
                    </TableCell>

                    <TableCell className="text-xs font-mono font-medium">
                      {acc.ifscCode}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          acc.kycStatus === 'VERIFIED'
                            ? 'success'
                            : acc.kycStatus === 'SUBMITTED'
                              ? 'warning'
                              : acc.kycStatus === 'REJECTED'
                                ? 'error'
                                : 'secondary'
                        }
                      >
                        {acc.kycStatus}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={acc.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(acc.updatedAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      {hasPermission('banks.review') && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReviewingAccount(acc);
                            setNextKycStatus(
                              acc.kycStatus === 'SUBMITTED'
                                ? 'VERIFIED'
                                : acc.kycStatus,
                            );
                            setNextAccountStatus(acc.kycStatus === 'SUBMITTED' ? 'ACTIVE' : acc.status);
                            setRevealedBank(null);
                            bankDetails.reset();
                            setReviewReason('');
                            setReviewError(null);
                          }}
                          className="text-xs gap-1"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-brand-gold" />
                          Review KYC
                        </Button>
                      )}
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

      {/* KYC Review Modal */}
      {reviewingAccount && (
        <Dialog
          open={Boolean(reviewingAccount)}
          onOpenChange={(open) => {
            if (!open) {
              setReviewingAccount(null);
              setRevealedBank(null);
              bankDetails.reset();
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Payout Account KYC</DialogTitle>
              <DialogDescription>
                Validate bank details for {reviewingAccount.businessName}. An immutable audit log
                record will be generated.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleReviewSubmit} className="space-y-4 py-2">
              {reviewError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{reviewError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-surface-subtle text-xs">
                <div>
                  <span className="text-muted block">Masked Account:</span>
                  <span className="font-mono font-bold text-foreground">
                    {reviewingAccount.accountNumberMasked}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">IFSC Code:</span>
                  <span className="font-mono font-bold text-foreground">
                    {reviewingAccount.ifscCode}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm">Beneficiary {reviewingAccount.beneficiaryName}</p>
                <Button type="button" variant="outline" size="sm" disabled={bankDetails.isPending}
                  onClick={() => {
                    if (revealedBank?.id === reviewingAccount.id) setRevealedBank(null);
                    else bankDetails.mutate(reviewingAccount.id);
                  }}>
                  {revealedBank?.id === reviewingAccount.id ? 'Hide bank account number' : 'Reveal bank account number'}
                </Button>
                {revealedBank?.id === reviewingAccount.id && <p className="text-sm font-mono">{revealedBank.accountNumber}</p>}
                {bankDetails.error && <ErrorPanel error={bankDetails.error} />}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Target KYC Status
                  </label>
                  <select
                    aria-label="Target KYC verification status"
                    value={nextKycStatus}
                    onChange={(e) => setNextKycStatus(e.target.value as KycStatus)}
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                  >
                    <option value="VERIFIED">VERIFIED (Approved)</option>
                    <option value="SUBMITTED">SUBMITTED (In Review)</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Beneficiary Account Status
                  </label>
                  <select
                    aria-label="Target beneficiary operational status"
                    value={nextAccountStatus}
                    onChange={(e) =>
                      setNextAccountStatus(e.target.value as PayoutAccountStatus)
                    }
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Verification Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Record banking document verification outcome or rejection rationale..."
                  value={reviewReason}
                  onChange={(e) => {
                    setReviewReason(e.target.value);
                    if (reviewError) setReviewError(null);
                  }}
                  rows={3}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setReviewingAccount(null); setRevealedBank(null); bankDetails.reset(); }}
                  disabled={reviewMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={nextKycStatus === 'VERIFIED' ? 'gold' : 'destructive'}
                  isLoading={reviewMutation.isPending}
                >
                  Confirm KYC Transition
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
