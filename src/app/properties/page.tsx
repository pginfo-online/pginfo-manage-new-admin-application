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
  Home,
  Eye,
  Settings2,
  RefreshCw,
  AlertTriangle,
  Building,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AdminPropertyItem, PropertyStatus } from '@/types/models';

export default function PropertiesPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all');

  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [editingProperty, setEditingProperty] = useState<AdminPropertyItem | null>(null);
  const [nextStatus, setNextStatus] = useState<PropertyStatus>('ACTIVE');
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.properties.list(queryParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminPropertyItem>>('admin/properties', {
        params: queryParams,
      }),
    enabled: hasPermission('properties.read'),
  });

  // Property detail query
  const { data: propDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: queryKeys.properties.detail(selectedPropertyId || ''),
    queryFn: () =>
      apiClient<{
        id: string;
        name: string;
        slug: string;
        status: PropertyStatus;
        type: string;
        addressLine1: string;
        city: string;
        state: string;
        pincode: string;
        organization: { id: string; name: string };
        rooms: Array<{
          id: string;
          roomNumber: string;
          floor: number;
          status: string;
          _count: { beds: number };
        }>;
      }>(`admin/properties/${selectedPropertyId}`),
    enabled: !!selectedPropertyId && hasPermission('properties.read'),
  });

  // Mutation: Property status update
  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: PropertyStatus;
      reason: string;
    }) => {
      return apiClient(`admin/properties/${id}/status`, {
        method: 'PATCH',
        body: { status, reason },
      });
    },
    onSuccess: () => {
      toast.success('Property Status Updated', 'New property status recorded in audit trail.');
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all() });
      setEditingProperty(null);
      setStatusReason('');
      setStatusError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update property status';
      setStatusError(msg);
      toast.error('Status Update Failed', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty) return;
    if (statusReason.trim().length < 5) {
      setStatusError('Audit reason must be at least 5 characters');
      return;
    }
    statusMutation.mutate({
      id: editingProperty.id,
      status: nextStatus,
      reason: statusReason.trim(),
    });
  };

  if (!hasPermission('properties.read')) {
    return <ForbiddenState requiredPermission="properties.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Platform Properties
          </h1>
          <p className="text-xs text-muted">
            Inspect accommodation buildings, inventory capacities, and property lifecycle statuses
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
                placeholder="Search property by name, city, or address..."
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
              aria-label="Property status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as PropertyStatus | 'all');
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="all">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="DRAFT">DRAFT</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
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
            title="No Properties Found"
            description="No properties match your current search and filter settings."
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
                  <TableHead>Property</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((prop) => (
                  <TableRow key={prop.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Home className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">
                            {prop.name}
                          </span>
                          <span className="text-[10px] text-muted font-mono">
                            /{prop.slug}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="text-foreground font-medium">
                        {prop.organization.name}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {prop.type.replace(/_/g, ' ')}
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="text-foreground font-medium">{prop.city}</span>,{' '}
                      <span className="text-muted">{prop.state}</span>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-semibold text-foreground">
                        {prop._count.rooms}
                      </span>{' '}
                      rooms ·{' '}
                      <span className="font-semibold text-foreground">
                        {prop._count.beds}
                      </span>{' '}
                      beds
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={prop.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(prop.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedPropertyId(prop.id)}
                          title="Inspect property layout"
                          className="h-8 w-8 text-muted hover:text-foreground"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {hasPermission('properties.write') && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingProperty(prop);
                              setNextStatus(prop.status);
                              setStatusReason('');
                              setStatusError(null);
                            }}
                            title="Update property operational status"
                            className="h-8 w-8 text-muted hover:text-foreground"
                          >
                            <Settings2 className="h-4 w-4" />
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

      {/* Property Details Modal */}
      <Dialog
        open={Boolean(selectedPropertyId)}
        onOpenChange={(open) => !open && setSelectedPropertyId(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Property Inspection</DialogTitle>
            <DialogDescription>
              Architectural layout, room configurations, and resident occupancy
            </DialogDescription>
          </DialogHeader>

          {isLoadingDetail || !propDetail ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-6 py-2 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-subtle p-3 rounded-lg">
                <div>
                  <span className="text-muted block">Property Name:</span>
                  <span className="font-semibold text-foreground text-sm">
                    {propDetail.name}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Organization:</span>
                  <span className="font-medium text-foreground">
                    {propDetail.organization.name}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Operational Status:</span>
                  <StatusBadge status={propDetail.status} />
                </div>
                <div>
                  <span className="text-muted block">Total Rooms:</span>
                  <span className="font-semibold text-foreground">
                    {propDetail.rooms.length}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-muted block mb-1">Full Address:</span>
                <p className="p-2.5 rounded border border-border bg-surface text-foreground font-medium">
                  {propDetail.addressLine1}, {propDetail.city}, {propDetail.state} -{' '}
                  {propDetail.pincode}
                </p>
              </div>

              {/* Rooms list */}
              <div>
                <h4 className="font-semibold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Building className="h-4 w-4 text-brand-gold" />
                  Rooms Registered ({propDetail.rooms.length})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {propDetail.rooms.map((room) => (
                    <div
                      key={room.id}
                      className="p-2.5 rounded border border-border bg-surface flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">
                          Room {room.roomNumber}
                        </span>
                        <StatusBadge status={room.status} />
                      </div>
                      <span className="text-[11px] text-muted mt-1">
                        Floor {room.floor} · {room._count.beds} beds
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Property Status Update Dialog */}
      {editingProperty && (
        <Dialog
          open={Boolean(editingProperty)}
          onOpenChange={(open) => !open && setEditingProperty(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Property Status: {editingProperty.name}</DialogTitle>
              <DialogDescription>
                Transition property operational lifecycle. Note: Properties with active
                residents cannot be archived.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleStatusSubmit} className="space-y-4 py-2">
              {statusError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{statusError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Target Status
                </label>
                <select
                  aria-label="Target property status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as PropertyStatus)}
                  className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="ARCHIVED">ARCHIVED (Requires zero active residents)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Operational Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Explain why this property's lifecycle status is being altered..."
                  value={statusReason}
                  onChange={(e) => {
                    setStatusReason(e.target.value);
                    if (statusError) setStatusError(null);
                  }}
                  rows={3}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingProperty(null)}
                  disabled={statusMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={nextStatus === 'ARCHIVED' ? 'destructive' : 'gold'}
                  isLoading={statusMutation.isPending}
                >
                  Update Property Status
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
