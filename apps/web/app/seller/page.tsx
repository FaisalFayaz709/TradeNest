'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, Boxes, CheckCircle2, ChevronRight, Package, Plus, ShieldCheck, ShoppingBag, Sparkles, Store, Truck, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { SellerOnboarding } from '@/components/seller/seller-onboarding';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MetricCard } from '@/components/workspace-primitives';
import { OrderBadge } from '@/components/order-badge';
import { apiCollection, apiData, TradeNestApiError } from '@/lib/api-client';
import type { OrderStatus, OrderSummary, Product, SellerAnalytics, SellerDashboard } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function SellerDashboardPage() {
  return <SellerShell title="Dashboard" hideHeading><Dashboard /></SellerShell>;
}

function Dashboard() {
  const [dashboard, setDashboard] = useState<SellerDashboard | null>(null);
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    try {
      const result = await apiData<SellerDashboard>('seller/dashboard'); setDashboard(result); setMissing(false);
      void apiData<SellerAnalytics>('seller/analytics/overview').then(setAnalytics).catch(() => setAnalytics(null));
    } catch (value) {
      if (value instanceof TradeNestApiError && value.code === 'SELLER_PROFILE_NOT_FOUND') setMissing(true);
      else setError(value instanceof Error ? value.message : 'Could not load seller dashboard.');
    } finally { setLoading(false); }
  }
  useEffect(() => {
    let active = true;

    void apiData<SellerDashboard>('seller/dashboard')
      .then((result) => {
        if (!active) return;
        setDashboard(result);
        setMissing(false);

        void apiData<SellerAnalytics>('seller/analytics/overview')
          .then((insights) => {
            if (active) setAnalytics(insights);
          })
          .catch(() => {
            if (active) setAnalytics(null);
          });
      })
      .catch((value: unknown) => {
        if (!active) return;
        if (value instanceof TradeNestApiError && value.code === 'SELLER_PROFILE_NOT_FOUND') {
          setMissing(true);
        } else {
          setError(value instanceof Error ? value.message : 'Could not load seller dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  if (loading) return <LoadingState label="Loading seller dashboard…" />;
  if (error) return <ErrorNotice message={error} />;
  if (missing) return <SellerOnboarding onComplete={() => void load()} />;
  if (!dashboard) return null;
  return <SellerOverview dashboard={dashboard} analytics={analytics} />;
}

function SellerOverview({ dashboard, analytics }: { dashboard: SellerDashboard; analytics: SellerAnalytics | null }) {
  const profile = dashboard.profile;
  const [recentOrders, setRecentOrders] = useState<OrderSummary[] | null>(null);
  const [orderError, setOrderError] = useState(false);
  const [catalogCount, setCatalogCount] = useState<number | null>(null);
  const [catalogError, setCatalogError] = useState(false);

  useEffect(() => {
    let active = true;
    // Read only the latest five orders and the catalog count; no unbounded collection fetch.
    void apiCollection<OrderSummary>('seller/orders?page=1&limit=5')
      .then(({ data }) => { if (active) setRecentOrders(data); })
      .catch(() => { if (active) setOrderError(true); });
    void apiCollection<Product>('seller/products?page=1&limit=1')
      .then(({ meta }) => { if (active) setCatalogCount(meta.total); })
      .catch(() => { if (active) setCatalogError(true); });
    return () => { active = false; };
  }, [profile.userId]);

  const kpis = analytics?.kpis;
  const count = (...statuses: OrderStatus[]) => analytics ? analytics.orderStatusDistribution.filter((row) => statuses.includes(row.status)).reduce((total, row) => total + row.count, 0) : null;
  const moneyValues = (values: SellerAnalytics['kpis']['revenueByCurrency'] | undefined) => values === undefined ? '—' : values.length ? <span className="tn-seller-money-values">{values.map((row) => <span key={row.currency}>{formatMoney(row.amount, row.currency)}</span>)}</span> : 'No sales yet';
  const ready = count('PAID', 'PROCESSING');

  return (
    <div className="tn-seller-overview">
      <header className="tn-seller-greeting">
        <div className="min-w-0"><p className="tn-seller-kicker"><span aria-hidden="true" /> YOUR STORE AT A GLANCE</p><h2>Welcome, {profile.storeName}</h2><p>Here&apos;s what&apos;s happening with your store.</p></div>
        <div className="tn-seller-actions"><Button variant="outline" asChild><Link href="/seller/settings"><Store className="size-4" /> Store settings</Link></Button><Button variant="ai" asChild><Link href="/seller/products"><Plus className="size-4" /> Manage products</Link></Button></div>
      </header>
      <div className="tn-seller-identity"><Badge tone={profile.status === 'ACTIVE' ? 'success' : 'warning'}>{profile.status}</Badge><span className="break-all">Shop ID: {profile.slug}</span><span>{profile.rating === null ? 'No rating yet' : `Rating ${profile.rating.toFixed(1)}/5`}</span></div>
      <section aria-label="Store performance" className="tn-seller-metrics">
        <MetricCard editorial label="Total sales" icon={<Wallet />} tone="teal" value={moneyValues(kpis?.revenueByCurrency)} detail="Released escrow revenue · all time" />
        <MetricCard editorial label="Orders" icon={<ShoppingBag />} tone="gold" value={kpis?.orderCount ?? '—'} detail={kpis ? `${kpis.productsSold} units sold` : 'Units sold unavailable'} />
        <MetricCard editorial label="Average order value" icon={<BarChart3 />} tone="navy" value={moneyValues(kpis?.averageOrderValueByCurrency)} detail={kpis?.conversionRatePercent == null ? 'Conversion unavailable' : `Conversion ${kpis.conversionRatePercent.toFixed(2)}%`} />
        <MetricCard editorial label="To fulfill" icon={<Package />} tone="danger" value={ready ?? '—'} detail={<Link className="tn-seller-text-link" href="/seller/orders">Paid or processing orders <ArrowRight className="size-3.5" /></Link>} />
      </section>
      {!analytics ? <p className="tn-seller-muted" role="status">Analytics are not currently available. Your shop and order information remain accessible.</p> : null}
      {catalogCount === 0 ? <Card className="tn-seller-panel tn-seller-start"><PanelHeading kicker="GETTING STARTED" title="Make your first sale possible." description="Your shop is set up. Take the next step to build your catalog." /><div className="tn-seller-progress" role="progressbar" aria-label="Shop setup progress" aria-valuenow={2} aria-valuemin={0} aria-valuemax={3}><span style={{ width: '66.67%' }} /></div><div className="tn-seller-check"><CheckCircle2 /> Seller account created</div><div className="tn-seller-check"><CheckCircle2 /> Shop profile created</div><Link href="/seller/products" className="tn-seller-row"><span className="tn-seller-row-icon"><Plus /></span><span><strong>Create your first listing</strong><small>Add a product to your catalog.</small></span><ChevronRight className="size-4" /></Link></Card> : null}
      <div className="tn-seller-overview-grid">
        <Card className="tn-seller-panel">
          <PanelHeading kicker="REVENUE OVERVIEW" title="Sales performance" description="Released payments, grouped by currency." href="/seller/analytics" action="Analytics" />
          <div className="tn-seller-revenue">{!analytics ? <p className="tn-seller-muted">Revenue unavailable.</p> : kpis?.revenueByCurrency.length ? kpis.revenueByCurrency.map((money) => <div key={money.currency} className="tn-seller-revenue-row"><span>{money.currency} revenue</span><strong>{formatMoney(money.amount, money.currency)}</strong></div>) : <p className="tn-seller-muted">No released revenue yet. Completed sales will appear here.</p>}</div>
          <p className="tn-seller-muted">All-time totals. Historical revenue trends are not available yet.</p>
          <div className="tn-seller-protection"><ShieldCheck className="size-5 shrink-0" /><div><strong>Escrow overview</strong><p>{analytics ? `${analytics.escrowByStatus.length} status/currency groups` : 'Escrow totals unavailable'}</p>{analytics?.escrowByStatus.map((row) => <p key={`${row.status}-${row.currency}`}>{row.status.replaceAll('_', ' ')} · {formatMoney(row.amount, row.currency)} · {row.count} records</p>)}<Link className="tn-seller-text-link" href="/seller/escrow">View escrow <ArrowRight className="size-3.5" /></Link></div></div>
        </Card>
        <Card className="tn-seller-panel">
          <PanelHeading kicker="ORDER STATUS" title="Fulfillment" description="Keep every order moving." href="/seller/orders" action="All orders" />
          <FulfillmentRow href="/seller/orders" icon={<Package />} tone="gold" title="To fulfill" description="Paid or processing" value={ready} />
          <FulfillmentRow href="/seller/orders" icon={<Truck />} tone="blue" title="Shipped" description="Check shipment progress" value={count('SHIPPED')} />
          <FulfillmentRow href="/seller/disputes" icon={<ShieldCheck />} tone="rose" title="Disputed" description="Orders in dispute" value={count('DISPUTED')} />
          <p className="tn-seller-muted">Shipment eligibility and escrow release are checked on each order.</p>
        </Card>
        <Card className="tn-seller-panel">
          <PanelHeading kicker="BEST SELLERS" title="Your top products" description="Ranked by units sold in completed orders." href="/seller/products" action="View products" />
          {!analytics ? <p className="tn-seller-muted">Product sales data unavailable.</p> : analytics.topProducts.length ? analytics.topProducts.slice(0, 5).map((product) => <Link href="/seller/products" key={product.productId} className="tn-seller-row"><span className="tn-seller-row-icon"><Package /></span><span><strong>{product.productName}</strong><small>SKU {product.sku}</small></span><b>{product.unitsSold} sold</b><ChevronRight className="size-4" /></Link>) : <p className="tn-seller-muted">Your best sellers will appear after completed sales.</p>}
        </Card>
        <Card className="tn-seller-panel">
          <PanelHeading kicker="JUST IN" title="Recent orders" description="Your five latest orders." href="/seller/orders" action="View all" />
          {orderError ? <p role="status" className="tn-seller-muted">Recent orders could not be loaded. Open Orders to try again.</p> : recentOrders === null ? <p role="status" className="tn-seller-muted">Loading recent orders…</p> : recentOrders.length ? recentOrders.map((order) => <Link key={order.id} href={`/seller/orders/${order.id}`} className="tn-seller-order-row"><span className="min-w-0"><strong>{order.orderNumber}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></span><OrderBadge status={order.status} /><b>{formatMoney(order.totalAmount, order.currency)}</b><ChevronRight className="size-4 shrink-0" /></Link>) : <p className="tn-seller-muted">No orders yet. Your first order will appear here.</p>}
        </Card>
        <Card className="tn-seller-panel">
          <PanelHeading kicker="NEEDS ATTENTION" title="Inventory alerts" description={analytics ? `Active products with ${analytics.lowStockThreshold} or fewer available units.` : 'Monitor your available stock.'} href="/seller/inventory" action="Inventory" />
          {catalogError ? <p className="tn-seller-muted">Catalog count unavailable.</p> : catalogCount !== null ? <p className="tn-seller-muted">{catalogCount} products in your catalog.</p> : null}
          {!analytics ? <p className="tn-seller-muted">Stock alerts unavailable.</p> : analytics.lowStockProducts.length ? analytics.lowStockProducts.slice(0, 5).map((product) => <Link href="/seller/inventory" key={product.productId} className="tn-seller-row"><span className="tn-seller-row-icon gold"><Boxes /></span><span><strong>{product.productName}</strong><small>{product.reservedQuantity} reserved</small></span><Badge tone="warning">{product.availableQuantity} left</Badge><ChevronRight className="size-4" /></Link>) : <p className="tn-seller-muted">No low-stock products reported.</p>}
        </Card>
        <Card className="tn-seller-panel tn-seller-ai"><div className="tn-seller-ai-icon"><Sparkles className="size-6" /></div><PanelHeading kicker="SMART SELLER TOOLS" title="A little more insight." description="Explore pricing suggestions based on your real active products and available marketplace signals. You always control your prices." /><Button variant="ai" asChild><Link href="/seller/ai-insights">Explore AI insights <ArrowRight className="size-4" /></Link></Button></Card>
      </div>
    </div>
  );
}

function PanelHeading({ kicker, title, description, href, action }: { kicker: string; title: string; description: string; href?: string; action?: string }) {
  return <div className="tn-seller-panel-heading"><div className="min-w-0"><p>{kicker}</p><h3>{title}</h3><small>{description}</small></div>{href && action ? <Link className="tn-seller-text-link" href={href}>{action}<ArrowRight className="size-3.5" /></Link> : null}</div>;
}

function FulfillmentRow({ href, icon, title, description, value, tone }: { href: string; icon: ReactNode; title: string; description: string; value: number | null; tone: 'gold' | 'blue' | 'rose' }) {
  return <Link href={href} className="tn-seller-row"><span className={`tn-seller-row-icon ${tone}`} aria-hidden="true">{icon}</span><span><strong>{title}</strong><small>{description}</small></span><b>{value ?? '—'}</b><ChevronRight className="size-4" /></Link>;
}
