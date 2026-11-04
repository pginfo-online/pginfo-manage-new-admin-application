import * as React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'secondary'
    | 'outline'
    | 'success'
    | 'warning'
    | 'error'
    | 'info'
    | 'gold';
}

export function Badge({
  className,
  variant = 'default',
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default: 'bg-primary text-primary-foreground border-transparent',
    secondary: 'bg-surface-subtle text-foreground border-border',
    outline: 'border border-border text-foreground bg-transparent',
    success:
      'bg-success-bg text-success-text border-success-border font-medium',
    warning:
      'bg-warning-bg text-warning-text border-warning-border font-medium',
    error: 'bg-error-bg text-error-text border-error-border font-medium',
    info: 'bg-info-bg text-info-text border-info-border font-medium',
    gold: 'bg-brand-gold-subtle text-brand-gold-text border-brand-gold-border font-medium',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
          variants[variant],
          className,
        ),
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * Universal status badge mapper for PG administrative models.
 */
export function StatusBadge({ status }: { status: string | boolean | undefined | null }) {
  if (status === undefined || status === null) return null;

  if (typeof status === 'boolean') {
    return status ? (
      <Badge variant="success">Active</Badge>
    ) : (
      <Badge variant="error">Inactive</Badge>
    );
  }

  const s = String(status).toUpperCase();

  // Success states
  if (
    ['ACTIVE', 'CONFIRMED', 'VERIFIED', 'RESOLVED', 'SENT', 'AVAILABLE'].includes(
      s,
    )
  ) {
    return <Badge variant="success">{s.replace(/_/g, ' ')}</Badge>;
  }

  // Warning states
  if (
    [
      'PENDING',
      'PENDING_MOVE_IN',
      'NOTICE_PERIOD',
      'IN_REVIEW',
      'SUBMITTED',
      'PARTIALLY_OCCUPIED',
      'NEED_MORE_TIME',
      'TEAM_WORKING',
      'DRAFT',
      'SCHEDULED',
      'RESERVED',
    ].includes(s)
  ) {
    return <Badge variant="warning">{s.replace(/_/g, ' ')}</Badge>;
  }

  // Error/destructive states
  if (
    [
      'FAILED',
      'CANCELLED',
      'REJECTED',
      'BLOCKED',
      'SUSPENDED',
      'REVOKED',
      'ARCHIVED',
      'DISPUTED',
      'CRITICAL',
    ].includes(s)
  ) {
    return <Badge variant="error">{s.replace(/_/g, ' ')}</Badge>;
  }

  // Info/neutral states
  if (['OCCUPIED', 'CHECKED_IN', 'MOVED_OUT', 'HIGH', 'MEDIUM', 'LOW'].includes(s)) {
    return <Badge variant="info">{s.replace(/_/g, ' ')}</Badge>;
  }

  return <Badge variant="secondary">{s.replace(/_/g, ' ')}</Badge>;
}

