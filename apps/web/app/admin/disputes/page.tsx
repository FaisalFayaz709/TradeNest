'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle, Clock, MessageSquare, ShieldAlert } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { OperationsDirectory, OperationsHero, OperationIdentity, OperationBreakdown } from '@/components/admin/operations-directory';
import { MetricCard } from '@/components/workspace-primitives';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { apiCollection } from '@/lib/api-client';
import type { Dispute } from '@/lib/api-types';

export default function AdminDisputesPage() {
  const [rows, setRows] = useState<Dispute[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void apiCollection<Dispute>('admin/disputes?page=1&limit=100').then(r => { if (active) { setRows(r.data); setTotal(r.meta.total); } }).catch(v => { if (active) setError(v instanceof Error ? v.message : 'Could not load disputes.'); });
    return () => { active = false; };
  }, []);
  const open = rows?.filter(d => d.status === 'OPEN') ?? [];
  const resolved = rows?.filter(d => d.status === 'RESOLVED') ?? [];
  return <AdminShell title="Disputes" description="Resolve marketplace concerns with evidence, clarity and care.">{error ? <ErrorNotice message={error}/> : !rows ? <LoadingState label="Loading disputes…"/> : <div className="tn-op-page">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="All cases" value={total} detail="Total from the case directory" icon={<MessageSquare/>} editorial/>
      <MetricCard label="Open cases" value={open.length} detail="Loaded cases requiring review" icon={<Clock/>} tone="gold" editorial/>
      <MetricCard label="Refund decisions" value={resolved.filter(d => d.resolution === 'REFUND_BUYER').length} detail="Resolved cases in this snapshot" icon={<ShieldAlert/>} tone="danger" editorial/>
      <MetricCard label="Resolved cases" value={resolved.length} detail="Loaded recorded decisions" icon={<CheckCircle/>} tone="success" editorial/>
    </div>
    <OperationsHero kicker="FAIR RESOLUTION" title="Listen to both sides." accent="Protect every transaction." description="Review the evidence before deciding a case. Open disputes block normal escrow release until an authorized resolution." aside={<><p>Open cases in the loaded records.</p>{open.slice(0,4).map(d => <Link key={d.id} href={`/admin/disputes/${d.id}`}><span>{d.reason}<br/><small>{new Date(d.openedAt).toLocaleDateString()}</small></span><ArrowRight size={14}/></Link>)}{!open.length && <p>No open cases in this snapshot.</p>}<Link href="/admin/escrow">Inspect escrow records <ArrowRight size={14}/></Link></>}><OperationBreakdown rows={[{label:'Open',count:open.length},{label:'Resolved',count:resolved.length}]}/></OperationsHero>
    <OperationsDirectory<Dispute> title="Case inbox" noun="cases" rows={rows} id={d=>d.id} name={d=>d.reason} date={d=>d.openedAt} searchText={d=>[d.id,d.orderId,d.buyerId,d.sellerId,d.reason,d.status,d.resolution].join(' ')} filters={(['OPEN','RESOLVED'] as const).map(status=>({value:status,label:status==='OPEN'?'Open':'Resolved',matches:d=>d.status===status}))} href={d=>`/admin/disputes/${d.id}`} columns={[{label:'Case',render:d=><OperationIdentity title={d.reason} subtitle={d.id.slice(0,12)+'…'} icon={<MessageSquare/>}/>},{label:'Order',render:d=><Link className="tn-op-link" href={`/admin/orders/${d.orderId}`} title={d.orderId}>{d.orderId.slice(0,12)}…</Link>},{label:'Opened',render:d=>new Date(d.openedAt).toLocaleString()},{label:'Status',render:d=><Badge tone={d.status==='OPEN'?'warning':'success'}>{d.status}</Badge>},{label:'Resolution',render:d=>d.resolution?.replaceAll('_',' ')??'—'}]} filename="tradenest-admin-disputes.csv" csv={{headings:['Case ID','Order ID','Reason','Opened','Status','Resolution','Resolved at'],row:d=>[d.id,d.orderId,d.reason,d.openedAt,d.status,d.resolution??'',d.resolvedAt??'']}}/>
    <p className="text-xs text-[var(--tradenest-text-secondary)]">Showing {rows.length} of {total} cases (up to 100). Counts other than All cases, filters and exports refer to the loaded records.</p>
  </div>}</AdminShell>;
}
