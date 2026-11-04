'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient, downloadCsv } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/lib/auth-context';
import { formatPaise, formatPercent, formatNumber } from '@/lib/formatters';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Download,
  RefreshCw,
  Building,
} from 'lucide-react';
import type { PortfolioReportRow } from '@/types/models';

function computeDateParams(range: 'month' | 'quarter' | 'year' | 'all'): Record<string, string> {
  const now = new Date();
  if (range === 'month') {
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return { from: from.toISOString(), to: now.toISOString() };
  }
  if (range === 'quarter') {
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1));
    return { from: from.toISOString(), to: now.toISOString() };
  }
  if (range === 'year') {
    const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    return { from: from.toISOString(), to: now.toISOString() };
  }
  return {};
}

export default function ReportsPage() {
  const { hasPermission } = useAuth();
  const [dateRange, setDateRange] = useState<'month' | 'quarter' | 'year' | 'all'>('month');
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.reports.portfolio({ dateRange }),
    queryFn: () => {
      const params = computeDateParams(dateRange);
      return apiClient<PortfolioReportRow[]>('admin/reports/portfolio', { params });
    },
    enabled: hasPermission('reports.read'),
  });

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const params = computeDateParams(dateRange);
      await downloadCsv(
        'admin/reports/portfolio.csv',
        params,
        'pginfo-platform-portfolio.csv',
      );
      toast.success(
        'Export Downloaded',
        'Portfolio report CSV has been exported and logged to audit trail.',
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Export failed';
      toast.error('Export Failed', msg);
    } finally {
      setIsExporting(false);
    }
  };

  if (!hasPermission('reports.read')) {
    return <ForbiddenState requiredPermission="reports.read" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Portfolio Performance Analytics
          </h1>
          <p className="text-xs text-muted">
            Aggregated tenant occupancy rates, collected revenue, platform fees, and operational risk factors
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-md border border-border bg-surface p-0.5 text-xs">
            <button
              onClick={() => setDateRange('month')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'month'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setDateRange('quarter')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'quarter'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              Quarter
            </button>
            <button
              onClick={() => setDateRange('year')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'year'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              YTD
            </button>
            <button
              onClick={() => setDateRange('all')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                dateRange === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              All Time
            </button>
          </div>

          <Button
            variant="gold"
            size="sm"
            onClick={handleExportCsv}
            isLoading={isExporting}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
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

      {error && <ErrorPanel error={error} onRetry={() => refetch()} />}

      <Card className="border-border">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : !data || data.length === 0 ? (
          <EmptyState
            title="No Portfolio Data"
            description="No active organization metrics found for the selected reporting timeframe."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Properties</TableHead>
                  <TableHead>Capacity (Beds)</TableHead>
                  <TableHead>Occupancy Rate</TableHead>
                  <TableHead>Collections</TableHead>
                  <TableHead>Platform Fees</TableHead>
                  <TableHead>Receivables</TableHead>
                  <TableHead>Open Issues</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row) => (
                  <TableRow key={row.organizationId}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4 text-purple-500 shrink-0" />
                        <span className="font-semibold text-foreground">
                          {row.organizationName}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs font-medium">
                      {formatNumber(row.properties)} properties
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="font-semibold text-foreground">
                        {row.occupiedBeds}
                      </span>
                      <span className="text-muted"> / {row.beds} beds</span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full bg-brand-gold rounded-full"
                            style={{
                              width: `${Math.min(100, Math.round(row.occupancyRate * 100))}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs font-bold text-foreground">
                          {formatPercent(row.occupancyRate)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-foreground">
                      {formatPaise(row.collectedPaise)}
                    </TableCell>

                    <TableCell className="text-xs font-semibold text-brand-gold-text dark:text-brand-gold">
                      {formatPaise(row.platformFeesPaise)}
                    </TableCell>

                    <TableCell className="text-xs text-muted">
                      {formatPaise(row.pendingPaise)}
                    </TableCell>

                    <TableCell className="text-xs">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={row.openComplaints > 0 ? 'warning' : 'secondary'}
                          className="text-[10px]"
                        >
                          {row.openComplaints} complaints
                        </Badge>
                        <Badge
                          variant={row.openCases > 0 ? 'error' : 'secondary'}
                          className="text-[10px]"
                        >
                          {row.openCases} cases
                        </Badge>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
