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
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Building2,
  Eye,
  CheckCircle,
  Ban,
  RefreshCw,
  Home,
  Users,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AdminOrganizationItem } from '@/types/models';

export default function OrganizationsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<'all' | 'true' | 'false'>('all');

  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [statusTargetOrg, setStatusTargetOrg] = useState<AdminOrganizationItem | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    isActive: isActiveFilter === 'all' ? undefined : isActiveFilter === 'true',
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.organizations.list(queryParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminOrganizationItem>>('admin/organizations', {
        params: queryParams,
      }),
    enabled: hasPermission('organizations.read'),
  });

  // Detailed organization query
  const { data: orgDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: queryKeys.organizations.detail(selectedOrgId || ''),
    queryFn: () =>
      apiClient<{
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: string;
        members: Array<{
          id: string;
          role: string;
          isActive: boolean;
          user: { id: string; email: string; firstName: string; lastName: string | null };
        }>;
        properties: Array<{
          id: string;
          name: string;
          status: string;
          city: string;
          _count: { rooms: number; beds: number };
        }>;
        payoutAccounts?: Array<{
          id: string;
          businessName: string;
          accountNumberMasked: string;
          kycStatus: string;
          status: string;
        }>;
      }>(`admin/organizations/${selectedOrgId}`),
    enabled: !!selectedOrgId && hasPermission('organizations.read'),
  });

  // Mutation: Organization status update
  const statusMutation = useMutation({
    mutationFn: async ({ id, isActive, reason }: { id: string; isActive: boolean; reason: string }) => {
      return apiClient(`admin/organizations/${id}/status`, {
        method: 'PATCH',
        body: { isActive, reason },
      });
    },
    onSuccess: (_, variables) => {
      toast.success(
        'Organization Status Updated',
        `Tenant organization ${variables.isActive ? 'activated' : 'suspended'}.`,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.organizations.all() });
      setStatusTargetOrg(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update organization status';
      toast.error('Status Update Failed', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  if (!hasPermission('organizations.read')) {
    return <ForbiddenState requiredPermission="organizations.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Tenant Organizations
          </h1>
          <p className="text-xs text-muted">
            Inspect tenant accounts, portfolio size, property distribution, and operational standing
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
                placeholder="Search organization by name or slug..."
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
            <span className="text-xs text-muted whitespace-nowrap">Status:</span>
            <select
              aria-label="Organization status filter"
              value={isActiveFilter}
              onChange={(e) => {
                setIsActiveFilter(e.target.value as 'all' | 'true' | 'false');
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="all">All Organizations</option>
              <option value="true">Active Only</option>
              <option value="false">Suspended Only</option>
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
            title="No Organizations Found"
            description="No tenant organizations match the current filter criteria."
            isFiltered={Boolean(search || isActiveFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setIsActiveFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Slug Identifier</TableHead>
                  <TableHead>Properties</TableHead>
                  <TableHead>Team Members</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <span className="font-semibold text-foreground">
                          {org.name}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-mono text-muted bg-surface-subtle px-2 py-0.5 rounded border border-border">
                        {org.slug}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-semibold text-foreground">
                        {org._count.properties}
                      </span>{' '}
                      properties
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-semibold text-foreground">
                        {org._count.members}
                      </span>{' '}
                      members
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={org.isActive} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(org.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedOrgId(org.id)}
                          title="Inspect organization details"
                          className="h-8 w-8 text-muted hover:text-foreground"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {hasPermission('organizations.write') && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setStatusTargetOrg(org)}
                            title={
                              org.isActive
                                ? 'Suspend Organization'
                                : 'Reactivate Organization'
                            }
                            className={`h-8 w-8 ${
                              org.isActive
                                ? 'text-error-text hover:bg-error-bg/30'
                                : 'text-success-text hover:bg-success-bg/30'
                            }`}
                          >
                            {org.isActive ? (
                              <Ban className="h-4 w-4" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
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

      {/* Organization Details Modal */}
      <Dialog
        open={Boolean(selectedOrgId)}
        onOpenChange={(open) => !open && setSelectedOrgId(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Organization Profile & Portfolio</DialogTitle>
            <DialogDescription>
              Properties, team members, and payout banking status
            </DialogDescription>
          </DialogHeader>

          {isLoadingDetail || !orgDetail ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <div className="space-y-6 py-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-subtle p-3 rounded-lg">
                <div>
                  <span className="text-muted block">Organization:</span>
                  <span className="font-semibold text-foreground text-sm">
                    {orgDetail.name}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Status:</span>
                  <StatusBadge status={orgDetail.isActive} />
                </div>
                <div>
                  <span className="text-muted block">Properties:</span>
                  <span className="font-semibold text-foreground">
                    {orgDetail.properties.length}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Members:</span>
                  <span className="font-semibold text-foreground">
                    {orgDetail.members.length}
                  </span>
                </div>
              </div>

              {/* Properties list */}
              <div>
                <h4 className="font-semibold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Home className="h-4 w-4 text-brand-gold" />
                  Managed Properties ({orgDetail.properties.length})
                </h4>
                {orgDetail.properties.length === 0 ? (
                  <p className="text-muted italic">No properties registered.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {orgDetail.properties.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded border border-border bg-surface flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-foreground">{p.name}</span>
                          <StatusBadge status={p.status} />
                        </div>
                        <span className="text-muted text-[11px]">{p.city}</span>
                        <div className="text-[11px] text-muted mt-2">
                          {p._count.rooms} rooms · {p._count.beds} beds
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Members list */}
              <div>
                <h4 className="font-semibold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-gold" />
                  Team Members ({orgDetail.members.length})
                </h4>
                <div className="space-y-1.5">
                  {orgDetail.members.map((m) => (
                    <div
                      key={m.id}
                      className="p-2 rounded border border-border bg-surface flex items-center justify-between"
                    >
                      <div>
                        <span className="font-medium text-foreground">
                          {m.user.firstName} {m.user.lastName || ''}
                        </span>
                        <span className="text-muted ml-2 font-mono text-[11px]">
                          {m.user.email}
                        </span>
                      </div>
                      <Badge variant="secondary">{m.role}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Organization Status Confirm Dialog */}
      {statusTargetOrg && (
        <ConfirmDialog
          open={Boolean(statusTargetOrg)}
          onOpenChange={(open) => !open && setStatusTargetOrg(null)}
          title={
            statusTargetOrg.isActive
              ? `Suspend Organization: ${statusTargetOrg.name}`
              : `Reactivate Organization: ${statusTargetOrg.name}`
          }
          description={
            statusTargetOrg.isActive
              ? 'Suspending this tenant organization prevents all organization members from operating property portals until reactivated.'
              : 'Reactivating this tenant organization restores operational access across all linked properties.'
          }
          confirmLabel={statusTargetOrg.isActive ? 'Suspend Organization' : 'Reactivate Organization'}
          variant={statusTargetOrg.isActive ? 'destructive' : 'default'}
          isLoading={statusMutation.isPending}
          requiresReason={true}
          onConfirm={async (reason) => {
            await statusMutation.mutateAsync({
              id: statusTargetOrg.id,
              isActive: !statusTargetOrg.isActive,
              reason,
            });
          }}
        />
      )}
    </div>
  );
}
