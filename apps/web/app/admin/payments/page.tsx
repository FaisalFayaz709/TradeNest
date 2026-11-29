'use client';

import Link from 'next/link';
import { useEffect,useState } from 'react';
import { ArrowRight, CreditCard, Clock3, CheckCircle, AlertTriangle } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { FinanceNavigation, OperationsDirectory, OperationsHero, OperationBreakdown, OperationFacts, OperationIdentity, OperationStatus } from '@/components/admin/operations-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { MetricCard } from '@/components/workspace-primitives';
import { apiCollection } from '@/lib/api-client';
import type { Payment } from '@/lib/api-types';
import { formatMoney,sumMoney } from '@/lib/money';

const statuses: Payment['status'][] = ['PENDING','SUCCEEDED','FAILED'];
const time = (value: string | null) => value ? new Date(value).toLocaleString() : 'Not recorded';
function capturedByCurrency(rows: Payment[]) {
  const currencies = [...new Set(rows.filter(p=>p.status==='SUCCEEDED').map(p=>p.currency))].sort();
  return currencies.map(currency => ({currency, amount:formatMoney(sumMoney(rows.filter(p=>p.status==='SUCCEEDED'&&p.currency===currency).map(p=>p.amount)),currency)}));
}
export default function AdminPaymentsPage() {
  const [rows,setRows] = useState<Payment[] | null>(null);
  const [total,setTotal] = useState(0);
  const [error,setError] = useState<string | null>(null);
  useEffect(()=>{void apiCollection<Payment>('admin/payments?page=1&limit=100').then(r=>{setRows(r.data);setTotal(r.meta.total);}).catch(v=>setError(v instanceof Error?v.message:'Could not load payments.'));},[]);
  const count = (status:Payment['status'])=>rows?.filter(p=>p.status===status).length??0;
  const failed=rows?.filter(p=>p.status==='FAILED')??[];
  const captured=capturedByCurrency(rows??[]);
  return <AdminShell title="Payments" description="Monitor provider transactions and their verified payment status."><FinanceNavigation active="payments"/>{error?<ErrorNotice message={error}/>:!rows?<LoadingState label="Loading payments…"/>:<div className="tn-op-page mt-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><MetricCard label="Payment records" value={total} icon={<CreditCard/>} detail="Marketplace total" editorial/><MetricCard label="Successful" value={count('SUCCEEDED')} icon={<CheckCircle/>} tone="success" detail="Loaded records" editorial/><MetricCard label="Pending" value={count('PENDING')} icon={<Clock3/>} tone="gold" detail="Loaded records" editorial/><MetricCard label="Failed" value={failed.length} icon={<AlertTriangle/>} tone="danger" detail="Loaded records" editorial/></div>
    <OperationsHero kicker="FINANCIAL OPERATIONS" title="Verified payments." accent="Transparent movement." description={`Provider status for ${rows.length} of ${total} payment records. Successful amounts below are grouped by currency; they are not net seller payouts.`} aside={<><p>Inspect failed payment records and their linked orders.</p>{failed.slice(0,4).map(p=><Link key={p.id} href={`/admin/orders/${p.orderId}`}><span>{p.id.slice(0,12)}…<br/>{formatMoney(p.amount,p.currency)}</span><OperationStatus status={p.status}/><ArrowRight size={14}/></Link>)}{!failed.length&&<p className="mt-4">No failed payments in the loaded records.</p>}<Link href="/admin/escrow">View escrow & ledger <ArrowRight size={14}/></Link></>}><div className="mb-5 rounded-xl border border-white/20 p-3"><p className="text-xs text-white/80">Successful payment amounts (loaded)</p>{captured.length?captured.map(v=><p key={v.currency} className="mt-2 break-words font-[family-name:var(--tn-font-editorial)] text-2xl text-white">{v.amount}</p>):<p className="mt-2 text-sm text-white">No successful payments recorded.</p>}</div><OperationBreakdown rows={statuses.map(status=>({label:status,count:count(status)}))}/></OperationsHero>
    <OperationsDirectory<Payment> title="Payment directory" noun="payments" rows={rows} id={p=>p.id} name={p=>p.id} date={p=>p.createdAt} searchText={p=>[p.id,p.orderId,p.providerPaymentId,p.provider,p.status,p.currency].join(' ')} filters={statuses.map(status=>({value:status,label:status,matches:p=>p.status===status}))} href={p=>`/admin/orders/${p.orderId}`} columns={[{label:'Payment',render:p=><OperationIdentity title={p.id.slice(0,12)+'…'} subtitle={time(p.createdAt)} icon={<CreditCard/>}/>},{label:'Order',render:p=><Link className="tn-op-link font-mono text-xs" title={p.orderId} href={`/admin/orders/${p.orderId}`}>{p.orderId.slice(0,12)}…</Link>},{label:'Provider',render:p=>p.provider},{label:'Status',render:p=><OperationStatus status={p.status}/>},{label:'Amount',render:p=><strong>{formatMoney(p.amount,p.currency)}</strong>}]} detail={p=><><OperationFacts facts={[{label:'Amount',value:formatMoney(p.amount,p.currency)},{label:'Payment status',value:<OperationStatus status={p.status}/>},{label:'Provider',value:p.provider},{label:'Provider reference',value:p.providerPaymentId},{label:'Order ID',value:p.orderId},{label:'Created',value:time(p.createdAt)},{label:'Paid at',value:time(p.paidAt)},{label:'Updated',value:time(p.updatedAt)},{label:'Failure code',value:p.failureCode??'—'},{label:'Failure message',value:p.failureMessage??'—'}]}/><Link className="tn-op-link" href={`/admin/orders/${p.orderId}`}>View linked order <ArrowRight size={14}/></Link></>} filename="tradenest-admin-payments.csv" csv={{headings:['Payment ID','Order ID','Provider','Provider reference','Status','Amount','Currency','Created','Paid at'],row:p=>[p.id,p.orderId,p.provider,p.providerPaymentId,p.status,p.amount,p.currency,p.createdAt,p.paidAt??'']}}/>
    <p className="text-xs text-[var(--tradenest-text-secondary)]">Showing {rows.length} of {total} records (up to 100). Filters and exports apply to these records. Only verified provider events can determine payment success.</p>
  </div>}</AdminShell>;
}
