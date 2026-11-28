'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, PackageSearch, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BuyerGate } from '@/components/buyer-gate';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { FilterTabs } from '@/components/workspace-controls';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { OrderBadge } from '@/components/order-badge';
import { apiCollection } from '@/lib/api-client';
import type { OrderStatus, OrderSummary, PaginationMeta } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

const PAGE_LIMIT = 12;
type OrderFilter = 'all' | 'process' | 'transit' | 'completed' | 'other';
const filters: { value: OrderFilter; label: string; statuses?: OrderStatus[] }[] = [
  { value: 'all', label: 'All orders' },
  { value: 'process', label: 'In process', statuses: ['PENDING_PAYMENT', 'PAID', 'PROCESSING'] },
  { value: 'transit', label: 'In transit', statuses: ['SHIPPED', 'DELIVERED'] },
  { value: 'completed', label: 'Completed', statuses: ['COMPLETED'] },
  { value: 'other', label: 'Other', statuses: ['CANCELLED', 'DISPUTED', 'REFUNDED'] },
];

export default function OrdersPage() {
  return (
    <main className="tn-market-page tn-bag-page tn-orders-page">
      <header className="tn-bag-heading tn-payments-heading"><div><p className="tn-market-kicker">Your purchases</p><h1>My orders</h1><p>Follow your finds from the maker&apos;s hands to your doorstep.</p></div><Button variant="outline" asChild><Link href="/explore">Continue shopping</Link></Button></header>
      <BuyerGate><OrdersContent /></BuyerGate>
    </main>
  );
}

function OrdersContent() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [retryKey, setRetryKey] = useState(0);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await apiCollection<OrderSummary>(`orders?page=${page}&limit=${PAGE_LIMIT}`);
        if (!active) return;
        setOrders(response.data);
        setMeta(response.meta);
      } catch (value) {
        if (active) setError(value instanceof Error ? value.message : 'Could not load orders.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [page, retryKey]);

  function goToPage(nextPage: number) {
    if (loading || nextPage < 1 || (meta && nextPage > meta.totalPages)) return;
    setLoading(true);
    setError(null);
    setPage(nextPage);
  }

  if (loading) return <LoadingState label="Loading orders…" />;
  if (error) return <div className="grid gap-4"><ErrorNotice message={error} /><Button variant="outline" onClick={() => { setLoading(true); setError(null); setRetryKey((current) => current + 1); }}>Try again</Button></div>;
  if (!orders.length && page === 1) {
    return <EmptyState icon={PackageSearch} title="No orders yet" description="When you place an order, you can follow its progress here." action={<Button asChild><Link href="/explore">Explore products</Link></Button>} />;
  }

  const matches = (order: OrderSummary, value: OrderFilter) => value === 'all' || !!filters.find((option) => option.value === value)?.statuses?.includes(order.status);
  const visible = orders.filter((order) => matches(order, filter));
  return (
    <section aria-label="Order history" className="min-w-0 space-y-5">
      <div className="tn-order-trust"><div><ShieldCheck aria-hidden="true" /><span><strong>Protected checkout</strong><small>See the payment and escrow status for each order.</small></span></div><div><Truck aria-hidden="true" /><span><strong>Tracking, all in one place</strong><small>Open an order for its latest shipment updates.</small></span></div></div>
      <div className="tn-order-toolbar"><FilterTabs<OrderFilter> label="Filter orders on this page" options={filters.map(({ value, label }) => ({ value, label, count: orders.filter((order) => matches(order, value)).length }))} value={filter} onChange={setFilter} /><p className="text-xs text-[var(--tradenest-text-secondary)]">Showing {visible.length} of {orders.length} on this page{meta ? ` · ${meta.total} total` : ''}</p></div>
      {!visible.length ? <EmptyState icon={PackageSearch} title="No matching orders on this page" description="Choose another filter or page to see more orders." action={<Button variant="outline" onClick={() => setFilter('all')}>Show all on this page</Button>} /> : null}
      <div className="grid gap-3 sm:gap-4">
        {visible.map((order) => (
          <Link key={order.id} href={`/orders/${encodeURIComponent(order.id)}`} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tradenest-focus)]">
            <Card className="tn-order-list-card group min-w-0 p-4 transition hover:border-[var(--tradenest-teal)] hover:shadow-md sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex items-center gap-3"><span className="tn-order-icon"><PackageSearch aria-hidden="true" className="size-5" /></span><div className="min-w-0"><p className="tn-market-kicker mb-1">Order</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-all font-semibold text-[var(--tradenest-navy)]">{order.orderNumber}</h2>
                    <OrderBadge status={order.status} />
                  </div>
                  <p className="mt-2 text-xs text-[var(--tradenest-text-secondary)]">Placed {new Date(order.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                </div></div>
                <div className="flex items-center justify-between gap-5 border-t border-[var(--tradenest-border)] pt-3 sm:justify-end sm:border-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="tn-order-total">{formatMoney(order.totalAmount, order.currency)}</p>
                    <p className="mt-1 text-xs text-[var(--tradenest-text-secondary)]">Order total</p><p className="mt-1 text-xs font-medium text-[var(--tradenest-teal-ink)]">View order &amp; tracking</p>
                  </div>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--tradenest-blue)] transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
      {meta && meta.totalPages > 1 ? (
        <nav aria-label="Order pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tradenest-border)] pt-5">
          <p className="text-sm text-[var(--tradenest-text-secondary)]">Page {meta.page} of {meta.totalPages}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}><ChevronLeft aria-hidden="true" className="size-4" />Previous</Button>
            <Button type="button" variant="outline" disabled={page >= meta.totalPages || loading} onClick={() => goToPage(page + 1)}>Next<ChevronRight aria-hidden="true" className="size-4" /></Button>
          </div>
        </nav>
      ) : null}
    </section>
  );
}
