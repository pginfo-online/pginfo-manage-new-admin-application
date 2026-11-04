import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { ApiError } from '@/lib/errors';

interface ErrorPanelProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}

export function ErrorPanel({ error, onRetry, title }: ErrorPanelProps) {
  const isApiErr = error instanceof ApiError;
  const apiError = isApiErr ? error : null;
  const heading = title || (apiError ? apiError.code : 'Unable to complete operation');
  const message =
    error instanceof Error
      ? error.message
      : 'An unexpected operational failure occurred.';

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-error-border bg-error-bg/40 p-6 text-foreground"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-error-text shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h4 className="text-sm font-semibold text-error-text uppercase tracking-wide">
            {heading}
          </h4>
          <p className="text-sm text-foreground/90 leading-relaxed">{message}</p>

          {apiError && apiError.fieldErrors && (
            <ul className="mt-2 list-disc pl-5 text-xs text-error-text space-y-1">
              {Object.entries(apiError.fieldErrors).map(([field, err]) => (
                <li key={field}>
                  <strong className="font-semibold">{field}:</strong> {String(err)}
                </li>
              ))}
            </ul>
          )}

          {apiError && apiError.traceId && (
            <p className="text-xs text-muted font-mono pt-1">
              Trace Reference: {apiError.traceId}
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}
