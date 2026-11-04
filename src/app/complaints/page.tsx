'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatDate, formatDateTime } from '@/lib/formatters';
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Eye,
  RefreshCw,
} from 'lucide-react';
import type { PaginatedResponse } from '@/types/api';
import type {
  AdminComplaintItem,
  ComplaintStatus,
  ComplaintUrgency,
} from '@/types/models';

export default function ComplaintsPage() {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<ComplaintUrgency | 'all'>('all');

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);

  const queryParams = {
    page,
    limit,
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    urgency: urgencyFilter === 'all' ? undefined : urgencyFilter,
  };

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.support.complaints(queryParams),
    queryFn: () =>
      apiClient<PaginatedResponse<AdminComplaintItem>>('admin/complaints', {
        params: queryParams,
      }),
    enabled: hasPermission('support.read'),
  });

  // Complaint detail query
  const { data: complaintDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: queryKeys.support.complaint(selectedComplaintId || ''),
    queryFn: () =>
      apiClient<{
        id: string;
        ticketNumber: string;
        title: string;
        description: string;
        urgency: ComplaintUrgency;
        status: ComplaintStatus;
        createdAt: string;
        property: { id: string; name: string };
        resident?: {
          id: string;
          user: { firstName: string; lastName: string | null; email: string; mobile: string | null };
        } | null;
        assignedTo?: {
          id: string;
          firstName: string;
          lastName: string | null;
        } | null;
        comments?: Array<{
          id: string;
          comment: string;
          isInternal: boolean;
          createdAt: string;
          user: { firstName: string; lastName: string | null };
        }>;
        history?: Array<{
          id: string;
          previousStatus: string;
          newStatus: string;
          reason?: string | null;
          createdAt: string;
        }>;
      }>(`admin/complaints/${selectedComplaintId}`),
    enabled: !!selectedComplaintId && hasPermission('support.read'),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  if (!hasPermission('support.read')) {
    return <ForbiddenState requiredPermission="support.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Tenant Support & Complaints
          </h1>
          <p className="text-xs text-muted">
            Cross-tenant ticket queue, urgency levels, SLA escalation, and resolution history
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
        <div className="flex flex-col lg:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                placeholder="Search complaint by ticket #, title, or description..."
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
              <span className="text-xs text-muted whitespace-nowrap">Urgency:</span>
              <select
                aria-label="Complaint urgency filter"
                value={urgencyFilter}
                onChange={(e) => {
                  setUrgencyFilter(e.target.value as ComplaintUrgency | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Urgencies</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted whitespace-nowrap">Status:</span>
              <select
                aria-label="Complaint status filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as ComplaintStatus | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-gold"
              >
                <option value="all">All Statuses</option>
                <option value="RECEIVED">RECEIVED</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="TEAM_WORKING">TEAM WORKING</option>
                <option value="NEED_MORE_TIME">NEED MORE TIME</option>
                <option value="PENDING">PENDING</option>
                <option value="RESOLVED">RESOLVED</option>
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
            title="No Complaints Found"
            description="No support complaints match your current search and filter settings."
            isFiltered={Boolean(search || statusFilter !== 'all' || urgencyFilter !== 'all')}
            onClearFilters={() => {
              setSearch('');
              setSearchInput('');
              setStatusFilter('all');
              setUrgencyFilter('all');
              setPage(1);
            }}
          />
        ) : (
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket #</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Resident</TableHead>
                  <TableHead>Urgency</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Logged</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-foreground">
                        {c.ticketNumber}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="max-w-xs truncate font-medium text-foreground text-xs">
                        {c.title}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="text-foreground">{c.property.name}</span>
                    </TableCell>

                    <TableCell className="text-xs">
                      {c.resident ? (
                        <span className="text-foreground">
                          {c.resident.user.firstName} {c.resident.user.lastName || ''}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          c.urgency === 'CRITICAL'
                            ? 'error'
                            : c.urgency === 'HIGH'
                              ? 'warning'
                              : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {c.urgency}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatDate(c.createdAt)}
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedComplaintId(c.id)}
                        title="View complaint timeline and notes"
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

      {/* Complaint Detail Dialog */}
      <Dialog
        open={Boolean(selectedComplaintId)}
        onOpenChange={(open) => !open && setSelectedComplaintId(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>Complaint {complaintDetail?.ticketNumber}</span>
              {complaintDetail && <StatusBadge status={complaintDetail.status} />}
            </DialogTitle>
            <DialogDescription>
              {complaintDetail?.property.name} · Logged {formatDate(complaintDetail?.createdAt)}
            </DialogDescription>
          </DialogHeader>

          {isLoadingDetail || !complaintDetail ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <div className="space-y-6 py-2 text-xs">
              <div className="p-3 rounded-lg border border-border bg-surface-subtle space-y-1">
                <h4 className="text-sm font-bold text-foreground">
                  {complaintDetail.title}
                </h4>
                <p className="text-foreground/90 whitespace-pre-wrap leading-relaxed">
                  {complaintDetail.description}
                </p>
              </div>

              {/* Resident & Assigned Staff */}
              <div className="grid grid-cols-2 gap-3 bg-surface p-3 rounded border border-border">
                <div>
                  <span className="text-muted block">Resident:</span>
                  <span className="font-semibold text-foreground">
                    {complaintDetail.resident
                      ? `${complaintDetail.resident.user.firstName} ${
                          complaintDetail.resident.user.lastName || ''
                        }`
                      : 'Unknown'}
                  </span>
                  <span className="text-[11px] text-muted block">
                    {complaintDetail.resident?.user.mobile ||
                      complaintDetail.resident?.user.email}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">Assigned Staff:</span>
                  <span className="font-semibold text-foreground">
                    {complaintDetail.assignedTo
                      ? `${complaintDetail.assignedTo.firstName} ${
                          complaintDetail.assignedTo.lastName || ''
                        }`
                      : 'Unassigned'}
                  </span>
                </div>
              </div>

              {/* Comments stream */}
              <div>
                <h4 className="font-semibold text-foreground uppercase tracking-wider mb-2">
                  Complaint Comments & Progress Notes
                </h4>
                {!complaintDetail.comments || complaintDetail.comments.length === 0 ? (
                  <p className="text-muted italic">No comments recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {complaintDetail.comments.map((cm) => (
                      <div
                        key={cm.id}
                        className={`p-2.5 rounded border text-xs ${
                          cm.isInternal
                            ? 'border-warning-border bg-warning-bg/30'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-foreground">
                            {cm.user.firstName} {cm.user.lastName || ''}
                            {cm.isInternal && (
                              <Badge variant="warning" className="ml-2 text-[9px]">
                                Internal Note
                              </Badge>
                            )}
                          </span>
                          <span className="text-[10px] text-muted">
                            {formatDateTime(cm.createdAt)}
                          </span>
                        </div>
                        <p className="text-foreground/90 whitespace-pre-wrap">
                          {cm.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
