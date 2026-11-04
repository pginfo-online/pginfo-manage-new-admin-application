'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'destructive' | 'default' | 'gold';
  isLoading?: boolean;
  requiresReason?: boolean;
  onConfirm: (reason: string) => Promise<void> | void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm Action',
  variant = 'destructive',
  isLoading = false,
  requiresReason = true,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (requiresReason) {
      if (reason.trim().length < 5) {
        setError('A justified audit reason of at least 5 characters is required by platform policy');
        return;
      }
    }
    setError(null);
    await onConfirm(reason.trim());
    setReason('');
  };

  const handleClose = (newOpen: boolean) => {
    if (!isLoading) {
      setReason('');
      setError(null);
      onOpenChange(newOpen);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2 text-warning-text mb-1">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Administrative Confirmation
            </span>
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        {requiresReason && (
          <div className="space-y-2 py-2">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Audit Rationale (Required)</span>
              <span className="text-[10px] text-muted font-normal">
                Appended to immutable audit log
              </span>
            </label>
            <Textarea
              placeholder="State the operational reason for this administrative change..."
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              error={error ?? undefined}
              disabled={isLoading}
              rows={3}
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={variant}
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

