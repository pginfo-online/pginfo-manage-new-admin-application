'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { formatPaise } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/ui/badge';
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ErrorPanel } from '@/components/feedback/error-panel';
import { EmptyState, ForbiddenState } from '@/components/feedback/empty-state';
import { PaginationControls } from '@/components/feedback/pagination-controls';
import type { PaginatedResponse } from '@/types/api';

type Bank = {
  id: string;
  beneficiaryName: string;
  accountNumberMasked: string;
  ifscCode: string;
  property?: { name: string } | null;
};

type BankDetails = Pick<Bank, 'beneficiaryName' | 'ifscCode'> & {
  accountNumber: string;
};

type Collection = {
  id: string;
  status: string;
  amount: number;
  gatewayRefundedAmount: number;
  collectionDate: string;
  razorpayPaymentId: string;
  razorpayOrderId: string | null;
  paymentLinkId: string | null;
  gatewayQrId: string | null;
  reference: string | null;
  platformFee: number;
  ownerPayable: number;
  property: { name: string };
  resident: { firstName: string; lastName: string | null };
  invoice: {
    invoiceNumber: string;
    razorpayTransferId: string | null;
    collectionType: string;
  } | null;
  settlement: {
    providerId: string;
    netAmount: number;
    settledOn: string;
    bankReference: string;
    routeClear: boolean;
  } | null;
  manualPayout: {
    amount: number;
    paidOn: string | null;
    bankReference: string | null;
    payoutAccountId: string;
    canComplete: boolean;
    beneficiaryName: string;
    accountMasked: string;
    ifscCode: string;
  } | null;
};

const totals = [
  ['captured', 'Captured'],
  ['refunded', 'Refunded'],
  ['pending_settlement', 'Awaiting settlement verification'],
  ['owner_payable', 'Ready for manual payout'],
  ['payout_in_progress', 'Payouts in progress'],
  ['paid_out', 'Manually paid out'],
  ['route_transferred', 'Historical Route transfers'],
  ['needs_review', 'Requires reconciliation'],
] as const;

type CollectionResponse = PaginatedResponse<Collection> & {
  totals: Partial<Record<(typeof totals)[number][0], number>>;
};

function source(row: Collection) {
  if (row.gatewayQrId) return 'UPI QR';
  if (row.paymentLinkId) return 'Payment link';
  if (row.razorpayOrderId) return 'Checkout';
  if (
    row.invoice?.collectionType === 'AUTOPAY' ||
    row.reference?.startsWith('AutoPay Mandate ')
  )
    return 'Autopay';
  return 'Razorpay';
}

