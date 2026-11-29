'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, CreditCard, Package, ShoppingBag, Truck, ShieldAlert } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { OperationsDirectory, OperationsHero, OperationBreakdown, OperationIdentity } from '@/components/admin/operations-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { OrderBadge } from '@/components/order-badge';
import { MetricCard } from '@/components/workspace-primitives';
import { apiCollection } from '@/lib/api-client';
import type { OrderSummary, OrderStatus } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

const statuses: OrderStatus[] = ['PENDING_PAYMENT','PAID','PROCESSING','SHIPPED','DELIVERED','COMPLETED','CANCELLED','DISPUTED','REFUNDED'];
const fulfillment = (o: OrderSummary) => ['PAID','PROCESSING'].includes(o.status);
const exceptions = (o: OrderSummary) => ['DISPUTED','CANCELLED','REFUNDED'].includes(o.status);
const label = (s: string) => s.replaceAll('_',' ');
export default function AdminOrdersPage() {
  const [rows,setRows] = useState<OrderSummary[] | null>(null);
  const [total,setTotal] = useState(0);
  const [error,setError] = useState<string | null>(null);
  useEffect(() => { void apiCollection<OrderSummary>('admin/orders?page=1&limit=100').then(r => {setRows(r.data);setTotal(r.meta.total);}).catch(v => setError(v instanceof Error ? v.message : 'Could not load orders.')); },[]);
  const count = (status: OrderStatus) => rows?.filter(o => o.status === status).length ?? 0;
  const disputes = rows?.filter(o => o.status === 'DISPUTED') ?? [];
  return <AdminShell title="Orders" description="Follow every purchase from checkout to delivery, with confidence.">{error ? <ErrorNotice message={error}/> : !rows ? <LoadingState label="Loading orders…"/> : <div className="tn-op-page">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><MetricCard label="All orders" value={total} icon={<ShoppingBag/>} detail="Marketplace total" editorial/><MetricCard label="To fulfill" value={rows.filter(fulfillment).length} icon={<Package/>} tone="gold" detail="Loaded paid / processing" editorial/><MetricCard label="In transit" value={count('SHIPPED')} icon={<Truck/>} tone="teal" detail="Loaded shipped orders" editorial/><MetricCard label="Disputed" value={disputes.length} icon={<ShieldAlert/>} tone="danger" detail="Loaded disputed orders" editorial/></div>
    <OperationsHero kicker="FULFILLMENT PULSE" title="Every order," accent="accounted for." description={`Status breakdown for ${rows.length} of ${total} marketplace orders.`} aside={<><p>Review disputed orders and their authoritative status.</p>{disputes.slice(0,4).map(o => <Link href={`/admin/orders/${o.id}`} key={o.id}><span>{o.orderNumber}</span><OrderBadge status={o.status}/><ArrowRight size={14}/></Link>)}{!disputes.length && <p className="mt-4">No disputed orders in the loaded records.</p>}<Link href="/admin/disputes">Go to dispute center <ArrowRight size={14}/></Link></>}><OperationBreakdown rows={statuses.map(status => ({label:label(status),count:count(status)}))}/></OperationsHero>
    <OperationsDirectory title="All order records" noun="orders" rows={rows} id={o=>o.id} name={o=>o.orderNumber} searchText={o=>[o.id,o.orderNumber,o.buyerId,o.status,o.currency].join(' ')} date={o=>o.createdAt} href={o=>`/admin/orders/${o.id}`} filters={[{value:'fulfill',label:'To fulfill',matches:fulfillment},{value:'exceptions',label:'Exceptions',matches:exceptions},...statuses.map(status=>({value:status,label:label(status),matches:(o:OrderSummary)=>o.status===status}))]} columns={[{label:'Order',render:o=><OperationIdentity title={o.orderNumber} subtitle={new Date(o.createdAt).toLocaleString()} icon={<ShoppingBag/>}/>},{label:'Buyer ID',render:o=><span title={o.buyerId} className="font-mono text-xs">{o.buyerId.slice(0,12)}…</span>},{label:'Total',render:o=><strong>{formatMoney(o.totalAmount,o.currency)}</strong>},{label:'Order status',render:o=><OrderBadge status={o.status}/>},{label:'Payment recorded',render:o=>o.paidAt ? new Date(o.paidAt).toLocaleString() : <span className="inline-flex items-center gap-1"><CreditCard size={14}/> No paid date</span>}]} filename="tradenest-admin-orders.csv" csv={{headings:['Order ID','Order number','Buyer ID','Created','Order status','Total','Currency','Paid at'],row:o=>[o.id,o.orderNumber,o.buyerId,o.createdAt,o.status,o.totalAmount,o.currency,o.paidAt??'']}}/>
    <p className="text-xs text-[var(--tradenest-text-secondary)]">Showing {rows.length} of {total} orders (up to 100). Filters and exports apply to these records. Payment and escrow states are inspected separately.</p>
  </div>}</AdminShell>;
}
