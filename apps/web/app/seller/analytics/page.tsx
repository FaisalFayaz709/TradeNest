'use client';

import { Boxes, ShoppingCart, TrendingUp, Wallet, Download, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import Link from 'next/link';
import { MetricCard } from '@/components/workspace-primitives';
import { downloadCatalogCsv } from '@/components/seller/catalog-presentation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { apiData } from '@/lib/api-client';
import type { SellerAnalytics } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function SellerAnalyticsPage() { return <SellerShell title="Analytics" description="Understand what’s selling and where your next opportunity is."><Analytics /></SellerShell>; }
function Analytics() {
  const [data, setData] = useState<SellerAnalytics | null>(null); const [error, setError] = useState<string | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void apiData<SellerAnalytics>('seller/analytics/overview').then(setData).catch((value) => setError(value instanceof Error ? value.message : 'Could not load analytics.')).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState label="Calculating seller analytics…" />; if (error) return <ErrorNotice message={error} />; if (!data) return null;
  const kpis = data.kpis;
  const maxUnits = Math.max(1, ...data.topProducts.map((product) => product.unitsSold));
  const orderTotal = data.orderStatusDistribution.reduce((sum, row) => sum + row.count, 0);
  function exportReport() {
    if (!data) return;
    downloadCatalogCsv('tradenest-seller-analytics.csv', ['Metric', 'Value', 'Currency'], [
      ['Generated at', data.generatedAt, ''], ['Orders', data.kpis.orderCount, ''], ['Units sold', data.kpis.productsSold, ''], ['Conversion rate (%)', data.kpis.conversionRatePercent ?? 'Unavailable', ''],
      ...data.kpis.revenueByCurrency.map((row) => ['Revenue', row.amount, row.currency]),
      ...data.kpis.averageOrderValueByCurrency.map((row) => ['Average order value', row.amount, row.currency]),
      ...data.orderStatusDistribution.map((row) => [`Orders: ${row.status}`, row.count, '']),
    ]);
  }
  return <div className="tn-studio-tools">
    <div className="tn-tools-toolbar"><p>Store performance · Current available data</p><Button variant="outline" size="sm" onClick={exportReport}><Download className="size-4" />Export summary</Button></div>
    <div className="tn-seller-metrics">
      <MetricCard editorial label="Recognized revenue" value={kpis.revenueByCurrency.length ? kpis.revenueByCurrency.map((row) => <span key={row.currency} className="block">{formatMoney(row.amount, row.currency)}</span>) : '—'} icon={<Wallet />} tone="teal" detail="Completed revenue by currency" />
      <MetricCard editorial label="Orders" value={kpis.orderCount} icon={<ShoppingCart />} tone="gold" detail="All recorded orders" />
      <MetricCard editorial label="Average order value" value={kpis.averageOrderValueByCurrency.length ? kpis.averageOrderValueByCurrency.map((row) => <span key={row.currency} className="block">{formatMoney(row.amount, row.currency)}</span>) : '—'} icon={<Boxes />} detail="By currency" />
      <MetricCard editorial label="Conversion rate" value={kpis.conversionRatePercent == null ? '—' : `${kpis.conversionRatePercent.toFixed(2)}%`} icon={<TrendingUp />} tone="success" detail={kpis.conversionRatePercent == null ? 'No view baseline yet' : `${kpis.productsSold} units sold`} />
    </div>
    <div className="tn-tools-grid">
      <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>ORDER HEALTH</p><h3>Fulfillment snapshot</h3><small>Order counts by current status.</small></div><Link href="/seller/orders" className="tn-seller-text-link">View orders</Link></div>
        {data.orderStatusDistribution.map((row) => <div key={row.status} className="tn-tools-rank"><div className="flex justify-between gap-2"><Badge tone={row.status === 'COMPLETED' ? 'success' : row.status === 'DISPUTED' || row.status === 'REFUNDED' ? 'danger' : 'neutral'}>{row.status.replaceAll('_', ' ')}</Badge><strong>{row.count}</strong></div><div className="tn-tools-track"><span style={{ width: `${orderTotal ? row.count / orderTotal * 100 : 0}%` }} /></div></div>)}
        {!data.orderStatusDistribution.length && <p className="tn-seller-muted">No seller orders yet.</p>}
      </Card>
      <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>PRODUCT PERFORMANCE</p><h3>Best sellers</h3><small>Units sold and recognized revenue.</small></div><Link href="/seller/products" className="tn-seller-text-link">View catalog</Link></div>
        {data.topProducts.map((product, index) => <div key={product.productId} className="tn-tools-rank flex gap-3"><span className="tn-tools-rank-number">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><div><strong className="break-words">{product.productName}</strong><p className="tn-seller-muted">SKU {product.sku}</p></div><strong>{product.unitsSold} sold</strong></div><div className="tn-tools-track"><span style={{ width: `${product.unitsSold / maxUnits * 100}%` }} /></div><div className="mt-2 flex flex-wrap gap-2">{product.revenueByCurrency.map((row) => <Badge key={row.currency}>{formatMoney(row.amount, row.currency)}</Badge>)}</div></div></div>)}
        {!data.topProducts.length && <p className="tn-seller-muted">No sales-ranked products yet.</p>}
      </Card>
      <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>INVENTORY HEALTH</p><h3>Stock to watch</h3><small>Configured low-stock threshold: {data.lowStockThreshold}</small></div><Link href="/seller/inventory" className="tn-seller-text-link">Inventory</Link></div>
        {data.lowStockProducts.map((product) => <div key={product.productId} className="tn-seller-row"><span className="tn-seller-row-icon gold"><TriangleAlert /></span><span><strong>{product.productName}</strong><small>SKU {product.sku} · {product.reservedQuantity} reserved</small></span><b>{product.availableQuantity} available</b></div>)}
        {!data.lowStockProducts.length && <p className="tn-seller-muted">No products under the configured low-stock threshold.</p>}
      </Card>
      <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>PROTECTED TRANSACTIONS</p><h3>Escrow by status</h3></div><Link href="/seller/escrow" className="tn-seller-text-link">View escrow</Link></div><div className="grid gap-2">{data.escrowByStatus.map((row) => <div key={`${row.status}-${row.currency}`} className="tn-tools-balance"><div><Badge tone={row.status === 'RELEASED' ? 'success' : row.status === 'REFUNDED' ? 'danger' : 'escrow'}>{row.status.replaceAll('_', ' ')}</Badge><p className="tn-seller-muted">{row.count} records</p></div><strong>{formatMoney(row.amount, row.currency)}</strong></div>)}{!data.escrowByStatus.length && <p className="tn-seller-muted">No escrow records yet.</p>}</div></Card>
    </div>
    <div className="tn-tools-note"><TrendingUp className="size-5 shrink-0" /><div><strong>A clearer picture of your store.</strong><p>Review the products and inventory that need your attention. Historical trends are not available in this summary.</p></div></div>
    <p className="tn-seller-muted">Generated {new Date(data.generatedAt).toLocaleString()}.</p>
  </div>;
}