export default function CollectionsPage() {
  const { hasPermission } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['admin', 'finance', 'collections', { search, page, limit }],
    queryFn: ({ signal }) =>
      apiClient<CollectionResponse>('admin/finance/collections', {
        signal,
        params: { search: search || undefined, page, limit },
      }),
    enabled: hasPermission('finance.read'),
  });
  const selected = query.data?.data.find((row) => row.id === selectedId);

  if (!hasPermission('finance.read'))
    return <ForbiddenState requiredPermission="finance.read" />;
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">
            Online Collections &amp; Payouts
          </h1>
          <p className="text-sm text-muted">
            Reconcile tenant payments received by PGInfo and record owner bank
            transfers.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
        >
          Refresh
        </Button>
      </div>
      {query.data && (
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Online collection totals"
        >
          {totals.map(([key, label]) => (
            <Card key={key} className="space-y-1 p-4">
              <div className="text-sm text-muted">{label}</div>
              <div className="text-lg font-semibold">
                {formatPaise(query.data.totals[key] ?? 0)}
              </div>
            </Card>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(searchInput.trim());
          setPage(1);
        }}
      >
        <Input
          aria-label="Search online collections"
          placeholder="Search tenant, Razorpay ID or transfer reference"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          maxLength={100}
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      {query.error && (
        <ErrorPanel error={query.error} onRetry={() => query.refetch()} />
      )}
      {query.isPending && (
        <p role="status" className="text-sm text-muted">
          Loading collections…
        </p>
      )}
      {query.data &&
        (query.data.data.length === 0 ? (
          <EmptyState
            title="No collections found"
            description="Captured Razorpay payments appear here."
          />
        ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant and property</TableHead>
                  <TableHead>Collection</TableHead>
                  <TableHead>Payment state</TableHead>
                  <TableHead>Settlement and payout</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="font-medium">
                        {row.resident.firstName} {row.resident.lastName}
                      </div>
                      <div className="text-xs text-muted">
                        {row.property.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{formatPaise(row.amount)}</div>
                      <div className="text-xs text-muted">
                        {source(row)} · {row.collectionDate.slice(0, 10)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell>
                      {row.manualPayout?.paidOn
                        ? `Paid out ${formatPaise(row.manualPayout.amount)}`
                        : row.manualPayout
                          ? 'Manual payout in progress'
                          : row.invoice?.razorpayTransferId
                            ? 'Historical Route transfer'
                            : row.gatewayRefundedAmount > 0
                              ? 'Refunded or partially refunded'
                              : row.status === 'DISPUTED'
                                ? 'Requires reconciliation'
                                : !row.settlement
                                  ? 'Awaiting settlement verification'
                                  : !row.settlement.routeClear
                                    ? 'Historical transfer activity'
                                    : row.ownerPayable > 0
                                      ? `Payable ${formatPaise(row.ownerPayable)}`
                                      : 'Settled'}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedId(row.id)}
                      >
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <PaginationControls
              meta={query.data.meta}
              onPageChange={setPage}
              onLimitChange={(value) => {
                setLimit(value);
                setPage(1);
              }}
            />
          </Card>
        ))}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        {selected && <CollectionDetails key={selected.id} row={selected} />}
      </Dialog>
    </div>
  );
}

function CollectionDetails({ row }: { row: Collection }) {
  const { hasPermission } = useAuth();
  const cache = useQueryClient();
  const [settledOn, setSettledOn] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [bankId, setBankId] = useState('');
  const [revealed, setRevealed] = useState<BankDetails | null>(null);
  const canReview = hasPermission('finance.review');

  const accounts = useQuery({
    queryKey: ['admin', 'finance', 'collection-payout-accounts', row.id],
    queryFn: ({ signal }) =>
      apiClient<Bank[]>(`admin/finance/collections/${row.id}/payout-accounts`, {
        signal,
      }),
    enabled: canReview && row.ownerPayable > 0,
  });
  const update = useMutation({
    mutationFn: ({
      action,
      body,
    }: {
      action:
        | 'settlement'
        | 'apply-to-dues'
        | 'payout/prepare'
        | 'payout/release'
        | 'payout';
      body: object;
    }) =>
      apiClient(`admin/finance/collections/${row.id}/${action}`, {
        method: 'POST',
        body,
      }),
    onSuccess: async () => {
      setRevealed(null);
      await cache.invalidateQueries({
        queryKey: ['admin', 'finance', 'collections'],
      });
    },
  });
  const reveal = useMutation({
    mutationFn: (id: string) =>
      apiClient<BankDetails>(
        `admin/finance/payout-accounts/${id}/bank-details`,
        { method: 'POST' },
      ),
    onSuccess: (details) => {
      setRevealed(details);
      reveal.reset();
    },
  });
  const submitSettlement = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ action: 'settlement', body: { settledOn } });
  };
  const submitPayout = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({
      action: 'payout',
      body: { paidOn, bankReference: reference },
    });
  };

  const payout = row.manualPayout;
  const canComplete = canReview && payout?.canComplete && !payout.paidOn;
  const needsReview =
    row.gatewayRefundedAmount > 0 || row.status === 'DISPUTED';

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Online collection</DialogTitle>
        <DialogDescription>
          {row.resident.firstName} {row.resident.lastName} · {row.property.name}
        </DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm [&>dt]:text-muted [&>dd]:break-all">
        <dt>Razorpay payment</dt>
        <dd>{row.razorpayPaymentId}</dd>
        <dt>Channel</dt>
        <dd>
          {source(row)}{' '}
          {row.gatewayQrId ?? row.paymentLinkId ?? row.razorpayOrderId ?? ''}
        </dd>
        {row.invoice && (
          <>
            <dt>Rent invoice</dt>
            <dd>{row.invoice.invoiceNumber}</dd>
          </>
        )}
        <dt>Captured</dt>
        <dd>{formatPaise(row.amount)}</dd>
        {row.gatewayRefundedAmount > 0 && (
          <>
            <dt>Refunded</dt>
            <dd>{formatPaise(row.gatewayRefundedAmount)}</dd>
          </>
        )}
        {row.invoice?.razorpayTransferId && (
          <>
            <dt>Historical Route transfer</dt>
            <dd>{row.invoice.razorpayTransferId}</dd>
          </>
        )}
        {row.settlement && (
          <>
            <dt>Razorpay settlement</dt>
            <dd>
              {row.settlement.providerId} ·{' '}
              {row.settlement.settledOn.slice(0, 10)}
            </dd>
            <dt>Settlement bank UTR</dt>
            <dd>{row.settlement.bankReference}</dd>
            <dt>Net credited</dt>
            <dd>{formatPaise(row.settlement.netAmount)}</dd>
            <dt>PGInfo fee</dt>
            <dd>{formatPaise(row.platformFee)}</dd>
          </>
        )}
        {row.manualPayout && (
          <>
            <dt>Manual payout</dt>
            <dd>
              {formatPaise(row.manualPayout.amount)} ·{' '}
              {row.manualPayout.paidOn?.slice(0, 10) ?? 'In progress'}
            </dd>
            {row.manualPayout.bankReference && (
              <>
                <dt>Owner transfer UTR</dt>
                <dd>{row.manualPayout.bankReference}</dd>
              </>
            )}
            <dt>Bank destination</dt>
            <dd>
              {row.manualPayout.beneficiaryName} ·{' '}
              {row.manualPayout.accountMasked} · {row.manualPayout.ifscCode}
            </dd>
          </>
        )}
      </dl>
      {canReview &&
        row.status === 'DISPUTED' &&
        row.gatewayRefundedAmount === 0 && (
          <form
            className="space-y-2 border-t border-border pt-3"
            onSubmit={(event) => {
              event.preventDefault();
              update.mutate({ action: 'apply-to-dues', body: { reason } });
            }}
          >
            <p className="text-sm">
              Apply this capture to outstanding dues for the tenant and
              property.
            </p>
            <label htmlFor="allocation-reason" className="text-sm">
              Reconciliation reason
            </label>
            <Input
              id="allocation-reason"
              required
              minLength={5}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <Button type="submit" variant="outline" disabled={update.isPending}>
              Apply capture to dues
            </Button>
          </form>
        )}
      {canReview && !row.settlement && (
        <form
          onSubmit={submitSettlement}
          className="space-y-2 border-t border-border pt-3"
        >
          <label htmlFor="settlement-day" className="text-sm">
            Settlement date from Razorpay
          </label>
          <Input
            id="settlement-day"
            type="date"
            required
            value={settledOn}
            onChange={(event) => setSettledOn(event.target.value)}
          />
          <Button type="submit" disabled={update.isPending}>
            Verify settlement
          </Button>
        </form>
      )}
      {canReview && row.ownerPayable > 0 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update.mutate({
              action: 'payout/prepare',
              body: { payoutAccountId: bankId, amount: row.ownerPayable },
            });
          }}
          className="space-y-3 border-t border-border pt-3"
        >
          <p className="text-sm">
            Owner payable {formatPaise(row.ownerPayable)}. Reserve this payout
            before making the bank transfer.
          </p>
          {accounts.error && (
            <ErrorPanel
              error={accounts.error}
              onRetry={() => accounts.refetch()}
            />
          )}
          {accounts.data?.length === 0 && (
            <p className="text-sm text-muted">
              A verified payout account is required for this property.
            </p>
          )}
          {Boolean(accounts.data?.length) && (
            <>
              <label htmlFor="bank-destination" className="block text-sm">
                Payout bank account
              </label>
              <select
                id="bank-destination"
                required
                disabled={update.isPending}
                value={bankId}
                onChange={(event) => setBankId(event.target.value)}
                className="w-full rounded-md border border-border bg-surface p-2 text-sm"
              >
                <option value="">Select a verified account</option>
                {accounts.data?.map((bank) => (
                  <option value={bank.id} key={bank.id}>
                    {bank.beneficiaryName} · {bank.accountNumberMasked} ·{' '}
                    {bank.ifscCode} ·{' '}
                    {bank.property?.name ?? 'Organization default'}
                  </option>
                ))}
              </select>
              <Button type="submit" disabled={update.isPending}>
                Prepare manual payout
              </Button>
            </>
          )}
        </form>
      )}
      {canComplete && (
        <form
          onSubmit={submitPayout}
          className="space-y-3 border-t border-border pt-3"
        >
          {needsReview ? (
            <p role="alert" className="text-sm font-medium">
              This payment requires reconciliation. If the bank transfer already
              completed, record its reference.
            </p>
          ) : (
            <p className="text-sm">
              Send {formatPaise(payout.amount)} using your bank, then record the
              completed transfer.
            </p>
          )}
          {hasPermission('banks.review') && !needsReview && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={reveal.isPending}
              onClick={() => {
                if (revealed) setRevealed(null);
                else reveal.mutate(payout.payoutAccountId);
              }}
            >
              {revealed ? 'Hide bank details' : 'Reveal bank details'}
            </Button>
          )}
          {revealed && !needsReview && (
            <p className="break-all text-sm">
              {revealed.beneficiaryName} · {revealed.accountNumber} ·{' '}
              {revealed.ifscCode}
            </p>
          )}
          {reveal.error && <ErrorPanel error={reveal.error} />}
          <label htmlFor="payout-day" className="block text-sm">
            Bank transfer date
          </label>
          <Input
            id="payout-day"
            type="date"
            required
            min={row.settlement?.settledOn.slice(0, 10)}
            value={paidOn}
            onChange={(event) => setPaidOn(event.target.value)}
          />
          <label htmlFor="payout-reference" className="block text-sm">
            Bank UTR or transfer reference
          </label>
          <Input
            id="payout-reference"
            required
            minLength={6}
            maxLength={64}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={update.isPending}>
              Record completed payout
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={update.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    'Confirm that no bank transfer has been initiated for this payout.',
                  )
                ) {
                  update.mutate({ action: 'payout/release', body: {} });
                }
              }}
            >
              Release payout
            </Button>
          </div>
        </form>
      )}
      {update.error && <ErrorPanel error={update.error} />}
    </DialogContent>
  );
}
