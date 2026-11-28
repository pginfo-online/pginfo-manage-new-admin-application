'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDate, formatPaise } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, RefreshCw } from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AdminLedgerItem } from '@/types/models';

export default function PlatformLedgerPage() {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const queryParams = {
    page,
    limit,
    search: search || undefined,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.finance.ledger(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AdminLedgerItem>>('admin/finance/ledger', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('finance.read'),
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
            Rent Invoice Ledger
          </h1>
          <p className="text-xs text-muted">
            Rent invoice amounts, collection status, and historical Razorpay Route transfers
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
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              placeholder="Search by invoice number or provider reference..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-9">
            Search
          </Button>
        </form>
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
            title="No Ledger Records Found"
            description="No ledger reconciliation entries match your current search."
            isFiltered={Boolean(search)}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Gross Rent</TableHead>
                  <TableHead>Platform Fee</TableHead>
                  <TableHead>Historical Route Transfer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-foreground">
                        {item.invoiceNumber}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-medium text-foreground">
                        {item.property?.name ?? item.organizationId}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-foreground">
                      {formatPaise(item.amount)}
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-brand-gold-text dark:text-brand-gold">
                      {item.status === 'PAID' && item.collectionType === 'AUTOPAY' ? formatPaise(item.platformFee) : '—'}
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.razorpayTransferId ? formatPaise(item.transferAmount) : '—'}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(item.createdAt)}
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
    </div>
  );
}
