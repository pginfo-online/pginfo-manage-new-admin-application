'use client';

import React from 'react';
import { useToastStore, type ToastItem } from '@/lib/toast';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <aside
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex max-h-screen w-full max-w-sm flex-col gap-2 p-4 pointer-events-none"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={() => removeToast(item.id)} />
      ))}
    </aside>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-success-text shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 text-warning-text shrink-0" />,
    error: <XCircle className="h-5 w-5 text-error-text shrink-0" />,
    info: <Info className="h-5 w-5 text-info-text shrink-0" />,
  };

  const borderStyles = {
    success: 'border-success-border bg-surface',
    warning: 'border-warning-border bg-surface',
    error: 'border-error-border bg-surface',
    info: 'border-info-border bg-surface',
  };

  return (
    <div
      role="alert"
      className={twMerge(
        clsx(
          'pointer-events-auto flex items-start gap-3 rounded-lg border p-4 shadow-lg transition-all animate-in slide-in-from-bottom-5',
          borderStyles[item.type],
        ),
      )}
    >
      {icons[item.type]}
      <div className="flex-1 space-y-1">
        <p className="text-sm font-semibold text-foreground">{item.title}</p>
        {item.description && (
          <p className="text-xs text-muted leading-relaxed">{item.description}</p>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="text-muted hover:text-foreground rounded p-1 transition-colors"
        aria-label="Dismiss toast"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

