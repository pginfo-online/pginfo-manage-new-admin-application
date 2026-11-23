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
import type { AdminResidentItem, ResidentStatus } from '@/types/models';

export default function ResidentsPage() {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<ResidentStatus | 'all'>('all');

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.residents.list(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AdminResidentItem>>('admin/residents', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('residents.read'),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  if (!hasPermission('residents.read')) {
    return <ForbiddenState requiredPermission="residents.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Resident Tenancies
          </h1>
          <p className="text-xs text-muted">
            Cross-organization resident leases, deposit holdings, rent amounts, and tenancy lifecycles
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
                placeholder="Search resident by name, email, or mobile..."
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
            <span className="text-xs text-muted whitespace-nowrap">Lease Status:</span>
            <select
              aria-label="Resident lease status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ResidentStatus | 'all');
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="all">All Tenancies</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PENDING_MOVE_IN">PENDING MOVE IN</option>
              <option value="NOTICE_PERIOD">NOTICE PERIOD</option>
              <option value="MOVED_OUT">MOVED OUT</option>
              <option value="ARCHIVED">ARCHIVED</option>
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
            title="No Residents Found"
            description="No resident tenancy records match your current criteria."
            isFiltered={Boolean(search || statusFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setStatusFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Resident</TableHead>
                  <TableHead>Accommodation</TableHead>
                  <TableHead>Monthly Rent</TableHead>
                  <TableHead>Deposit Holding</TableHead>
                  <TableHead>Move-in Date</TableHead>
                  <TableHead>Move-out Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((res) => (
                  <TableRow key={res.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {res.firstName} {res.lastName || ''}
                        </span>
                        <span className="text-xs text-muted font-mono">
                          {res.mobile || res.email}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-medium text-foreground">
                        {res.property.name}
                      </span>
                      <span className="text-muted block">
                        {[res.room && `Room ${res.room.roomNumber}`, res.bed && `Bed ${res.bed.bedNumber}`].filter(Boolean).join(" · ") || "Unassigned"}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-foreground">
                      {formatPaise(res.monthlyRent)}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatPaise(res.securityDeposit)}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(res.moveInDate ?? res.joiningDate)}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(res.moveOutDate)}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={res.status} />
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
