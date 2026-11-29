'use client';

import Link from 'next/link';
import { useEffect,useState } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Calendar, Package, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { OperationFacts, OperationIdentity } from '@/components/admin/operations-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { OrderBadge } from '@/components/order-badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { apiData } from '@/lib/api-client';
import type { Order } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function AdminOrderDetailPage() {
  const {id}=useParams<{id:string}>();
  const [o,setO]=useState<Order|null>(null);
  const [error,setError]=useState<string|null>(null);
  useEffect(()=>{if(id)void apiData<Order>(`orders/${id}`).then(setO).catch(v=>setError(v instanceof Error?v.message:'Could not load order.'))},[id]);
  return <AdminShell title="Order detail" description="Inspect the recorded order, purchased items and financial references." action={<Button variant="outline" asChild><Link href="/admin/orders"><ArrowLeft size={16}/> All orders</Link></Button>}>
    {error?<ErrorNotice message={error}/>:!o?<LoadingState label="Loading order…"/>:<div className="tn-op-page">
      <section className="tn-op-hero"><p className="tn-op-kicker"><ShieldCheck size={16}/> ORDER SNAPSHOT</p><div className="flex flex-wrap items-center justify-between gap-3"><h2>{o.orderNumber}</h2><OrderBadge status={o.status}/></div><p className="break-all">{o.id}</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{label:'Subtotal',amount:o.subtotal},{label:'Shipping',amount:o.shippingAmount},{label:'Discount',amount:o.discountAmount},{label:'Total',amount:o.totalAmount}].map(s=><div key={s.label} className="min-w-0 rounded-xl border border-white/20 p-3"><p className="text-xs text-white/80">{s.label}</p><p className="mt-2 break-words text-lg font-semibold text-white">{formatMoney(s.amount,o.currency)}</p></div>)}</div></section>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"><Card className="min-w-0 p-5"><p className="tn-op-label">PURCHASE SNAPSHOT</p><h2 className="my-2 text-xl font-semibold">Purchased items</h2><div className="grid gap-3">{o.items.map(i=><article key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><OperationIdentity title={i.productName} subtitle={`${i.quantity} × ${formatMoney(i.unitPrice,o.currency)} · SKU ${i.sku}`} icon={<Package/>}/><strong>{formatMoney(i.totalPrice,o.currency)}</strong><p className="w-full break-all text-xs text-[var(--tradenest-text-secondary)]">Seller ID: {i.sellerId}</p></article>)}</div></Card><Card className="min-w-0 p-5"><p className="tn-op-label"><Calendar size={15}/> RECORDED MILESTONES</p><h2 className="my-2 text-xl font-semibold">Order history</h2><div className="tn-op-ledger">{[{label:'Order placed',date:o.createdAt},{label:'Payment recorded',date:o.paidAt},{label:'Completed',date:o.completedAt},{label:'Cancelled',date:o.cancelledAt},{label:'Last update',date:o.updatedAt}].map(item=><article key={item.label}><strong>{item.label}</strong><small>{item.date?new Date(item.date).toLocaleString():'Not recorded'}</small></article>)}</div><p className="mt-3 text-xs text-[var(--tradenest-text-secondary)]">These are stored timestamps, not inferred fulfillment or payment events.</p></Card></div>
      <div className="grid gap-4 lg:grid-cols-2"><Card className="min-w-0 p-5"><p className="tn-op-label"><Truck size={15}/> DELIVERY INFORMATION</p><h2 className="my-2 text-xl font-semibold">Order participants & destination</h2><OperationFacts facts={[{label:'Buyer ID',value:o.buyerId},{label:'Recipient',value:o.shippingAddress.recipient},{label:'Address',value:[o.shippingAddress.line1,o.shippingAddress.line2,o.shippingAddress.city,o.shippingAddress.region,o.shippingAddress.postalCode,o.shippingAddress.country].filter(Boolean).join(', ')},{label:'Phone',value:o.shippingAddress.phone??'—'}]}/></Card><Card className="min-w-0 p-5"><p className="tn-op-label"><Wallet size={15}/> FINANCIAL OVERSIGHT</p><h2 className="my-2 text-xl font-semibold">Payment & escrow</h2><p className="text-sm text-[var(--tradenest-text-secondary)]">Order, payment and escrow are independent records. Inspect payment and escrow states in their respective directories.</p><div className="mt-4 flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/admin/payments">Payments <ArrowRight size={15}/></Link></Button><Button asChild variant="outline"><Link href="/admin/escrow">Escrow & ledger <ArrowRight size={15}/></Link></Button><Button asChild variant="outline"><Link href="/admin/disputes">Disputes <ArrowRight size={15}/></Link></Button></div></Card></div>
    </div>}
  </AdminShell>;
}
