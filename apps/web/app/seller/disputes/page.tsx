'use client';

import Link from 'next/link';
import { ChevronRight, Gavel, ShieldCheck, CheckCircle2, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { MetricCard } from '@/components/workspace-primitives';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { apiData } from '@/lib/api-client';
import type { Dispute } from '@/lib/api-types';

export default function SellerDisputesPage() { return <SellerShell title="Disputes" description="Handle customer concerns with clarity, fairness and care."><Disputes /></SellerShell>; }
function Disputes() {
  const [rows, setRows] = useState<Dispute[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('ALL'); const [query, setQuery] = useState('');
  useEffect(() => { void apiData<Dispute[]>('seller/disputes').then(setRows).catch((value) => setError(value instanceof Error ? value.message : 'Could not load disputes.')).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState label="Loading disputes…" />; if (error) return <ErrorNotice message={error} />;
  const visible = rows.filter((row) => (filter === 'ALL' || row.status === filter) && `${row.id} ${row.orderId} ${row.reason} ${row.description}`.toLowerCase().includes(query.trim().toLowerCase()));
  const open = rows.filter((row) => row.status === 'OPEN').length;
  return <div className="tn-studio-tools"><div className="tn-tools-three"><MetricCard editorial label="Total cases" value={rows.length} icon={<Gavel />} /><MetricCard editorial label="Open cases" value={open} icon={<MessageSquare />} tone="gold" detail="Awaiting resolution" /><MetricCard editorial label="Resolved cases" value={rows.filter((row) => row.status === 'RESOLVED').length} icon={<CheckCircle2 />} tone="success" detail="Closed by an administrator" /></div>
    <div className="tn-tools-note gold"><ShieldCheck className="size-5 shrink-0" /><div><strong>A fair resolution starts with a clear response.</strong><p>Share facts and relevant evidence. Open disputes block escrow release until authorized resolution.</p></div><Link href="/seller/escrow" className="tn-seller-text-link">View escrow →</Link></div>
    <Card className="tn-tools-panel"><div className="tn-seller-panel-heading"><div><p>YOUR CASES</p><h3>Case inbox</h3><small>Open a case to review the conversation and evidence.</small></div></div><div className="tn-tools-toolbar"><FilterTabs label="Dispute status" options={[{ value: 'ALL', label: 'All cases', count: rows.length }, { value: 'OPEN', label: 'Open', count: open }, { value: 'RESOLVED', label: 'Resolved', count: rows.filter((row) => row.status === 'RESOLVED').length }]} value={filter} onChange={setFilter} /><SearchField label="Search disputes" placeholder="Search cases…" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      <div className="grid gap-3">{visible.map((dispute) => <Link key={dispute.id} href={`/seller/disputes/${dispute.id}`} className="tn-tools-case"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone={dispute.status === 'OPEN' ? 'warning' : 'success'}>{dispute.status}</Badge><span className="tn-seller-muted">{new Date(dispute.openedAt).toLocaleDateString()}</span></div><h3>{dispute.reason}</h3><p className="line-clamp-2">{dispute.description}</p><p className="mt-2 break-all text-xs">Case {dispute.id}</p></div><ChevronRight className="size-5 shrink-0 text-slate-400" /></Link>)}</div>
      {!visible.length && <div className="tn-catalog-empty"><Gavel className="size-7" /><strong>{rows.length ? 'No matching cases' : 'No disputes yet'}</strong><p>{rows.length ? 'Try a different search or status.' : 'Cases involving your store will appear here.'}</p></div>}<p className="mt-3 tn-seller-muted">{visible.length} of {rows.length} cases</p>
    </Card></div>;
}
