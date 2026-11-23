'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Download, RefreshCw } from 'lucide-react';
import { apiClient, downloadCsv } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { formatNumber, formatPaise } from '@/lib/formatters';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PaginatedMeta } from '@/types/api';
import type { PortfolioReportRow } from '@/types/models';

const periods = { month: 'This month', quarter: 'Last 3 months', year: 'Year to date', all: 'All time' };
type Period = keyof typeof periods;

function dateParams(period: Period) {
  const now = new Date();
  const from = period === 'all' ? new Date(0) : new Date(Date.UTC(now.getUTCFullYear(),
    period === 'year' ? 0 : now.getUTCMonth() - (period === 'quarter' ? 2 : 0), 1));
  return { from: from.toISOString(), to: now.toISOString() };
}

export default function ReportsPage() {
  const { hasPermission } = useAuth();
  const allowed = hasPermission('reports.read');
  const [period, setPeriod] = useState<Period>('month');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const report = useQuery({
    queryKey: ['admin', 'reports', 'portfolio', period, page, limit],
    queryFn: ({ signal }) => apiClient<{ organizations: PortfolioReportRow[]; meta?: PaginatedMeta }>('admin/reports/portfolio', { params: { ...dateParams(period), page, limit }, signal }),
    enabled: allowed,
  });
  const exportCsv = useMutation({ mutationFn: (range: Period) => downloadCsv('admin/reports/portfolio.csv', dateParams(range), 'pginfo-platform-portfolio.csv') });
  if (!allowed) return <ForbiddenState requiredPermission="reports.read" />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl font-bold tracking-tight">Portfolio report</h1><p className="mt-1 text-sm text-muted">Compare collections and expenses by organization. Properties, residents, and outstanding dues show the current position.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Report period" className="h-9 rounded-md border border-border bg-surface px-3 text-xs" value={period} onChange={(event) => { setPeriod(event.target.value as Period); setPage(1); }}>
            {Object.entries(periods).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
          <Button variant="outline" disabled={report.isFetching} onClick={() => void report.refetch()}><RefreshCw className="size-4" /> Refresh</Button>
          <Button variant="gold" isLoading={exportCsv.isPending} onClick={() => exportCsv.mutate(period)}><Download className="size-4" /> Export CSV</Button>
        </div>
      </div>
      {exportCsv.error && <ErrorPanel title="Export failed" error={exportCsv.error} />}
      {report.error && <ErrorPanel error={report.error} onRetry={() => void report.refetch()} />}
      <Card className="overflow-hidden">
        {report.isPending && <div className="space-y-3 p-5" role="status"><span className="sr-only">Loading organizations</span>{Array.from({ length: 5 }, (_, index) => <Skeleton className="h-10 w-full" key={index} />)}</div>}
        {report.isSuccess && !report.data.organizations.length && <EmptyState title="No organizations on this page" description="Choose another page or reporting period." />}
        {!!report.data?.organizations.length && <Table>
          <TableHeader><TableRow>{['Organization', 'Properties', 'Residents', 'Collections', 'Collected', 'Expenses', 'Outstanding'].map((label) => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{report.data.organizations.map((row) => <TableRow key={row.id}>
            <TableCell className="font-semibold">{row.name}<span className="block text-xs font-normal text-muted">{row.isActive ? 'Active' : 'Inactive'}</span></TableCell>
            <TableCell>{formatNumber(row.properties)}</TableCell><TableCell>{formatNumber(row.residents)}</TableCell><TableCell>{formatNumber(row.collections)}</TableCell>
            <TableCell>{formatPaise(row.collectedPaise)}</TableCell><TableCell>{formatPaise(row.expensesPaise)}</TableCell><TableCell>{formatPaise(row.outstandingPaise)}</TableCell>
          </TableRow>)}</TableBody>
        </Table>}
        {report.data?.meta && <PaginationControls meta={report.data.meta} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      </Card>
    </div>
  );
}
