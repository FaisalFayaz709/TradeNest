'use client';

import Link from 'next/link';
import { Activity, ArrowRight, Boxes, ChevronRight, CreditCard, Download, Gavel, PackageSearch, ShieldCheck, ShoppingBag, Store, Users, WalletCards } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { OrderBadge } from '@/components/order-badge';
import { Button } from '@/components/ui/button';
import { apiCollection, apiData, type ApiCollection } from '@/lib/api-client';
import type { AdminDashboard, Escrow, OrderSummary, Payment } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';
import './admin-overview.css';

type Detail<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; collection: ApiCollection<T> };
const number = (value: number) => value.toLocaleString('en-US');
const readable = (status: string) => status.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
const escrowColors: Record<string, string> = { RELEASED: '#158679', HELD: '#D6A84B', DISPUTED: '#BD6262', REFUNDED: '#8CA0B2', SELLER_SHIPPED: '#7FA5C2', BUYER_CONFIRMED: '#69A89D', UNDER_REVIEW: '#A77725', PENDING: '#CBD5E1' };

function countStatuses(rows: { status: string }[]) {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function SectionHead({ kicker, title, subtitle, href, linkLabel }: { kicker: string; title: string; subtitle?: string; href?: string; linkLabel?: string }) {
  return <div className="ao-section-head"><div><span className="ao-kicker">{kicker}</span><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{href && <Link className="ao-link" href={href}>{linkLabel ?? 'View all'} <ArrowRight size={14} /></Link>}</div>;
}

function Metric({ label, value, detail, icon, tone, href }: { label: string; value: number; detail: string; icon: ReactNode; tone: string; href: string }) {
  return <Link href={href} className="ao-metric"><div className="ao-metric-top"><span>{label}</span><span className={`ao-icon ${tone}`} aria-hidden="true">{icon}</span></div><strong>{number(value)}</strong><div className="ao-metric-bottom"><span>{detail}</span><ChevronRight size={14} aria-hidden="true" /></div></Link>;
}

function Coverage({ collection }: { collection: ApiCollection<{ status: string }> }) {
  return <p className="ao-coverage">Showing {number(collection.data.length)} of {number(collection.meta.total)} records in the first page. This is not a historical series.</p>;
}

function DetailPanel<T>({ detail, children }: { detail: Detail<T>; children: (collection: ApiCollection<T>) => ReactNode }) {
  if (detail.state === 'loading') return <p role="status" className="ao-coverage">Loading records…</p>;
  if (detail.state === 'error') return <p role="alert" className="ao-coverage">Could not load this section. Open its dedicated page to try again.</p>;
  return children(detail.collection);
}

function exportOverview(data: AdminDashboard) {
  const rows = [['Metric', 'Count'], ['Users', data.counts.users], ['Sellers', data.counts.sellers], ['Products', data.counts.products], ['Orders', data.counts.orders], ['Payments', data.counts.payments], ['Escrows', data.counts.escrows], ['Disputes', data.counts.disputes], ['Open disputes', data.openDisputes], ['Recent fraud alerts (up to 100)', data.counts.recentFraudAlerts], ['High-risk alerts among recent records', data.recentHighRiskAlerts]];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'tradenest-admin-overview.csv'; document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Detail<OrderSummary>>({ state: 'loading' });
  const [escrows, setEscrows] = useState<Detail<Escrow>>({ state: 'loading' });
  const [payments, setPayments] = useState<Detail<Payment>>({ state: 'loading' });
  const [filter, setFilter] = useState('ALL');
  useEffect(() => {
    let active = true;
    void apiData<AdminDashboard>('admin/dashboard').then((value) => { if (active) setData(value); }).catch((value) => { if (active) setError(value instanceof Error ? value.message : 'Could not load admin overview.'); });
    void apiCollection<OrderSummary>('admin/orders?page=1&limit=100').then((collection) => { if (active) setOrders({ state: 'ready', collection }); }).catch(() => { if (active) setOrders({ state: 'error' }); });
    void apiCollection<Escrow>('admin/escrows?page=1&limit=100').then((collection) => { if (active) setEscrows({ state: 'ready', collection }); }).catch(() => { if (active) setEscrows({ state: 'error' }); });
    void apiCollection<Payment>('admin/payments?page=1&limit=100').then((collection) => { if (active) setPayments({ state: 'ready', collection }); }).catch(() => { if (active) setPayments({ state: 'error' }); });
    return () => { active = false; };
  }, []);
  return <AdminShell title="Marketplace overview" description="Monitor marketplace performance, protected payments and priority reviews." action={data ? <Button type="button" onClick={() => exportOverview(data)}><Download className="size-4" /> Export snapshot</Button> : undefined}>
    {error ? <ErrorNotice message={error} /> : !data ? <LoadingState label="Loading admin overview…" /> : <div className="ao-page">
      <section className="ao-hero" aria-label="Marketplace trust and operations">
        <div className="ao-hero-copy"><div className="ao-hero-kicker"><ShieldCheck size={15} /> TRADENEST TRUST CENTER</div><h2>Growth with <em>confidence.</em></h2><p>Monitor transactions, protect buyers and sellers, and stay informed about marketplace risk.</p><Link className="ao-hero-link" href="/admin/payments">Explore protected payments <ArrowRight size={15} /></Link></div>
        <div className="ao-hero-side"><div className="ao-hero-side-label">OPERATIONS SNAPSHOT <span>LIVE DATA</span></div><div className="ao-hero-figures"><div><small>Escrow records</small><strong>{number(data.counts.escrows)}</strong><span><ShieldCheck size={13} /> All statuses</span></div><div><small>Open disputes</small><strong>{number(data.openDisputes)}</strong><span><Activity size={13} /> Require review</span></div></div></div><div className="ao-hero-orbit" aria-hidden="true" />
      </section>
      <section className="ao-metrics" aria-label="Marketplace counts">
        <Metric label="Orders placed" value={data.counts.orders} detail="All marketplace orders" icon={<ShoppingBag size={19} />} tone="blue" href="/admin/orders" />
        <Metric label="Registered users" value={data.counts.users} detail="All account roles" icon={<Users size={19} />} tone="sage" href="/admin/users" />
        <Metric label="Seller profiles" value={data.counts.sellers} detail="All seller statuses" icon={<Store size={19} />} tone="gold" href="/admin/sellers" />
        <Metric label="Product listings" value={data.counts.products} detail="All product statuses" icon={<PackageSearch size={19} />} tone="teal" href="/admin/products" />
      </section>
      <div className="ao-grid">
        <section className="ao-card"><SectionHead kicker="MARKETPLACE PERFORMANCE" title="Order status breakdown" subtitle="Order counts in the first page of records" href="/admin/reports" linkLabel="Reports" />
          <DetailPanel detail={orders}>{(collection) => <><div className="ao-chart-summary"><strong>{number(data.counts.orders)}</strong><span>Total marketplace orders</span></div>{collection.data.length ? <div className="ao-status-bars">{countStatuses(collection.data).map(([status, count]) => <div key={status}><div><span>{readable(status)}</span><strong>{number(count)}</strong></div><div className="ao-bar-track"><span style={{ width: `${count / collection.data.length * 100}%` }} /></div></div>)}</div> : <p className="ao-coverage">No orders yet.</p>}<Coverage collection={collection} /></>}</DetailPanel>
        </section>
        <section className="ao-card"><SectionHead kicker="ESCROW PROTECTION" title="Escrow status" subtitle="Record counts, not monetary balances" href="/admin/escrow" />
          <DetailPanel detail={escrows}>{(collection) => { const counts = countStatuses(collection.data); let offset = 0; const stops = counts.map(([status, count]) => { const start = offset; offset += count / collection.data.length * 100; return `${escrowColors[status] ?? '#CBD5E1'} ${start}% ${offset}%`; }); return <><div className="ao-ring" role="img" aria-label={`Escrow records in loaded page: ${counts.map(([status, count]) => `${readable(status)} ${count}`).join(', ') || 'none'}`} style={{ background: stops.length ? `conic-gradient(${stops.join(',')})` : '#E9EEF2' }}><div><strong>{number(collection.data.length)}</strong><small>Loaded records</small></div></div><div className="ao-balance-list">{counts.map(([status, count]) => <div key={status}><span><i style={{ background: escrowColors[status] ?? '#CBD5E1' }} />{readable(status)}</span><strong>{number(count)}</strong></div>)}</div><Coverage collection={collection} /></>; }}</DetailPanel>
          <div className="ao-protection"><ShieldCheck size={16} /><span>Funds are released or refunded only through eligible financial workflows.</span></div>
        </section>
        <section className="ao-card ao-activity"><SectionHead kicker="PAYMENT ACTIVITY" title="Recent transactions" subtitle="Provider payment records" href="/admin/payments" />
          <DetailPanel detail={payments}>{(collection) => { const visible = collection.data.filter((row) => filter === 'ALL' || row.status === filter).slice(0, 8); return <><div className="ao-table-toolbar"><span>{number(data.counts.payments)} payment records overall</span><label className="ao-filter">Status <select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">All payments</option><option value="SUCCEEDED">Succeeded</option><option value="PENDING">Pending</option><option value="FAILED">Failed</option></select></label></div><div className="ao-table-scroll"><table><thead><tr><th scope="col">Payment</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Order</th></tr></thead><tbody>{visible.map((row) => <tr key={row.id}><td><strong title={row.id}>{row.id.slice(0, 8)}…</strong><small>{new Date(row.createdAt).toLocaleDateString()} · {row.provider}</small></td><td>{formatMoney(row.amount, row.currency)}</td><td><span className={`ao-status ${row.status.toLowerCase()}`}><i />{readable(row.status)}</span></td><td><Link className="ao-link" href={`/admin/orders/${row.orderId}`} aria-label={`View order for payment ${row.id}`}>View <ChevronRight size={14} /></Link></td></tr>)}</tbody></table></div>{!visible.length && <p className="ao-table-foot">No matching payments in the loaded records.</p>}<p className="ao-table-foot">Showing up to 8 matches from {number(collection.data.length)} loaded payment records.</p></>; }}</DetailPanel>
        </section>
        <section className="ao-card"><SectionHead kicker="PRIORITY QUEUE" title="Needs attention" subtitle="Review marketplace exceptions" />
          <div className="ao-queue-list"><Link href="/admin/fraud-alerts" className="ao-queue-item"><span className="ao-icon red"><Activity size={18} /></span><span className="ao-queue-copy"><strong>High-risk alerts</strong><span>Among up to 100 recent assessments</span></span><strong>{number(data.recentHighRiskAlerts)}</strong><ChevronRight size={15} /></Link><Link href="/admin/disputes" className="ao-queue-item"><span className="ao-icon gold"><Gavel size={18} /></span><span className="ao-queue-copy"><strong>Open disputes</strong><span>Cases awaiting resolution</span></span><strong>{number(data.openDisputes)}</strong><ChevronRight size={15} /></Link></div><div className="ao-queue-note"><ShieldCheck size={16} /><span>Risk signals are review prompts, not findings of wrongdoing.</span></div>
          <div className="ao-recent-orders"><SectionHead kicker="ORDER ACTIVITY" title="Recent orders" href="/admin/orders" /><DetailPanel detail={orders}>{(collection) => collection.data.length ? <div className="ao-queue-list">{collection.data.slice(0, 3).map((row) => <Link key={row.id} href={`/admin/orders/${row.id}`} className="ao-queue-item"><span className="ao-queue-copy"><strong>{row.orderNumber}</strong><span>{formatMoney(row.totalAmount, row.currency)}</span></span><OrderBadge status={row.status} /><ChevronRight size={14} /></Link>)}</div> : <p className="ao-coverage">No orders yet.</p>}</DetailPanel></div>
        </section>
      </div>
      <section className="ao-card ao-shortcuts"><SectionHead kicker="QUICK ACCESS" title="Operations at a glance" /><div className="ao-shortcut-grid">{[{ label: 'Payments', detail: `${number(data.counts.payments)} records`, href: '/admin/payments', icon: <CreditCard size={18} /> }, { label: 'Escrow', detail: `${number(data.counts.escrows)} records`, href: '/admin/escrow', icon: <WalletCards size={18} /> }, { label: 'Disputes', detail: `${number(data.counts.disputes)} cases`, href: '/admin/disputes', icon: <Gavel size={18} /> }, { label: 'Reports', detail: 'Operational snapshot', href: '/admin/reports', icon: <Boxes size={18} /> }].map((item) => <Link key={item.href} href={item.href}><span className="ao-icon teal">{item.icon}</span><span><strong>{item.label}</strong><small>{item.detail}</small></span><ChevronRight size={14} /></Link>)}</div></section>
      <p className="ao-footer"><ShieldCheck size={14} /> Read-only overview · Payment and escrow actions remain governed by the existing backend.</p>
    </div>}
  </AdminShell>;
}
