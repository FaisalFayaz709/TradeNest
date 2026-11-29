'use client';

import Link from 'next/link';
import { FinanceNavigation } from '@/components/seller/finance-navigation';
import { MetricCard } from '@/components/workspace-primitives';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { apiData } from '@/lib/api-client';
import type { SellerAnalytics } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function SellerPaymentsPage() { return <SellerShell title="Payments" description="Know where your money is, from payment to release."><Payments /></SellerShell>; }
function Payments() {
  const [data, setData] = useState<SellerAnalytics | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  useEffect(() => { void apiData<SellerAnalytics>('seller/analytics/overview').then(setData).catch((value) => setError(value instanceof Error ? value.message : 'Could not load seller financial summary.')).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState label="Loading financial summary…" />; if (error) return <ErrorNotice message={error} />; if (!data) return null;
  return <div className="tn-studio-tools"><FinanceNavigation active="payments" />
    <section className="tn-tools-hero tn-tools-finance-hero"><div><p><ShieldCheck className="size-4" /> TRADE NEST PROTECTION</p><h2>Every transaction.<br /><em>Accounted for.</em></h2><p>Track recognized revenue and protected escrow balances. Release follows verified completion and dispute rules.</p><Link href="/seller/escrow" className="tn-tools-light-link">View escrow transactions →</Link></div><div className="tn-tools-hero-art" aria-hidden="true"><ShieldCheck /></div></section>
    <div className="tn-tools-grid">{data.kpis.revenueByCurrency.map((money) => <MetricCard key={money.currency} editorial label={`Recognized revenue · ${money.currency}`} value={formatMoney(money.amount, money.currency)} tone="teal" icon={<CreditCard />} detail="Seller revenue" />)}{!data.kpis.revenueByCurrency.length && <Card className="tn-tools-panel"><p className="tn-seller-muted">No seller revenue is available yet.</p></Card>}</div>
    <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>FINANCIAL OVERVIEW</p><h3>Escrow financial states</h3><small>Amounts are shown separately by currency.</small></div></div><div className="tn-tools-three">{data.escrowByStatus.map((row) => <div key={`${row.status}-${row.currency}`} className="tn-tools-balance flex-col items-start"><Badge tone={row.status === 'RELEASED' ? 'success' : row.status === 'REFUNDED' ? 'danger' : 'escrow'}>{row.status.replaceAll('_', ' ')}</Badge><strong>{formatMoney(row.amount, row.currency)}</strong><span className="tn-seller-muted">{row.count} record{row.count === 1 ? '' : 's'}</span></div>)}</div>{!data.escrowByStatus.length && <p className="tn-seller-muted">No escrow activity yet.</p>}</Card>
    <div className="tn-tools-note gold"><ShieldCheck className="size-5 shrink-0" /><div><strong>Payment privacy and protection.</strong><p>Seller summaries exclude private buyer payment-provider records. Sellers cannot manually release or refund escrow.</p></div></div>
  </div>;
}
