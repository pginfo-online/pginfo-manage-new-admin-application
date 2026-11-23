'use client';

import React, { Suspense, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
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
  FolderPlus,
  Settings2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type {
  AdminCaseItem,
  AdminCasePriority,
  AdminCaseStatus,
  AdminCaseType,
} from '@/types/models';

export default function CasesPage() {
  return <Suspense fallback={<Skeleton className="h-48" />}><Cases /></Suspense>;
}

function Cases() {
  const params = useSearchParams();
  const targetId = params.get('targetId')?.slice(0, 100) ?? '';
  const targetType = params.get('targetType')?.slice(0, 100) ?? '';
  const requestKey = useRef<string | undefined>(undefined);
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState<AdminCaseType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AdminCaseStatus | 'all'>('all');

  // Modals
  const [isCreating, setIsCreating] = useState(() => !!targetId && hasPermission('support.write'));
  const [editingCase, setEditingCase] = useState<AdminCaseItem | null>(null);

  // Form states - Create Case
  const [newType, setNewType] = useState<AdminCaseType>('PAYMENT_DISPUTE');
  const [newPriority, setNewPriority] = useState<AdminCasePriority>('MEDIUM');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetType, setNewTargetType] = useState(targetType);
  const [newTargetId, setNewTargetId] = useState(targetId);
  const [createError, setCreateError] = useState<string | null>(null);

  // Form states - Update Case
  const [nextStatus, setNextStatus] = useState<AdminCaseStatus>('IN_REVIEW');
  const [nextPriority, setNextPriority] = useState<AdminCasePriority>('MEDIUM');
  const [resolution, setResolution] = useState('');
  const [updateReason, setUpdateReason] = useState('');
  const [updateError, setUpdateError] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    type: typeFilter === 'all' ? undefined : typeFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.governance.cases(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AdminCaseItem>>('admin/cases', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('support.read'),
  });

  // Mutation: Create Case
  const createMutation = useMutation({
    mutationFn: async (payload: {
      type: AdminCaseType;
      priority: AdminCasePriority;
      title: string;
      description?: string;
      targetType?: string;
      targetId?: string;
      idempotencyKey?: string;
    }) => {
      return apiClient('admin/cases', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success('Investigation Case Created', 'Case opened and queued for review.');
      queryClient.invalidateQueries({ queryKey: queryKeys.governance.cases() });
      requestKey.current = undefined;
      setIsCreating(false);
      setNewTitle('');
      setNewDescription('');
      setNewTargetType('');
      setNewTargetId('');
      setCreateError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to create case';
      setCreateError(msg);
      toast.error('Case Creation Failed', msg);
    },
  });

  // Mutation: Update Case
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      priority,
      resolution,
      reason,
    }: {
      id: string;
      status: AdminCaseStatus;
      priority: AdminCasePriority;
      resolution?: string;
      reason: string;
    }) => {
      return apiClient(`admin/cases/${id}`, {
        method: 'PATCH',
        body: { status, priority, resolution, reason },
      });
    },
    onSuccess: () => {
      toast.success('Case Updated', 'Administrative case transition recorded.');
      queryClient.invalidateQueries({ queryKey: queryKeys.governance.cases() });
      setEditingCase(null);
      setResolution('');
      setUpdateReason('');
      setUpdateError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update case';
      setUpdateError(msg);
      toast.error('Case Update Failed', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 3) {
      setCreateError('Title must be at least 3 characters');
      return;
    }
    if (createMutation.isPending) return;
    requestKey.current ??= crypto.randomUUID();
    createMutation.mutate({
      type: newType,
      priority: newPriority,
      title: newTitle.trim(),
      description: newDescription.trim() || undefined,
      targetType: newTargetType.trim() || undefined,
      targetId: newTargetId.trim() || undefined,
      idempotencyKey: requestKey.current,
    });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCase) return;
    if (updateReason.trim().length < 5) {
      setUpdateError('Audit reason must be at least 5 characters');
      return;
    }
    if (['RESOLVED', 'REJECTED'].includes(nextStatus) && !resolution.trim()) {
      setUpdateError('A resolution rationale is required when closing or rejecting a case');
      return;
    }
    updateMutation.mutate({
      id: editingCase.id,
      status: nextStatus,
      priority: nextPriority,
      resolution: resolution.trim() || undefined,
      reason: updateReason.trim(),
    });
  };

  if (!hasPermission('support.read')) {
    return <ForbiddenState requiredPermission="support.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Investigation & Governance Cases
          </h1>
          <p className="text-xs text-muted">
            Administrative queue for payment disputes, fraud alerts, KYC appeals, and compliance remediation
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasPermission('support.write') && (
            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                setIsCreating(true);
                setCreateError(null);
              }}
              className="gap-1.5"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              New Case
            </Button>
          )}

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

      {/* Filter and Search */}
      <Card className="border-border p-4">
        <div className="flex flex-col lg:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                placeholder="Search case title, description, or target ID..."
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
              <span className="text-xs text-muted whitespace-nowrap">Type:</span>
              <select
                aria-label="Case category filter"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as AdminCaseType | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Types</option>
                <option value="PAYMENT_DISPUTE">PAYMENT DISPUTE</option>
                <option value="KYC_REVIEW">KYC REVIEW</option>
                <option value="FRAUD_SUSPICION">FRAUD SUSPICION</option>
                <option value="COMPLIANCE">COMPLIANCE</option>
                <option value="TENANT_EVICTION">TENANT EVICTION</option>
                <option value="PROPERTY_TAKEDOWN">PROPERTY TAKEDOWN</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted whitespace-nowrap">Status:</span>
              <select
                aria-label="Case status filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as AdminCaseStatus | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Statuses</option>
                <option value="OPEN">OPEN</option>
                <option value="IN_REVIEW">IN REVIEW</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="REJECTED">REJECTED</option>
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
            title="No Investigation Cases"
            description="No active administrative cases matched the specified criteria."
            isFiltered={Boolean(search || typeFilter !== 'all' || statusFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setTypeFilter('all');
              setStatusFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Priority</TableHead>
                  <TableHead>Case Title & Type</TableHead>
                  <TableHead>Target Resource</TableHead>
                  <TableHead>Assigned Operator</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Opened At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Badge
                        variant={
                          c.priority === 'CRITICAL'
                            ? 'error'
                            : c.priority === 'HIGH'
                              ? 'warning'
                              : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {c.priority}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col max-w-sm">
                        <span className="font-semibold text-foreground truncate">
                          {c.title}
                        </span>
                        <span className="text-[10px] text-muted font-mono">
                          {c.type.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      {c.targetType ? (
                        <span className="font-mono text-[11px] text-foreground">
                          {c.targetType}: {c.targetId || '—'}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs">
                      {c.assignedTo ? (
                        <span className="font-medium text-foreground">
                          {c.assignedTo.firstName} {c.assignedTo.lastName || ''}
                        </span>
                      ) : (
                        <span className="text-muted italic">Unassigned</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(c.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      {hasPermission('support.write') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingCase(c);
                            setNextStatus(c.status);
                            setNextPriority(c.priority);
                            setResolution(c.resolution || '');
                            setUpdateReason('');
                            setUpdateError(null);
                          }}
                          title="Manage case transition and resolution"
                          className="h-8 w-8 text-muted hover:text-foreground"
                        >
                          <Settings2 className="h-4 w-4" />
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

      {/* Create Case Modal */}
      <Dialog open={isCreating} onOpenChange={(open) => { if (!createMutation.isPending) { if (!open) requestKey.current = undefined; setIsCreating(open); } }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Open Administrative Investigation Case</DialogTitle>
            <DialogDescription>
              Create an audited case for dispute mediation, suspicious financial activity, or policy violations.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 py-2">
            {createError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Case Category
                </label>
                <select
                  aria-label="New case type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as AdminCaseType)}
                  className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                >
                  <option value="PAYMENT_DISPUTE">PAYMENT DISPUTE</option>
                  <option value="KYC_REVIEW">KYC REVIEW</option>
                  <option value="FRAUD_SUSPICION">FRAUD SUSPICION</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                  <option value="TENANT_EVICTION">TENANT EVICTION</option>
                  <option value="PROPERTY_TAKEDOWN">PROPERTY TAKEDOWN</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Severity Priority
                </label>
                <select
                  aria-label="New case priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as AdminCasePriority)}
                  className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Case Title (Min 3 chars)
              </label>
              <Input
                placeholder="e.g. Unreconciled payment dispute on Property X"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Target Entity Type (Optional)
                </label>
                <Input
                  placeholder="e.g. Payment, User, Bed"
                  value={newTargetType}
                  onChange={(e) => setNewTargetType(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Target ID (Optional)
                </label>
                <Input
                  placeholder="e.g. UUID reference"
                  value={newTargetId}
                  onChange={(e) => setNewTargetId(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Detailed Investigation Summary
              </label>
              <Textarea
                placeholder="Describe the facts, evidence, and actions needed..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={3}
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreating(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold" isLoading={createMutation.isPending}>
                Create Investigation Case
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Update Case Modal */}
      {editingCase && (
        <Dialog
          open={Boolean(editingCase)}
          onOpenChange={(open) => !open && setEditingCase(null)}
        >
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Case Resolution: {editingCase.title}</DialogTitle>
              <DialogDescription>
                Transition case state machine. Note: Closing as RESOLVED or REJECTED requires a resolution summary.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleUpdateSubmit} className="space-y-4 py-2">
              {updateError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{updateError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Next Status
                  </label>
                  <select
                    aria-label="Target case status transition"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as AdminCaseStatus)}
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                  >
                    <option value="IN_REVIEW">IN REVIEW</option>
                    <option value="BLOCKED">BLOCKED</option>
                    <option value="RESOLVED">RESOLVED (Closes Case)</option>
                    <option value="REJECTED">REJECTED (Closes Case)</option>
                    <option value="OPEN">OPEN</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Priority
                  </label>
                  <select
                    aria-label="Updated case priority"
                    value={nextPriority}
                    onChange={(e) => setNextPriority(e.target.value as AdminCasePriority)}
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              {['RESOLVED', 'REJECTED'].includes(nextStatus) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Resolution Conclusion (Required to close)</span>
                    <span className="text-[10px] text-error-text font-normal">Mandatory</span>
                  </label>
                  <Textarea
                    placeholder="Document the resolution, findings, settlement outcome, or action taken..."
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    rows={3}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Audit Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Reason for modifying this investigation case..."
                  value={updateReason}
                  onChange={(e) => {
                    setUpdateReason(e.target.value);
                    if (updateError) setUpdateError(null);
                  }}
                  rows={2}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingCase(null)}
                  disabled={updateMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={nextStatus === 'RESOLVED' ? 'gold' : 'default'}
                  isLoading={updateMutation.isPending}
                >
                  Confirm Case Transition
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
