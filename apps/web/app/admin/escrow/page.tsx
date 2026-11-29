'use client';

import Link from 'next/link';
import { useEffect,useState } from 'react';
import { ArrowRight, History, LockKeyhole, ShieldAlert, ShieldCheck, Wallet } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { FinanceNavigation, OperationsDirectory, OperationsHero, OperationBreakdown, OperationFacts, OperationIdentity, OperationStatus } from '@/components/admin/operations-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { MetricCard } from '@/components/workspace-primitives';
import { FilterTabs } from '@/components/workspace-controls';
import { apiCollection } from '@/lib/api-client';
import type { Escrow } from '@/lib/api-types';

const statuses: Escrow['status'][] = ['PENDING','HELD','SELLER_SHIPPED','BUYER_CONFIRMED','RELEASED','DISPUTED','UNDER_REVIEW','REFUNDED'];
const types: Escrow['transactions'][number]['type'][] = ['HOLD','RELEASE','REFUND','ADJUSTMENT'];
const protectedState=(e:Escrow)=>['HELD','SELLER_SHIPPED','BUYER_CONFIRMED','DISPUTED','UNDER_REVIEW'].includes(e.status);
const disputed=(e:Escrow)=>['DISPUTED','UNDER_REVIEW'].includes(e.status);
const time=(v:string|null)=>v?new Date(v).toLocaleString():'Not recorded';
type LedgerRow=Escrow['transactions'][number]&{escrowId:string;orderId:string;paymentId:string};
function EscrowDetail({escrow:e}:{escrow:Escrow}) {
  return <><OperationFacts facts={[{label:'Recorded amount',value:e.amount},{label:'Escrow status',value:<OperationStatus status={e.status}/>},{label:'Order ID',value:e.orderId},{label:'Payment ID',value:e.paymentId},{label:'Held at',value:time(e.heldAt)},{label:'Released at',value:time(e.releasedAt)},{label:'Refunded at',value:time(e.refundedAt)},{label:'Currency',value:'Not returned by escrow API'}]}/><section className="tn-op-ledger"><h3 className="font-semibold">Ledger entries</h3>{e.transactions.map(t=><article key={t.id}><strong>{t.type} · {t.amount}</strong><small>{time(t.createdAt)}</small><small>Entry: {t.id}</small>{t.reference&&<small>Reference: {t.reference}</small>}</article>)}{!e.transactions.length&&<p className="text-sm">No entries recorded.</p>}</section><Link className="tn-op-link" href={`/admin/orders/${e.orderId}`}>View linked order <ArrowRight size={14}/></Link></>;
}
export default function AdminEscrowPage() {
  const [rows,setRows]=useState<Escrow[]|null>(null);
  const [total,setTotal]=useState(0);
  const [error,setError]=useState<string|null>(null);
  const [view,setView]=useState<'escrows'|'ledger'>('escrows');
  useEffect(()=>{void apiCollection<Escrow>('admin/escrows?page=1&limit=100').then(r=>{setRows(r.data);setTotal(r.meta.total);}).catch(v=>setError(v instanceof Error?v.message:'Could not load escrow.'));},[]);
  const count=(status:Escrow['status'])=>rows?.filter(e=>e.status===status).length??0;
  const entries:LedgerRow[]=(rows??[]).flatMap(e=>e.transactions.map(t=>({...t,escrowId:e.id,orderId:e.orderId,paymentId:e.paymentId})));
  const issues=rows?.filter(disputed)??[];
  return <AdminShell title="Escrow" description="Inspect protected transaction records and their recorded ledger movements."><FinanceNavigation active="escrow"/>{error?<ErrorNotice message={error}/>:!rows?<LoadingState label="Loading escrow…"/>:<div className="tn-op-page mt-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><MetricCard label="Escrow records" value={total} icon={<ShieldCheck/>} detail="Marketplace total" editorial/><MetricCard label="Protected states" value={rows.filter(protectedState).length} icon={<LockKeyhole/>} tone="gold" detail="Loaded records, including disputes" editorial/><MetricCard label="Released" value={count('RELEASED')} icon={<Wallet/>} tone="success" detail="Loaded records" editorial/><MetricCard label="Dispute / review" value={issues.length} icon={<ShieldAlert/>} tone="danger" detail="Loaded records" editorial/></div>
    <OperationsHero kicker="ESCROW CONTROL CENTER" title="Protected transactions." accent="Transparent movement." description={`Status distribution for ${rows.length} of ${total} escrow records. Counts are shown because the escrow response does not supply currency.`} aside={<><p>Review dispute-locked escrow records.</p>{issues.slice(0,4).map(e=><Link key={e.id} href={`/admin/orders/${e.orderId}`}><span>Order {e.orderId.slice(0,12)}…</span><OperationStatus status={e.status}/><ArrowRight size={14}/></Link>)}{!issues.length&&<p className="mt-4">No disputed or under-review escrow records in the loaded results.</p>}<Link href="/admin/disputes">Go to dispute center <ArrowRight size={14}/></Link></>}><OperationBreakdown rows={statuses.map(status=>({label:status.replaceAll('_',' '),count:count(status)}))}/></OperationsHero>
    <FilterTabs label="Financial record view" value={view} onChange={setView} options={[{value:'escrows',label:'Escrow records',count:rows.length},{value:'ledger',label:'Ledger entries',count:entries.length}]}/>
    {view==='escrows'?<OperationsDirectory<Escrow> key="escrows" title="Escrow directory" noun="escrows" rows={rows} id={e=>e.id} name={e=>e.id} searchText={e=>[e.id,e.orderId,e.paymentId,e.status].join(' ')} filters={statuses.map(status=>({value:status,label:status.replaceAll('_',' '),matches:e=>e.status===status}))} href={e=>`/admin/orders/${e.orderId}`} columns={[{label:'Escrow',render:e=><OperationIdentity title={e.id.slice(0,12)+'…'} subtitle={`Order ${e.orderId.slice(0,12)}…`} icon={<LockKeyhole/>}/>},{label:'Payment ID',render:e=><span className="font-mono text-xs" title={e.paymentId}>{e.paymentId.slice(0,12)}…</span>},{label:'Status',render:e=><OperationStatus status={e.status}/>},{label:'Recorded amount',render:e=><strong>{e.amount}</strong>},{label:'Ledger entries',render:e=>e.transactions.length}]} detail={e=><EscrowDetail escrow={e}/>} filename="tradenest-admin-escrows.csv" csv={{headings:['Escrow ID','Order ID','Payment ID','Status','Recorded amount (currency not supplied)','Held at','Released at','Refunded at','Ledger entries'],row:e=>[e.id,e.orderId,e.paymentId,e.status,e.amount,e.heldAt??'',e.releasedAt??'',e.refundedAt??'',String(e.transactions.length)]}}/>:<OperationsDirectory<LedgerRow> key="ledger" title="Escrow ledger" noun="ledger entries" rows={entries} id={t=>t.id} name={t=>t.id} date={t=>t.createdAt} searchText={t=>[t.id,t.escrowId,t.orderId,t.paymentId,t.type,t.reference??''].join(' ')} filters={types.map(type=>({value:type,label:type,matches:t=>t.type===type}))} href={t=>`/admin/orders/${t.orderId}`} columns={[{label:'Entry',render:t=><OperationIdentity title={t.id.slice(0,12)+'…'} subtitle={time(t.createdAt)} icon={<History/>}/>},{label:'Escrow',render:t=><span title={t.escrowId} className="font-mono text-xs">{t.escrowId.slice(0,12)}…</span>},{label:'Entry type',render:t=><OperationStatus status={t.type}/>},{label:'Recorded amount',render:t=><strong>{t.amount}</strong>},{label:'Reference',render:t=><span className="break-all">{t.reference??'—'}</span>}]} detail={t=><OperationFacts facts={[{label:'Entry ID',value:t.id},{label:'Type',value:t.type},{label:'Amount',value:t.amount},{label:'Escrow ID',value:t.escrowId},{label:'Order ID',value:t.orderId},{label:'Payment ID',value:t.paymentId},{label:'Created',value:time(t.createdAt)},{label:'Reference',value:t.reference??'—'}]}/>} filename="tradenest-admin-escrow-ledger.csv" csv={{headings:['Entry ID','Escrow ID','Order ID','Payment ID','Type','Recorded amount (currency not supplied)','Reference','Created'],row:t=>[t.id,t.escrowId,t.orderId,t.paymentId,t.type,t.amount,t.reference??'',t.createdAt]}}/>}
    <p className="text-xs text-[var(--tradenest-text-secondary)]">Showing {rows.length} of {total} escrow records (up to 100) and their returned ledger entries. Individual amounts are displayed as recorded; no currency or combined monetary balance is inferred.</p>
  </div>}</AdminShell>;
}
