'use client';

import Link from 'next/link';
import { ArrowLeft, MapPin, Package, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { OrderBadge } from '@/components/order-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiData, jsonData } from '@/lib/api-client';
import type { Escrow, Order, Shipment } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export function SellerOrderDetailClient() {
  const params = useParams<{ id: string }>(); const id = params.id || '';
  return <SellerShell title="Order detail" description="Manage shipment, tracking and payment protection for this order."><Detail key={id} id={id} /></SellerShell>;
}

function Detail({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null); const [escrow, setEscrow] = useState<Escrow | null>(null); const [shipment, setShipment] = useState<Shipment | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(null); try { const value = await apiData<Order>(`orders/${id}`); setOrder(value); void apiData<Escrow>(`orders/${id}/escrow`).then(setEscrow).catch(() => setEscrow(null)); void apiData<Shipment>(`orders/${id}/shipment`).then(setShipment).catch(() => setShipment(null)); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load seller order.'); } finally { setLoading(false); } }, [id]);
  useEffect(() => {
    let active = true;

    void apiData<Order>(`orders/${id}`)
      .then((value) => {
        if (!active) return;
        setOrder(value);
        setError(null);

        // An order can exist before escrow or shipment records are available.
        // Preserve independent, non-blocking lookups for these optional details.
        void apiData<Escrow>(`orders/${id}/escrow`)
          .then((result) => { if (active) setEscrow(result); })
          .catch(() => { if (active) setEscrow(null); });
        void apiData<Shipment>(`orders/${id}/shipment`)
          .then((result) => { if (active) setShipment(result); })
          .catch(() => { if (active) setShipment(null); });
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load seller order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);
  if (loading) return <LoadingState label="Loading order…" />;
  if (error && !order) return <ErrorNotice message={error} />;
  if (!order) return null;
  return <div className="tn-fulfillment-workspace">
    <Link href="/seller/orders" className="tn-seller-text-link w-fit"><ArrowLeft className="size-4" /> Back to seller orders</Link>
    <div className="tn-seller-greeting"><div><p className="tn-seller-kicker"><span /> ORDER DETAILS</p><h2>{order.orderNumber}</h2><p>Placed {new Date(order.createdAt).toLocaleString()}</p></div><OrderBadge status={order.status} /></div>
    {error ? <ErrorNotice message={error} /> : null}
    <div className="tn-fulfillment-detail-grid">
      <div className="grid min-w-0 gap-4">
        <Card className="tn-seller-panel">
          <div className="tn-seller-panel-heading"><div><p>FULFILLMENT</p><h3>Shipment & tracking</h3><small>Keep your customer informed as their order moves.</small></div><Truck className="size-5 text-[var(--tradenest-teal-ink)]" aria-hidden="true" /></div>
          {shipment ? <div className="tn-fulfillment-tracking"><div className="flex flex-wrap items-center gap-2"><PackageCheck className="size-5 text-[var(--tradenest-teal-ink)]" /><Badge tone="success">{shipment.status === 'DELIVERED' ? 'Delivered' : 'Shipped'}</Badge></div><dl className="tn-fulfillment-facts"><div><dt>Carrier</dt><dd>{shipment.carrier}</dd></div><div><dt>Tracking code</dt><dd>{shipment.trackingCode}</dd></div><div><dt>Shipped on</dt><dd>{new Date(shipment.shippedAt).toLocaleString()}</dd></div>{shipment.deliveredAt ? <div><dt>Delivered on</dt><dd>{new Date(shipment.deliveredAt).toLocaleString()}</dd></div> : null}</dl></div> : ['PAID', 'PROCESSING'].includes(order.status) ? <ShipmentForm orderId={order.id} onCreated={() => void load()} /> : <p className="tn-seller-muted">Shipment details are not available for this order yet.</p>}
        </Card>
        <Card className="tn-seller-panel"><div className="tn-seller-panel-heading"><div><p>ORDER CONTENTS</p><h3>Order items</h3><small>{order.items.length} item lines</small></div><Package className="size-5 text-[var(--tradenest-teal-ink)]" aria-hidden="true" /></div><div className="grid gap-1">{order.items.map((item) => <div key={item.id} className="tn-fulfillment-item"><span className="tn-seller-row-icon"><Package className="size-4" aria-hidden="true" /></span><div className="min-w-0 flex-1 break-words"><p className="font-medium text-[var(--tradenest-navy)]">{item.productName}</p><p className="tn-seller-muted">SKU {item.sku} · Qty {item.quantity}</p><p className="tn-seller-muted">{formatMoney(item.unitPrice, order.currency)} each</p></div><strong className="text-sm break-all">{formatMoney(item.totalPrice, order.currency)}</strong></div>)}</div></Card>
        <Card className="tn-seller-panel"><div className="tn-seller-panel-heading"><div><p>DELIVERY ADDRESS</p><h3>Ship to</h3></div><MapPin className="size-5 text-[var(--tradenest-teal-ink)]" aria-hidden="true" /></div><p className="text-sm leading-6 break-words text-[var(--tradenest-text-secondary)]"><strong className="text-[var(--tradenest-navy)]">{order.shippingAddress.recipient}</strong><br />{order.shippingAddress.line1}{order.shippingAddress.line2 ? <><br />{order.shippingAddress.line2}</> : null}<br />{order.shippingAddress.city}{order.shippingAddress.region ? `, ${order.shippingAddress.region}` : ''} {order.shippingAddress.postalCode || ''}<br />{order.shippingAddress.country}</p></Card>
      </div>
      <aside className="grid min-w-0 gap-4 self-start">
        <Card className="tn-seller-panel"><div className="tn-seller-panel-heading"><div><p>ORDER SUMMARY</p><h3>Order total</h3></div></div><dl className="tn-fulfillment-facts tn-fulfillment-totals"><div><dt>Subtotal</dt><dd>{formatMoney(order.subtotal, order.currency)}</dd></div><div><dt>Shipping</dt><dd>{formatMoney(order.shippingAmount, order.currency)}</dd></div><div><dt>Discount</dt><dd>{formatMoney(order.discountAmount, order.currency)}</dd></div><div className="tn-fulfillment-total"><dt>Total</dt><dd>{formatMoney(order.totalAmount, order.currency)}</dd></div></dl><p className="tn-seller-muted mt-3">Final amount recorded at checkout.</p></Card>
        <Card className="tn-seller-panel tn-fulfillment-escrow"><div className="tn-seller-panel-heading"><div><p>PAYMENT PROTECTION</p><h3>Escrow</h3></div><ShieldCheck className="size-5 text-[var(--tradenest-gold-ink)]" aria-hidden="true" /></div>{escrow ? <><div className="flex flex-wrap items-center justify-between gap-3"><Badge tone={escrow.status === 'RELEASED' ? 'success' : escrow.status === 'REFUNDED' ? 'danger' : 'escrow'}>{escrow.status.replaceAll('_', ' ')}</Badge><strong className="break-all text-lg text-[var(--tradenest-navy)]">{formatMoney(escrow.amount, order.currency)}</strong></div><p className="tn-seller-muted mt-3">Funds are released or refunded only after the required transaction checks. Shipment alone does not release funds.</p></> : <p className="tn-seller-muted">No escrow details are available for this order yet.</p>}<Link className="tn-seller-text-link mt-4" href="/seller/escrow">View escrow workspace</Link></Card>
        {order.status === 'DISPUTED' ? <Button variant="outline" className="w-full" asChild><Link href="/seller/disputes">Open disputes workspace</Link></Button> : null}
      </aside>
    </div>
  </div>;
}

function ShipmentForm({ orderId, onCreated }: { orderId: string; onCreated: () => void }) {
  const [carrier, setCarrier] = useState(''); const [trackingCode, setTrackingCode] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); try { await jsonData<Shipment>(`orders/${orderId}/shipment`, 'POST', { carrier, trackingCode }); onCreated(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not create shipment.'); } finally { setBusy(false); } }
  return <form onSubmit={submit} className="tn-fulfillment-form"><p className="tn-seller-muted">Enter the carrier and tracking code when your package is ready to ship.</p><div className="tn-fulfillment-fields"><label className="grid min-w-0 gap-1.5 text-sm font-medium">Carrier<Input value={carrier} onChange={(event) => setCarrier(event.target.value)} required /></label><label className="grid min-w-0 gap-1.5 text-sm font-medium">Tracking code<Input value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} required /></label></div>{error ? <ErrorNotice message={error} /> : null}<div className="flex justify-end"><Button type="submit" className="tn-catalog-primary" disabled={busy}><Truck className="size-4" />{busy ? 'Creating…' : 'Create shipment'}</Button></div></form>;
}
