'use client';

import Link from 'next/link';
import { ArrowRight, CreditCard, Search, ShieldCheck } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { BuyerGate } from '@/components/buyer-gate';
import { useSession } from '@/components/session-provider';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiData, recentPaymentIds } from '@/lib/api-client';
import type { AuthUser, Payment } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function PaymentsPage() {
  return (
    <main className="tn-market-page tn-bag-page tn-payments-page">
      <header className="tn-bag-heading tn-payments-heading">
        <div><p className="tn-market-kicker">Payment protection</p><h1>Payments &amp; escrow</h1><p>Check your payment status and follow your order. Recent payment IDs are saved on this device.</p></div>
        <Button variant="outline" asChild><Link href="/orders">View your orders <ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
      </header>
      <BuyerGate><BuyerScopedPayments /></BuyerGate>
    </main>
  );
}

function BuyerScopedPayments() {
  const { user } = useSession();
  if (!user || user.role !== 'BUYER') return null;
  // Remount to isolate lookup results when the signed-in buyer changes.
  return <PaymentsContent key={user.id} user={user} />;
}

function PaymentsContent({ user }: { user: AuthUser }) {
  const [paymentId, setPaymentId] = useState('');
  const [recent] = useState<string[]>(() => recentPaymentIds(user.id));
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function lookup(id: string) {
    const trimmed = id.trim();
    if (!trimmed || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const value = await apiData<Payment>(`payments/${encodeURIComponent(trimmed)}`);
      setPayments((current) => [value, ...current.filter((item) => item.id !== value.id)]);
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Payment not found.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookup(paymentId);
  }

  return (
    <div className="tn-payments-layout">
      <Card className="tn-checkout-card min-w-0 p-4 sm:p-5">
        <div className="flex items-center gap-2"><span className="tn-checkout-icon"><Search aria-hidden="true" className="size-5" /></span><h2>Find a payment</h2></div>
        <form onSubmit={submit} className="mt-4 grid gap-3">
          <label htmlFor="payment-id" className="text-sm font-medium text-[var(--tradenest-text)]">Payment ID</label>
          <Input id="payment-id" value={paymentId} onChange={(event) => setPaymentId(event.target.value)} placeholder="Enter payment ID" autoComplete="off" required />
          <Button type="submit" disabled={busy || !paymentId.trim()}><Search aria-hidden="true" className="size-4" />{busy ? 'Looking up…' : 'Look up payment'}</Button>
        </form>
        {recent.length ? (
          <div className="mt-6 border-t border-[var(--tradenest-border)] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--tradenest-text-secondary)]">Recent on this device</p>
            <div className="mt-2 grid gap-1">
              {recent.map((id) => <button key={id} type="button" disabled={busy} onClick={() => { setPaymentId(id); void lookup(id); }} className="tn-payment-recent min-h-11 min-w-0 truncate px-3 py-2 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)] disabled:opacity-50" title={id}>{id}</button>)}
            </div>
          </div>
        ) : <p className="mt-5 text-xs leading-5 text-[var(--tradenest-text-secondary)]">No payment IDs saved on this device. Look up a payment by its exact ID.</p>}
      </Card>

      <div className="min-w-0 space-y-4" aria-live="polite">
        <div className="tn-checkout-payment-note flex items-start gap-3 p-4">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div><h2 className="font-semibold">Know where your payment stands.</h2><p className="mt-1 text-sm leading-6">Payment status is verified by TradeNest, not by a browser redirect. Open the related order for delivery and escrow updates.</p></div>
        </div>
        {error ? <ErrorNotice message={error} /> : null}
        {payments.length ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold text-[var(--tradenest-navy)]">Lookup results</h2><button type="button" className="text-sm font-semibold text-[var(--tradenest-blue)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)]" onClick={() => { setPayments([]); setError(null); }}>Clear results</button></div>
            <div className="grid gap-4">{payments.map((payment) => <PaymentCard key={payment.id} payment={payment} />)}</div>
          </>
        ) : <EmptyState icon={CreditCard} title="No payment selected yet" description="Choose a recent payment or enter its exact ID to see the latest status. You can also find payment details in your orders." action={<Button variant="outline" asChild><Link href="/orders">View your orders <ArrowRight aria-hidden="true" className="size-4" /></Link></Button>} />}
      </div>
    </div>
  );
}

function PaymentCard({ payment }: { payment: Payment }) {
  const tone = payment.status === 'SUCCEEDED' ? 'success' : payment.status === 'FAILED' ? 'danger' : 'warning';
  const description = payment.status === 'SUCCEEDED'
    ? 'Payment success is recorded by the backend. Check your order for fulfilment updates.'
    : payment.status === 'FAILED'
      ? 'This payment was not successful. View the order for available next steps.'
      : 'Payment is pending backend/provider verification. A gateway redirect alone does not confirm payment.';

  return (
    <Card className="tn-payment-record min-w-0 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="tn-market-kicker mb-2">Payment</p>
          <div className="flex flex-wrap items-center gap-2"><h3 className="tn-payment-amount">{formatMoney(payment.amount, payment.currency)}</h3><Badge tone={tone}>{payment.status}</Badge></div>
          <p className="mt-2 break-all font-mono text-xs text-[var(--tradenest-text-secondary)]">{payment.id}</p>
          <p className="mt-2 break-words text-xs text-[var(--tradenest-text-secondary)]">Provider: {payment.provider}</p>
        </div>
        <p className="text-xs text-[var(--tradenest-text-secondary)] sm:text-right">{payment.paidAt ? `Recorded ${new Date(payment.paidAt).toLocaleString()}` : `Created ${new Date(payment.createdAt).toLocaleString()}`}</p>
      </div>
      <p className="tn-checkout-facts mt-4 p-3 text-sm leading-6 text-[var(--tradenest-text-secondary)]">{description}</p>
      {payment.failureMessage ? <p className="mt-3 break-words rounded-lg bg-red-50 p-3 text-sm text-red-800">{payment.failureMessage}</p> : null}
      <Button className="mt-4 w-full sm:w-auto" variant="outline" asChild><Link href={`/orders/${encodeURIComponent(payment.orderId)}`}>View related order</Link></Button>
    </Card>
  );
}
