import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CollectionsPage from '@/app/finance/collections/page';
import { apiClient } from '@/lib/api-client';

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({ hasPermission: () => true }),
}));
vi.mock('@/lib/api-client', () => ({ apiClient: vi.fn() }));

describe('Online collections register', () => {
  it('prepares a payout before offering to record the completed transfer', async () => {
    const row = {
      id: 'collection-fixture',
      resident: { firstName: 'Example', lastName: 'Tenant' },
      property: { name: 'Example Property' },
      collectionDate: '2026-11-23',
      amount: 13000,
      status: 'CONFIRMED',
      razorpayPaymentId: 'pay_fixture',
      gatewayRefundedAmount: 0,
      platformFee: 3000,
      ownerPayable: 9500,
      settlement: {
        providerId: 'setl_fixture',
        netAmount: 12500,
        settledOn: '2026-11-23',
        bankReference: 'SETTLEUTR',
        routeClear: true,
      },
      manualPayout: null as unknown,
    };
    let prepared = false;
    let recorded = false;
    vi.mocked(apiClient).mockImplementation(async (path) => {
      if (path.endsWith('/payout-accounts')) {
        return [
          {
            id: 'account-fixture',
            beneficiaryName: 'Example Owner',
            accountNumberMasked: '••••1234',
            ifscCode: 'HDFC0001234',
          },
        ];
      }
      if (path.endsWith('/payout/prepare')) {
        prepared = true;
        return {};
      }
      if (path.endsWith('/payout')) {
        recorded = true;
        return {};
      }
      return {
        data: [
          prepared
            ? {
                ...row,
                ownerPayable: 0,
                manualPayout: {
                  amount: 9500,
                  canComplete: true,
                  payoutAccountId: 'account-fixture',
                  paidOn: recorded ? '2026-11-23' : null,
                  bankReference: recorded ? 'FIXTUREUTR' : null,
                  beneficiaryName: 'Example Owner',
                  accountMasked: '••••1234',
                  ifscCode: 'HDFC0001234',
                },
              }
            : row,
        ],
        meta: { total: 1, page: 1, limit: 20, hasMore: false },
        totals: {
          captured: 13000,
          owner_payable: prepared ? 0 : 9500,
          paid_out: recorded ? 9500 : 0,
        },
      };
    });
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <CollectionsPage />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Details' }));
    expect(
      screen.queryByRole('button', { name: 'Record completed payout' }),
    ).not.toBeInTheDocument();
    fireEvent.change(await screen.findByLabelText('Payout bank account'), {
      target: { value: 'account-fixture' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Prepare manual payout' }),
    );
    await screen.findByRole('button', { name: 'Record completed payout' });
    expect(apiClient).toHaveBeenCalledWith(
      'admin/finance/collections/collection-fixture/payout/prepare',
      {
        method: 'POST',
        body: { payoutAccountId: 'account-fixture', amount: 9500 },
      },
    );
    fireEvent.change(screen.getByLabelText('Bank transfer date'), {
      target: { value: '2026-11-23' },
    });
    fireEvent.change(screen.getByLabelText('Bank UTR or transfer reference'), {
      target: { value: 'FIXTUREUTR' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Record completed payout' }),
    );
    await waitFor(() =>
      expect(screen.getByText('FIXTUREUTR')).toBeInTheDocument(),
    );
    expect(apiClient).toHaveBeenCalledWith(
      'admin/finance/collections/collection-fixture/payout',
      {
        method: 'POST',
        body: { bankReference: 'FIXTUREUTR', paidOn: '2026-11-23' },
      },
    );
  });
});
