'use client';

import Link from 'next/link';
import { ArrowRight, ChevronRight, Package, PackageSearch, ShoppingBag, ShieldAlert, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { OrderBadge } from '@/components/order-badge';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { MetricCard } from '@/components/workspace-primitives';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { OrderSummary, OrderStatus } from '@/lib/api-types';
import { allSellerOrders } from '@/lib/seller-data';
import { formatMoney } from '@/lib/money';

type OrderGroup = 'all' | 'fulfill' | 'transit' | 'finished' | 'exceptions' | 'pending';
const groups: { value: OrderGroup; label: string; statuses?: OrderStatus[] }[] = [
  { value: 'all', label: 'All orders' },
  { value: 'fulfill', label: 'To fulfill', statuses: ['PAID', 'PROCESSING'] },
  { value: 'transit', label: 'In transit', statuses: ['SHIPPED'] },
  { value: 'finished', label: 'Delivered / completed', statuses: ['DELIVERED', 'COMPLETED'] },
  { value: 'exceptions', label: 'Exceptions', statuses: ['DISPUTED', 'CANCELLED', 'REFUNDED'] },
  { value: 'pending', label: 'Awaiting payment', statuses: ['PENDING_PAYMENT'] },
];
function inGroup(order: OrderSummary, group: OrderGroup) {
  return groups.find((item) => item.value === group)?.statuses?.includes(order.status) ?? true;
}

export default function SellerOrdersPage() {
  return <SellerShell title="Orders" description="Keep every order moving, from payment to delivery."><Orders /></SellerShell>;
}
function Orders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState<OrderGroup>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  useEffect(() => { void allSellerOrders().then(setOrders).catch((value) => setError(value instanceof Error ? value.message : 'Could not load seller orders.')).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState label="Loading seller orders…" />;
  if (error) return <ErrorNotice message={error} />;
  const count = (value: OrderGroup) => orders.filter((order) => inGroup(order, value)).length;
  const visible = orders.filter((order) => inGroup(order, group) && order.orderNumber.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => sort === 'oldest' ? Date.parse(a.createdAt) - Date.parse(b.createdAt) : Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const attention = orders.filter((order) => order.status === 'DISPUTED' || inGroup(order, 'fulfill')).sort((a, b) => Number(b.status === 'DISPUTED') - Number(a.status === 'DISPUTED') || Date.parse(a.createdAt) - Date.parse(b.createdAt)).slice(0, 4);
  const reset = () => { setGroup('all'); setQuery(''); setSort('newest'); };
  return <div className="tn-catalog-workspace tn-fulfillment-workspace">
    <section aria-label="Order summary" className="tn-seller-metrics">
      <MetricCard label="All orders" value={orders.length} detail="Your store's orders" icon={<ShoppingBag />} editorial />
      <MetricCard label="To fulfill" value={count('fulfill')} detail="Paid or processing" icon={<Package />} tone="gold" editorial />
      <MetricCard label="In transit" value={count('transit')} detail="Shipped orders" icon={<Truck />} tone="teal" editorial />
      <MetricCard label="Active disputes" value={orders.filter((order) => order.status === 'DISPUTED').length} detail="Requires review" icon={<ShieldAlert />} tone="danger" editorial />
    </section>
    {!orders.length ? <EmptyState icon={PackageSearch} title="No seller orders yet" description="Your customers' orders will appear here as soon as they check out." action={<Button asChild variant="outline"><Link href="/seller/products">View your products <ArrowRight className="size-4" /></Link></Button>} /> : <>
      <div className="tn-fulfillment-grid">
        <Card className="tn-seller-panel tn-fulfillment-pulse">
          <div className="tn-seller-panel-heading"><div><p>FULFILLMENT PULSE</p><h3>Every order, accounted for.</h3><small>Follow your orders through payment, shipment and delivery.</small></div><ShieldCheck aria-hidden="true" className="size-5 text-[var(--tradenest-teal-ink)]" /></div>
          <div className="tn-fulfillment-stages">{groups.filter((item) => ['pending', 'fulfill', 'transit', 'finished'].includes(item.value)).sort((a,b) => ['pending','fulfill','transit','finished'].indexOf(a.value) - ['pending','fulfill','transit','finished'].indexOf(b.value)).map((item) => <button type="button" key={item.value} aria-pressed={group === item.value} onClick={() => { setGroup(item.value); setQuery(''); }} className="tn-fulfillment-stage"><strong>{count(item.value)}</strong><span>{item.label}</span></button>)}</div>
          <div className="tn-seller-protection"><ShieldCheck className="size-5 shrink-0" aria-hidden="true" /><div>Check the payment protection details for each order before fulfillment. <Link className="tn-seller-text-link" href="/seller/escrow">View escrow <ArrowRight className="size-3.5" /></Link></div></div>
        </Card>
        <Card className="tn-seller-panel"><div className="tn-seller-panel-heading"><div><p>ACTION CENTER</p><h3>Needs attention</h3><small>Disputes and orders awaiting fulfillment.</small></div></div>
          {attention.length ? attention.map((order) => <Link className="tn-seller-order-row" key={order.id} href={`/seller/orders/${order.id}`}><span><strong>{order.orderNumber}</strong><small>{order.status === 'DISPUTED' ? 'Disputed order' : 'Awaiting fulfillment'}</small></span><OrderBadge status={order.status} /><ChevronRight className="size-4 shrink-0" aria-hidden="true" /></Link>) : <p className="tn-seller-muted">You’re all caught up.</p>}
        </Card>
      </div>
      <Card className="tn-catalog-panel">
        <div className="tn-seller-panel-heading tn-fulfillment-directory-heading"><div><p>ORDER DIRECTORY</p><h3>All order records</h3><small>Open an order for its items, tracking and payment protection details.</small></div></div>
        <div className="tn-catalog-controls"><FilterTabs label="Order groups" options={groups.map((item) => ({ ...item, count: count(item.value) }))} value={group} onChange={setGroup} /></div>
        <div className="tn-catalog-controls tn-fulfillment-toolbar"><SearchField label="Search orders" placeholder="Search order number…" value={query} onChange={(event) => setQuery(event.target.value)} /><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-xs text-[var(--tradenest-text-secondary)]">Sort by <select className="tn-catalog-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label><Button type="button" variant="ghost" size="sm" onClick={reset}>Reset filters</Button></div></div>
        {visible.length ? <div className="tn-catalog-table-wrap" role="region" aria-label="Seller orders table" tabIndex={0}><table className="tn-catalog-table tn-fulfillment-table"><thead><tr><th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead><tbody>{visible.map((order) => <tr key={order.id}><td><Link href={`/seller/orders/${order.id}`} className="tn-catalog-product tn-fulfillment-order-link"><span className="tn-seller-row-icon"><ShoppingBag className="size-4" aria-hidden="true" /></span><strong>{order.orderNumber}</strong></Link></td><td>{new Date(order.createdAt).toLocaleString()}</td><td className="tn-catalog-price">{formatMoney(order.totalAmount, order.currency)}</td><td><OrderBadge status={order.status} /></td><td><Button asChild variant="ghost" size="sm"><Link href={`/seller/orders/${order.id}`} aria-label={`View order ${order.orderNumber}`}>View <ChevronRight className="size-4" /></Link></Button></td></tr>)}</tbody></table></div> : <div className="tn-catalog-empty"><PackageSearch aria-hidden="true" className="size-7" /><strong>No matching orders</strong><p>Try a different search or clear your filters.</p><Button variant="outline" onClick={reset}>Clear filters</Button></div>}
        <div className="tn-catalog-caption" aria-live="polite">Showing {visible.length} of {orders.length} orders</div>
      </Card>
    </>}
  </div>;
}
