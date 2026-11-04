import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';

describe('ConfirmDialog', () => {
  it('renders confirmation title and description', () => {
    render(
      <ConfirmDialog
        open={true}
        onOpenChange={vi.fn()}
        title="Suspend Organization"
        description="Are you sure you want to suspend this organization?"
        confirmLabel="Suspend"
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByText('Suspend Organization')).toBeInTheDocument();
    expect(
      screen.getByText('Are you sure you want to suspend this organization?'),
    ).toBeInTheDocument();
  });

  it('rejects confirmation when audit reason is shorter than 5 characters', async () => {
    const onConfirmMock = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        onOpenChange={vi.fn()}
        title="Suspend Organization"
        description="Are you sure you want to suspend this organization?"
        confirmLabel="Suspend"
        requiresReason={true}
        onConfirm={onConfirmMock}
      />,
    );

    const input = screen.getByPlaceholderText(
      /State the operational reason/i,
    );
    await act(async () => {
      fireEvent.change(input, { target: { value: 'bad' } });
    });

    const submitBtn = screen.getByRole('button', { name: 'Suspend' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(
      screen.getByText(/audit reason of at least 5 characters is required/i),
    ).toBeInTheDocument();
    expect(onConfirmMock).not.toHaveBeenCalled();
  });

  it('submits successfully when audit reason satisfies minimum length', async () => {
    const onConfirmMock = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        onOpenChange={vi.fn()}
        title="Suspend Organization"
        description="Are you sure you want to suspend this organization?"
        confirmLabel="Suspend"
        requiresReason={true}
        onConfirm={onConfirmMock}
      />,
    );

    const input = screen.getByPlaceholderText(
      /State the operational reason/i,
    );
    await act(async () => {
      fireEvent.change(input, {
        target: { value: 'Compliance non-payment notice issued' },
      });
    });

    const submitBtn = screen.getByRole('button', { name: 'Suspend' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(onConfirmMock).toHaveBeenCalledWith(
      'Compliance non-payment notice issued',
    );
  });
});
