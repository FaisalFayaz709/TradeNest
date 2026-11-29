'use client';

import Link from 'next/link';
import { FinanceNavigation } from '@/components/seller/finance-navigation';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { downloadCatalogCsv } from '@/components/seller/catalog-presentation';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Download, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { apiData } from '@/lib/api-client';
import type { Escrow, OrderSummary } from '@/lib/api-types';
import { allSellerOrders } from '@/lib/seller-data';
import { formatMoney } from '@/lib/money';

type EscrowRow = { order: OrderSummary; escrow: Escrow | null };
export default function SellerEscrowPage() { return <SellerShell title="Escrow" description="Follow protected funds from verified payment to release."><EscrowList /></SellerShell>; }
function EscrowList() {
  const [rows, setRows] = useState<EscrowRow[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('ALL'); const [query, setQuery] = useState('');
  useEffect(() => { void (async () => { try { const orders = await allSellerOrders(); const values = await Promise.all(orders.slice(0, 100).map(async (order) => ({ order, escrow: await apiData<Escrow>(`orders/${order.id}/escrow`).catch(() => null) }))); setRows(values); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load escrow records.'); } finally { setLoading(false); } })(); }, []);
  if (loading) return <LoadingState label="Loading escrow visibility…" />; if (error) return <ErrorNotice message={error} />;
  const withEscrow = rows.flatMap(({ order, escrow }) => escrow ? [{ order, escrow }] : []);
  const options = ['ALL', 'PENDING', 'HELD', 'SELLER_SHIPPED', 'BUYER_CONFIRMED', 'RELEASED', 'DISPUTED', 'UNDER_REVIEW', 'REFUNDED'].map((value) => ({ value, label: value === 'ALL' ? 'All transactions' : value.replaceAll('_', ' '), count: value === 'ALL' ? withEscrow.length : withEscrow.filter(({ escrow }) => escrow.status === value).length }));
  const visible = withEscrow.filter(({ order, escrow }) => (filter === 'ALL' || filter === escrow.status) && `${order.orderNumber} ${escrow.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="tn-studio-tools"><FinanceNavigation active="escrow" /><div className="tn-tools-note gold"><ShieldCheck className="size-5 shrink-0" /><div><strong>Funds move only after eligible completion.</strong><p>Open disputes pause release. This directory shows available escrow records from up to 100 seller orders; unavailable records are omitted.</p></div></div>
    <Card className="tn-catalog-panel"><div className="tn-catalog-controls"><div className="tn-seller-panel-heading mb-0"><div><p>PROTECTED TRANSACTIONS</p><h3>Escrow directory</h3></div></div><Button variant="outline" size="sm" onClick={() => downloadCatalogCsv('tradenest-seller-escrow.csv', ['Escrow ID', 'Order', 'Status', 'Amount', 'Currency'], visible.map(({ order, escrow }) => [escrow.id, order.orderNumber, escrow.status, escrow.amount, order.currency]))}><Download className="size-4" />Export displayed records</Button></div>
    <div className="tn-catalog-controls pt-0"><FilterTabs label="Escrow status" options={options} value={filter} onChange={setFilter} /><SearchField label="Search escrow transactions" placeholder="Search order or escrow ID" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
    <div className="tn-catalog-table-wrap"><table className="tn-catalog-table"><thead><tr><th>Order</th><th>Escrow status</th><th>Amount</th><th>Details</th></tr></thead><tbody>{visible.map(({ order, escrow }) => <tr key={escrow.id}><td><div className="flex items-center gap-3"><span className="tn-seller-row-icon gold"><ShieldCheck /></span><div><strong>{order.orderNumber}</strong><p className="tn-seller-muted">{order.status.replaceAll('_', ' ')}</p></div></div></td><td><Badge tone={escrow.status === 'RELEASED' ? 'success' : escrow.status === 'REFUNDED' ? 'danger' : 'escrow'}>{escrow.status.replaceAll('_', ' ')}</Badge></td><td className="tn-catalog-price">{formatMoney(escrow.amount, order.currency)}</td><td><Link href={`/seller/orders/${order.id}`} className="tn-seller-text-link">View order <ChevronRight className="size-4" /></Link></td></tr>)}</tbody></table></div>
    {!visible.length && <div className="tn-catalog-empty"><ShieldCheck className="size-7" /><strong>{withEscrow.length ? 'No matching transactions' : 'No escrow records available'}</strong><p>{withEscrow.length ? 'Try another status or search.' : 'Escrow is created after verified payment success.'}</p></div>}<div className="tn-catalog-caption">{visible.length} of {withEscrow.length} loaded escrow records</div></Card></div>;
}
