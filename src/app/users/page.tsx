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
  UserCheck,
  UserX,
  Eye,
  Shield,
  Building,
  RefreshCw,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AdminUserListItem, AdminUserDetail } from '@/types/models';

export default function UsersPage() {
  const { hasPermission, admin } = useAuth();
  const queryClient = useQueryClient();

  // Table state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<'all' | 'true' | 'false'>('all');

  // Drawer / Modals
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [statusTargetUser, setStatusTargetUser] = useState<AdminUserListItem | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    isActive: isActiveFilter === 'all' ? undefined : isActiveFilter === 'true',
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.users.list(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AdminUserListItem>>('admin/users', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('users.read'),
  });

  // User details query
  const { data: userDetail, isLoading: isLoadingDetail, error: detailError, refetch: retryDetail } = useQuery({
    queryKey: queryKeys.users.detail(selectedUserId || ''),
    queryFn: () =>
      apiClient<AdminUserDetail>(`admin/users/${selectedUserId}`),
    enabled: !!selectedUserId && hasPermission('users.read'),
  });

  // Mutation: User status toggle
  const statusMutation = useMutation({
    mutationFn: async ({ id, isActive, reason }: { id: string; isActive: boolean; reason: string }) => {
      return apiClient(`admin/users/${id}/status`, {
        method: 'PATCH',
        body: { isActive, reason },
      });
    },
    onSuccess: (_, variables) => {
      toast.success(
        'User Status Updated',
        `User successfully ${variables.isActive ? 'activated' : 'deactivated'}. Active sessions updated.`,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
      setStatusTargetUser(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to update user status';
      toast.error('Status Update Failed', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setSearchInput('');
    setIsActiveFilter('all');
    setPage(1);
  };

  if (!hasPermission('users.read')) {
    return <ForbiddenState requiredPermission="users.read" />;
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Platform Users Management
          </h1>
          <p className="text-xs text-muted">
            Cross-organization tenant identity, role memberships, and account lifecycle controls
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

      {/* Filter and Search Bar */}
      <Card className="border-border p-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                placeholder="Search by name, email, or mobile..."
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
              aria-label="User status filter"
              value={isActiveFilter}
              onChange={(e) => {
                setIsActiveFilter(e.target.value as 'all' | 'true' | 'false');
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="all">All Accounts</option>
              <option value="true">Active Only</option>
              <option value="false">Deactivated Only</option>
            </select>
          </div>
        </div>
      </Card>

      {error && <ErrorPanel error={error} onRetry={() => refetch()} />}

      {/* Users Data Table */}
      <Card className="border-border">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            title="No Users Found"
            description="No users matched your current filter or query parameters."
            isFiltered={Boolean(search || isActiveFilter !== 'all')}
            onClearFilters={handleClearFilters}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User Identity</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Memberships</TableHead>
                  <TableHead>Platform Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">
                          {user.firstName} {user.lastName || ''}
                        </span>
                        <span className="text-xs text-muted font-mono">
                          {user.email}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col text-xs">
                        <span>{user.mobile || '—'}</span>
                        <div className="flex gap-1 mt-0.5">
                          {user.emailVerified && (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                              Email Verified
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.memberships.length === 0 ? (
                          <span className="text-xs text-muted">None</span>
                        ) : (
                          user.memberships.slice(0, 2).map((m) => (
                            <Badge key={m.id} variant="secondary" className="text-[10px]">
                              {m.organization.name} ({m.role})
                            </Badge>
                          ))
                        )}
                        {user.memberships.length > 2 && (
                          <Badge variant="outline" className="text-[10px]">
                            +{user.memberships.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      {user.platformAdmin ? (
                        <Badge variant="gold" className="text-[10px]">
                          <Shield className="h-3 w-3 mr-1" />
                          {user.platformAdmin.role}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={user.isActive} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(user.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedUserId(user.id)}
                          title="View user details and audit log"
                          className="h-8 w-8 text-muted hover:text-foreground"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {hasPermission('users.write') && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setStatusTargetUser(user)}
                            disabled={user.id === admin?.userId}
                            title={
                              user.id === admin?.userId
                                ? 'Cannot deactivate yourself'
                                : user.isActive
                                  ? 'Deactivate User Account'
                                  : 'Reactivate User Account'
                            }
                            className={`h-8 w-8 ${
                              user.isActive
                                ? 'text-error-text hover:bg-error-bg/30'
                                : 'text-success-text hover:bg-success-bg/30'
                            }`}
                          >
                            {user.isActive ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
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

      {/* User Details Modal */}
      <Dialog
        open={Boolean(selectedUserId)}
        onOpenChange={(open) => !open && setSelectedUserId(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>User Profile & Audit Record</DialogTitle>
            <DialogDescription>
              Detailed platform record and historical activity
            </DialogDescription>
          </DialogHeader>

          {detailError ? <ErrorPanel error={detailError} onRetry={() => void retryDetail()} /> : isLoadingDetail || !userDetail ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <div className="space-y-6 py-2">
              <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface-subtle p-4 text-xs">
                <div>
                  <span className="text-muted block">Full Name:</span>
                  <span className="font-semibold text-foreground text-sm">
                    {userDetail.firstName} {userDetail.lastName || ''}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Account Status:</span>
                  <StatusBadge status={userDetail.isActive} />
                </div>
                <div>
                  <span className="text-muted block">Email Address:</span>
                  <span className="font-mono text-foreground">{userDetail.email}</span>
                </div>
                <div>
                  <span className="text-muted block">Mobile Phone:</span>
                  <span className="text-foreground">{userDetail.mobile || '—'}</span>
                </div>
                <div>
                  <span className="text-muted block">Registered On:</span>
                  <span className="text-foreground">{formatDate(userDetail.createdAt)}</span>
                </div>
                <div>
                  <span className="text-muted block">Last Updated:</span>
                  <span className="text-foreground">{formatDate(userDetail.updatedAt)}</span>
                </div>
              </div>

              {/* Memberships */}
              <div>
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Building className="h-4 w-4 text-brand-gold" />
                  Organization Memberships ({userDetail.memberships.length})
                </h4>
                {userDetail.memberships.length === 0 ? (
                  <p className="text-xs text-muted italic">No organization memberships assigned.</p>
                ) : (
                  <div className="space-y-2">
                    {userDetail.memberships.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2.5 rounded border border-border bg-surface text-xs"
                      >
                        <div>
                          <span className="font-semibold text-foreground">
                            {m.organization.name}
                          </span>
                          <span className="text-[10px] text-muted ml-2 font-mono">
                            /{m.organization.slug}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{m.role}</Badge>
                          <StatusBadge status={m.isActive} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Audit Logs */}
              {userDetail.recentAuditLogs && userDetail.recentAuditLogs.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2">
                    Recent Administrative Trail
                  </h4>
                  <div className="rounded border border-border bg-surface p-2 text-xs space-y-1.5 max-h-40 overflow-y-auto">
                    {userDetail.recentAuditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between text-[11px] py-1 border-b border-border/50 last:border-0"
                      >
                        <span className="font-mono text-foreground font-medium">
                          {log.action}
                        </span>
                        <span className="text-muted">{formatDate(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* User Status Confirmation Dialog */}
      {statusTargetUser && (
        <ConfirmDialog
          open={Boolean(statusTargetUser)}
          onOpenChange={(open) => !open && setStatusTargetUser(null)}
          title={
            statusTargetUser.isActive
              ? `Deactivate User Account: ${statusTargetUser.firstName}`
              : `Reactivate User Account: ${statusTargetUser.firstName}`
          }
          description={
            statusTargetUser.isActive
              ? 'Deactivating this user will immediately revoke all active refresh tokens. Active platform-admin access (if any) must be revoked beforehand.'
              : 'Reactivating this user will restore their authorization to authenticate and operate within their tenant organizations.'
          }
          confirmLabel={statusTargetUser.isActive ? 'Deactivate Account' : 'Reactivate Account'}
          variant={statusTargetUser.isActive ? 'destructive' : 'default'}
          isLoading={statusMutation.isPending}
          requiresReason={true}
          onConfirm={async (reason) => {
            await statusMutation.mutateAsync({
              id: statusTargetUser.id,
              isActive: !statusTargetUser.isActive,
              reason,
            });
          }}
        />
      )}
    </div>
  );
}
