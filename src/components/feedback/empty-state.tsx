import React from 'react';
import { Button } from '@/components/ui/button';
import { Inbox, SearchX, ShieldAlert } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  isFiltered?: boolean;
  onClearFilters?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  isFiltered = false,
  onClearFilters,
}: EmptyStateProps) {
  const defaultIcon = isFiltered ? (
    <SearchX className="h-10 w-10 text-muted" />
  ) : (
    <Inbox className="h-10 w-10 text-muted" />
  );

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface/50 p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-subtle mb-4">
        {icon ?? defaultIcon}
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      <p className="max-w-md text-sm text-muted mb-6 leading-relaxed">
        {description}
      </p>
      <div className="flex items-center gap-3">
        {isFiltered && onClearFilters && (
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            Clear Filters
          </Button>
        )}
        {actionLabel && onAction && (
          <Button variant="gold" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

export function ForbiddenState({
  requiredPermission,
}: {
  requiredPermission?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-error-border bg-error-bg/30 p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-error-bg mb-4">
        <ShieldAlert className="h-8 w-8 text-error-text" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">
        Access Denied
      </h3>
      <p className="max-w-md text-sm text-muted mb-2 leading-relaxed">
        Your administrator account lacks the required platform authorization to
        access this area.
      </p>
      {requiredPermission && (
        <code className="text-xs font-mono bg-surface px-2.5 py-1 rounded border border-border text-error-text">
          Permission required: {requiredPermission}
        </code>
      )}
    </div>
  );
}

