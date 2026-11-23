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
import { Badge } from '@/components/ui/badge';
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
  Plus,
  Settings2,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { PlatformSettingItem } from '@/types/models';

export default function PlatformSettingsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Upsert Dialog state
  const [isUpserting, setIsUpserting] = useState(false);
  const [selectedSetting, setSelectedSetting] = useState<PlatformSettingItem | null>(null);

  const [formKey, setFormKey] = useState('');
  const [formValueJson, setFormValueJson] = useState('{}');
  const [formDescription, setFormDescription] = useState('');
  const [formIsPublic, setFormIsPublic] = useState(false);
  const [formReason, setFormReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.governance.settings(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<PlatformSettingItem>>('admin/settings', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('settings.read'),
  });

  const upsertMutation = useMutation({
    mutationFn: async ({
      key,
      value,
      description,
      isPublic,
      expectedVersion,
      reason,
    }: {
      key: string;
      value: unknown;
      description?: string;
      isPublic: boolean;
      expectedVersion?: number;
      reason: string;
    }) => {
      return apiClient(`admin/settings/${key}`, {
        method: 'PUT',
        body: { value, description, isPublic, expectedVersion, reason },
      });
    },
    onSuccess: (_, variables) => {
      toast.success(
        'Platform Setting Saved',
        `Setting "${variables.key}" successfully committed with version advancement.`,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.governance.settings() });
      setIsUpserting(false);
      setSelectedSetting(null);
      resetForm();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Setting update failed';
      setFormError(msg);
      toast.error('Setting Operation Failed', msg);
    },
  });

  const resetForm = () => {
    setFormKey('');
    setFormValueJson('{}');
    setFormDescription('');
    setFormIsPublic(false);
    setFormReason('');
    setFormError(null);
  };

  const openForCreate = () => {
    resetForm();
    setSelectedSetting(null);
    setIsUpserting(true);
  };

  const openForEdit = (item: PlatformSettingItem) => {
    setSelectedSetting(item);
    setFormKey(item.key);
    setFormValueJson(JSON.stringify(item.value, null, 2));
    setFormDescription(item.description || '');
    setFormIsPublic(item.isPublic);
    setFormReason('');
    setFormError(null);
    setIsUpserting(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanKey = formKey.trim();
    if (!/^[a-z][a-z0-9_.-]{2,99}$/.test(cleanKey)) {
      setFormError(
        'Key must be 3-100 characters, lowercase letters, numbers, dot, dash, or underscore',
      );
      return;
    }

    let parsedValue: unknown;
    try {
      parsedValue = JSON.parse(formValueJson);
    } catch {
      setFormError('Setting value must be valid JSON');
      return;
    }

    if (formReason.trim().length < 5) {
      setFormError('Audit reason must be at least 5 characters');
      return;
    }

    upsertMutation.mutate({
      key: cleanKey,
      value: parsedValue,
      description: formDescription.trim() || undefined,
      isPublic: formIsPublic,
      expectedVersion: selectedSetting?.version,
      reason: formReason.trim(),
    });
  };

  if (!hasPermission('settings.read')) {
    return <ForbiddenState requiredPermission="settings.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Platform Configuration & Settings
          </h1>
          <p className="text-xs text-muted">
            Global non-secret configuration variables protected by optimistic version concurrency
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasPermission('settings.write') && (
            <Button variant="gold" size="sm" onClick={openForCreate} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              New Setting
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

      {/* Optimistic Concurrency Invariant Guardrail */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-xs text-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Optimistic Concurrency Control:</strong> When updating an existing platform
          setting, the backend validates that your target{' '}
          <code className="bg-surface px-1.5 py-0.5 rounded border border-border font-mono text-[11px]">
            expectedVersion
          </code>{' '}
          matches the current database record version. Concurrent updates by other operators will
          fail safely with a conflict error rather than silently overwriting settings.
        </p>
      </div>

      {/* Filter and Search */}
      <Card className="border-border p-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              placeholder="Search setting key or description..."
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
            title="No Settings Found"
            description="No platform configuration settings matched your query."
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
                  <TableHead>Setting Key</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Current Version</TableHead>
                  <TableHead>Public API</TableHead>
                  <TableHead>Updated By</TableHead>
                  <TableHead>Last Modified</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-foreground">
                        {item.key}
                      </span>
                    </TableCell>

                    <TableCell className="text-xs text-muted max-w-sm truncate">
                      {item.description || '—'}
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        v{item.version}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {item.isPublic ? (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                          Public
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Internal</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {item.updatedBy?.firstName || item.updatedBy?.email || 'System'}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(item.updatedAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      {hasPermission('settings.write') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openForEdit(item)}
                          title="Edit setting value (Version checked)"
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

      {/* Setting Upsert Modal */}
      <Dialog open={isUpserting} onOpenChange={setIsUpserting}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedSetting
                ? `Update Setting: ${selectedSetting.key}`
                : 'Create Platform Setting'}
            </DialogTitle>
            <DialogDescription>
              {selectedSetting ? (
                <span>
                  Expected Concurrency Version:{' '}
                  <code className="font-bold text-foreground font-mono">
                    v{selectedSetting.version}
                  </code>
                </span>
              ) : (
                'Configure a new platform-wide runtime variable'
              )}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-error-border bg-error-bg p-3 text-xs text-error-text"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Setting Key (lowercase letters, numbers, dot, dash, underscore)
              </label>
              <Input
                placeholder="e.g. pginfo.billing.grace_period_days"
                value={formKey}
                onChange={(e) => setFormKey(e.target.value)}
                disabled={Boolean(selectedSetting)}
                className="h-9 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Setting Value (JSON Structure)</span>
                <span className="text-[10px] text-muted">Max 50 KB</span>
              </label>
              <Textarea
                placeholder="JSON object, array, number, string, or boolean..."
                value={formValueJson}
                onChange={(e) => setFormValueJson(e.target.value)}
                className="font-mono text-xs"
                rows={6}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Description / Purpose
              </label>
              <Input
                placeholder="What operational behavior does this setting govern?"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isPublic"
                checked={formIsPublic}
                onChange={(e) => setFormIsPublic(e.target.checked)}
                className="rounded border-border text-brand-gold focus:ring-brand-gold"
              />
              <label htmlFor="isPublic" className="text-xs text-foreground cursor-pointer">
                Expose in non-secret public API queries
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Audit Rationale (Required)</span>
                <span className="text-[10px] text-muted">Min 5 characters</span>
              </label>
              <Textarea
                placeholder="Operational justification for setting this platform variable..."
                value={formReason}
                onChange={(e) => {
                  setFormReason(e.target.value);
                  if (formError) setFormError(null);
                }}
                rows={2}
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUpserting(false)}
                disabled={upsertMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold" isLoading={upsertMutation.isPending}>
                Save Setting
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
