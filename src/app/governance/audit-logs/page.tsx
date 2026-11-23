'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDateTime } from '@/lib/formatters';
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
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Eye, RefreshCw, Terminal } from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type { AuditLogItem } from '@/types/models';

export default function AuditLogsPage() {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');

  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    entityType: entityTypeFilter || undefined,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.governance.auditLogs(queryParams),
    queryFn: ({ signal }) =>
      apiClient<PaginatedResponse<AuditLogItem>>('admin/audit-logs', {
        signal,
        params: queryParams,
      }),
    enabled: hasPermission('audit.read'),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  if (!hasPermission('audit.read')) {
    return <ForbiddenState requiredPermission="audit.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Platform Immutable Audit Trail
          </h1>
          <p className="text-xs text-muted">
            Append-only security log of all administrative actions, permission overrides, and lifecycle events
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
                placeholder="Search audit trail by action keyword..."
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
            <span className="text-xs text-muted whitespace-nowrap">Entity:</span>
            <select
              aria-label="Audit log entity type filter"
              value={entityTypeFilter}
              onChange={(e) => {
                setEntityTypeFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-surface px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
            >
              <option value="">All Entity Types</option>
              <option value="PlatformAdmin">PlatformAdmin</option>
              <option value="User">User</option>
              <option value="Organization">Organization</option>
              <option value="Property">Property</option>
              <option value="Room">Room</option>
              <option value="Bed">Bed</option>
              <option value="LandlordPayoutAccount">LandlordPayoutAccount</option>
              <option value="AdminCase">AdminCase</option>
              <option value="PlatformSetting">PlatformSetting</option>
              <option value="PlatformReport">PlatformReport</option>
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
            title="No Audit Records Found"
            description="No audit logs matched your query criteria."
            isFiltered={Boolean(search || entityTypeFilter)}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setEntityTypeFilter('');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity Type</TableHead>
                  <TableHead>Entity ID</TableHead>
                  <TableHead>Operator (User ID)</TableHead>
                  <TableHead>Client IP</TableHead>
                  <TableHead className="text-right">Payload</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted font-mono whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[11px] text-foreground">
                        {log.action}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-foreground">
                      {log.entityType}
                    </TableCell>

                    <TableCell className="text-xs font-mono text-muted max-w-[120px] truncate">
                      {log.entityId}
                    </TableCell>

                    <TableCell className="text-xs font-mono text-muted max-w-[120px] truncate">
                      {log.userId || 'System'}
                    </TableCell>

                    <TableCell className="text-xs font-mono text-muted">
                      {log.ipAddress || '—'}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedLog(log)}
                        title="View structured audit metadata"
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

      {/* Structured Metadata Inspector */}
      {selectedLog && (
        <Dialog
          open={Boolean(selectedLog)}
          onOpenChange={(open) => !open && setSelectedLog(null)}
        >
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-mono text-sm">
                Audit Event: {selectedLog.action}
              </DialogTitle>
              <DialogDescription>
                Logged {formatDateTime(selectedLog.createdAt)} · Entity: {selectedLog.entityType} (
                {selectedLog.entityId})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-surface-subtle p-3 rounded font-mono text-[11px]">
                <div>
                  <span className="text-muted block">Actor ID:</span>
                  <span className="text-foreground">{selectedLog.userId || 'Platform System'}</span>
                </div>
                <div>
                  <span className="text-muted block">IP Address:</span>
                  <span className="text-foreground">{selectedLog.ipAddress || 'Not recorded'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted block">User Agent:</span>
                  <span className="text-foreground break-all">
                    {selectedLog.userAgent || 'Not recorded'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-brand-gold" />
                  Structured Metadata Payload
                </h4>
                <pre className="p-3 rounded-lg border border-border bg-slate-950 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-60">
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
