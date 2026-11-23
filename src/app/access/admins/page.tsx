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
  UserPlus,
  Shield,
  Settings2,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type {
  AdminPlatformAdminItem,
} from '@/types/models';
import {
  PLATFORM_PERMISSIONS,
  PLATFORM_ROLES,
  type PlatformAdminStatus,
  type PlatformPermission,
  type PlatformRole,
} from '@/types/auth';

export default function AdminsPage() {
  const { hasPermission, admin } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Modals
  const [isCreating, setIsCreating] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminPlatformAdminItem | null>(null);

  // Form states - Create Admin
  const [createEmail, setCreateEmail] = useState('');
  const [createRole, setCreateRole] = useState<PlatformRole>('OPERATIONS_ADMIN');
  const [createOverrides, setCreateOverrides] = useState<PlatformPermission[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);

  // Form states - Update Admin
  const [updateRole, setUpdateRole] = useState<PlatformRole>('OPERATIONS_ADMIN');
  const [updateStatus, setUpdateStatus] = useState<PlatformAdminStatus>('ACTIVE');
  const [updateOverrides, setUpdateOverrides] = useState<PlatformPermission[]>([]);
  const [updateReason, setUpdateReason] = useState('');
  const [updateError, setUpdateError] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.admins.list(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AdminPlatformAdminItem>>('admin/admins', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('admins.manage'),
  });

  // Mutation: Create Admin
  const createMutation = useMutation({
    mutationFn: async (payload: {
      email: string;
      role: PlatformRole;
      permissionOverrides: PlatformPermission[];
    }) => {
      return apiClient('admin/admins', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success(
        'Platform Admin Created',
        'New platform administrator role assigned with immediate database verification.',
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.admins.all() });
      setIsCreating(false);
      setCreateEmail('');
      setCreateOverrides([]);
      setCreateError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to grant admin access';
      setCreateError(msg);
      toast.error('Grant Rejected', msg);
    },
  });

  // Mutation: Update Admin
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      role,
      status,
      permissionOverrides,
      reason,
    }: {
      id: string;
      role?: PlatformRole;
      status?: PlatformAdminStatus;
      permissionOverrides?: PlatformPermission[];
      reason: string;
    }) => {
      return apiClient(`admin/admins/${id}`, {
        method: 'PATCH',
        body: { role, status, permissionOverrides, reason },
      });
    },
    onSuccess: () => {
      toast.success(
        'Admin Permissions Updated',
        'Administrative role and status changes applied immediately.',
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.admins.all() });
      setEditingAdmin(null);
      setUpdateReason('');
      setUpdateError(null);
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Admin update rejected';
      setUpdateError(msg);
      toast.error('Update Rejected', msg);
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createEmail.trim()) {
      setCreateError('User email address is required');
      return;
    }
    createMutation.mutate({
      email: createEmail.trim().toLowerCase(),
      role: createRole,
      permissionOverrides: createOverrides,
    });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    if (updateReason.trim().length < 5) {
      setUpdateError('Audit rationale must be at least 5 characters');
      return;
    }
    updateMutation.mutate({
      id: editingAdmin.id,
      role: updateRole,
      status: updateStatus,
      permissionOverrides: updateOverrides,
      reason: updateReason.trim(),
    });
  };

  const toggleOverride = (
    permission: PlatformPermission,
    list: PlatformPermission[],
    setter: (l: PlatformPermission[]) => void,
  ) => {
    if (list.includes(permission)) {
      setter(list.filter((p) => p !== permission));
    } else {
      setter([...list, permission]);
    }
  };

  if (!hasPermission('admins.manage')) {
    return <ForbiddenState requiredPermission="admins.manage" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Platform Administrators & RBAC
          </h1>
          <p className="text-xs text-muted">
            Cross-tenant control plane operators, six RBAC tiers, additive overrides, and last super-admin protection
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="gold"
            size="sm"
            onClick={() => {
              setIsCreating(true);
              setCreateError(null);
            }}
            className="gap-1.5"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Grant Admin Role
          </Button>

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

      {/* Safety Invariant Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-xs text-foreground">
        <ShieldAlert className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Security Boundary Invariant:</strong> The last active{' '}
          <code className="bg-surface px-1.5 py-0.5 rounded border border-border font-mono text-[11px]">
            SUPER_ADMIN
          </code>{' '}
          cannot be suspended or demoted. Administrators cannot suspend or demote themselves.
          Database authentication validates current permissions on every live request.
        </p>
      </div>

      {/* Search */}
      <Card className="border-border p-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              placeholder="Search administrator by user email..."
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
            title="No Administrators Found"
            description="No platform administrators match the specified search."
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
                  <TableHead>Administrator</TableHead>
                  <TableHead>Platform Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Permission Overrides</TableHead>
                  <TableHead>Granted By</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {item.user.firstName} {item.user.lastName || ''}
                        </span>
                        <span className="text-xs text-muted font-mono">
                          {item.user.email}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={item.role === 'SUPER_ADMIN' ? 'gold' : 'secondary'}
                        className="font-mono text-[10px]"
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        {item.role}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>

                    <TableCell className="text-xs">
                      {item.permissionOverrides.length === 0 ? (
                        <span className="text-muted italic">Role Defaults Only</span>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.permissionOverrides.map((p) => (
                            <Badge key={p} variant="outline" className="text-[9px] font-mono">
                              +{p}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {item.createdBy?.firstName || item.createdBy?.email || 'Bootstrap'}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(item.updatedAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingAdmin(item);
                          setUpdateRole(item.role);
                          setUpdateStatus(item.status);
                          setUpdateOverrides(item.permissionOverrides || []);
                          setUpdateReason('');
                          setUpdateError(null);
                        }}
                        disabled={item.userId === admin?.userId && item.status !== 'ACTIVE'}
                        title="Edit administrator role & permissions"
                        className="h-8 w-8 text-muted hover:text-foreground"
                      >
                        <Settings2 className="h-4 w-4" />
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

      {/* Grant Admin Dialog */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Grant Platform Admin Access</DialogTitle>
            <DialogDescription>
              Assign a platform control-plane role to an existing active user account.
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

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Target User Email (Must be active user)
              </label>
              <Input
                type="email"
                placeholder="operator@pginfo.com"
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Platform RBAC Role
              </label>
              <select
                aria-label="New administrator RBAC role"
                value={createRole}
                onChange={(e) => setCreateRole(e.target.value as PlatformRole)}
                className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                {PLATFORM_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Additive Permission Overrides (Optional)</span>
                <span className="text-[10px] text-muted">Select additional permissions</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-2 rounded border border-border bg-surface-subtle text-[11px]">
                {PLATFORM_PERMISSIONS.map((perm) => (
                  <label
                    key={perm}
                    className="flex items-center gap-2 p-1 rounded hover:bg-surface cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={createOverrides.includes(perm)}
                      onChange={() =>
                        toggleOverride(perm, createOverrides, setCreateOverrides)
                      }
                      className="rounded border-border text-brand-gold focus:ring-brand-gold"
                    />
                    <span className="font-mono text-muted">{perm}</span>
                  </label>
                ))}
              </div>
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
                Grant Platform Role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Admin Dialog */}
      {editingAdmin && (
        <Dialog
          open={Boolean(editingAdmin)}
          onOpenChange={(open) => !open && setEditingAdmin(null)}
        >
          <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Update Platform Administrator</DialogTitle>
              <DialogDescription>
                Modify role, active status, or additive permissions for {editingAdmin.user.email}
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
                    Platform Role
                  </label>
                  <select
                    aria-label="Updated administrator RBAC role"
                    value={updateRole}
                    onChange={(e) => setUpdateRole(e.target.value as PlatformRole)}
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
                  >
                    {PLATFORM_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Admin Status
                  </label>
                  <select
                    aria-label="Updated administrator active status"
                    value={updateStatus}
                    onChange={(e) =>
                      setUpdateStatus(e.target.value as PlatformAdminStatus)
                    }
                    disabled={editingAdmin.userId === admin?.userId}
                    className="w-full h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold disabled:opacity-50"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REVOKED">REVOKED</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Permission Overrides</span>
                  <span className="text-[10px] text-muted">Additive to base role</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-2 rounded border border-border bg-surface-subtle text-[11px]">
                  {PLATFORM_PERMISSIONS.map((perm) => (
                    <label
                      key={perm}
                      className="flex items-center gap-2 p-1 rounded hover:bg-surface cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={updateOverrides.includes(perm)}
                        onChange={() =>
                          toggleOverride(perm, updateOverrides, setUpdateOverrides)
                        }
                        className="rounded border-border text-brand-gold focus:ring-brand-gold"
                      />
                      <span className="font-mono text-muted">{perm}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Audit Rationale (Required)</span>
                  <span className="text-[10px] text-muted">Min 5 characters</span>
                </label>
                <Textarea
                  placeholder="Operational justification for modifying administrative access..."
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
                  onClick={() => setEditingAdmin(null)}
                  disabled={updateMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" isLoading={updateMutation.isPending}>
                  Apply Admin Permissions
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
