'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Download, Eye, Search, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableScroll } from '@/components/table-scroll';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import './operations-directory.css';

type Column<T> = { label: string; render: (row: T) => ReactNode };
type Filter<T> = { value: string; label: string; matches: (row: T) => boolean };
type Props<T> = {
  title: string; noun: string; rows: T[]; id: (row: T) => string; name: (row: T) => string;
  searchText: (row: T) => string; columns: Column<T>[]; filters: Filter<T>[];
  csv: { headings: string[]; row: (row: T) => string[] }; filename: string;
  detail?: (row: T) => ReactNode; href?: (row: T) => string; date?: (row: T) => string | null;
};
export function OperationStatus({ status }: { status: string }) {
  return <Badge tone={['SUCCEEDED','RELEASED','COMPLETED'].includes(status) ? 'success' : ['FAILED','REFUNDED','DISPUTED','UNDER_REVIEW','CANCELLED'].includes(status) ? 'danger' : ['HELD','SELLER_SHIPPED','BUYER_CONFIRMED','PENDING','PENDING_PAYMENT'].includes(status) ? 'escrow' : 'neutral'}><span aria-hidden="true" className="size-1.5 rounded-full bg-current"/>{status.replaceAll('_',' ')}</Badge>;
}
export function OperationIdentity({ title, subtitle, icon }: { title: string; subtitle?: string; icon: ReactNode }) {
  return <div className="tn-op-identity"><span aria-hidden="true">{icon}</span><div><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</div></div>;
}
export function OperationFacts({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return <dl className="tn-op-facts">{facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>;
}
export function FinanceNavigation({ active }: { active: 'payments' | 'escrow' }) {
  return <nav className="tn-op-nav" aria-label="Financial records">{(['payments','escrow'] as const).map(route => <Link key={route} href={`/admin/${route}`} aria-current={active === route ? 'page' : undefined}>{route === 'payments' ? 'Payments' : 'Escrow & ledger'}</Link>)}</nav>;
}
export function OperationsHero({ kicker, title, accent, description, children, aside }: { kicker: string; title: string; accent: string; description: string; children: ReactNode; aside?: ReactNode }) {
  return <div className="tn-op-overview"><section className="tn-op-hero"><p className="tn-op-kicker"><ShieldCheck size={16}/> {kicker}</p><h2>{title}<br/><em>{accent}</em></h2><p>{description}</p><div className="tn-op-hero-content">{children}</div></section>{aside && <section className="tn-op-queue"><p className="tn-op-label">PRIORITY QUEUE</p><h2>Requires attention</h2>{aside}</section>}</div>;
}
export function OperationBreakdown({ rows }: { rows: { label: string; count: number }[] }) {
  const total = rows.reduce((n, row) => n + row.count, 0);
  return <div className="tn-op-breakdown">{rows.map(row => <div key={row.label}><div><span>{row.label}</span><strong>{row.count}</strong></div><div className="tn-op-track"><span style={{ width: `${total ? row.count / total * 100 : 0}%` }}/></div></div>)}</div>;
}
function downloadCsv(filename: string, rows: string[][]) {
  const encode = (value: string) => `"${(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value).replaceAll('"','""')}"`;
  const url = URL.createObjectURL(new Blob([rows.map(row => row.map(encode).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function OperationsDirectory<T>({ title, noun, rows, id, name, searchText, columns, filters, csv, filename, detail, href, date }: Props<T>) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<T | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const filtered = rows.filter(row => (filters.find(f => f.value === filter)?.matches(row) ?? true) && searchText(row).toLowerCase().includes(query.trim().toLowerCase()));
  if (date && sort !== 'default') filtered.sort((a,b) => { const x = date(a); const y = date(b); if (!x) return y ? 1 : 0; if (!y) return -1; return sort === 'oldest' ? x.localeCompare(y) : y.localeCompare(x); });
  const pageSize = 10;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  function reset() { setFilter('all'); setQuery(''); setSort('default'); setPage(1); }
  function inspect(row: T) { setSelected(row); dialog.current?.showModal(); }
  return <section className="tn-op-directory" aria-label={title}>
    <header className="tn-op-directory-head"><div><p className="tn-op-label">MARKETPLACE RECORDS</p><h2>{title}</h2><p>Search, filter and export the loaded {noun}.</p></div><Button type="button" variant="outline" disabled={!filtered.length} onClick={() => downloadCsv(filename,[csv.headings,...filtered.map(csv.row)])}><Download size={16}/> Export CSV</Button></header>
    <div className="tn-op-controls"><FilterTabs label={`${noun} status filters`} value={filter} onChange={v => { setFilter(v); setPage(1); }} options={[{value:'all',label:'All',count:rows.length},...filters.map(f => ({value:f.value,label:f.label,count:rows.filter(f.matches).length}))]}/><div className="flex flex-wrap items-center gap-2"><SearchField label={`Search ${noun}`} placeholder={`Search ${noun}…`} value={query} onChange={event => {setQuery(event.target.value);setPage(1);}}/>{date && <select aria-label={`Sort ${noun}`} value={sort} onChange={event => {setSort(event.target.value);setPage(1);}}><option value="default">API order</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>}<Button type="button" variant="ghost" onClick={reset}>Reset filters</Button></div></div>
    <TableScroll label={title}><table><thead><tr>{columns.map(col => <th scope="col" key={col.label}>{col.label}</th>)}{(href || detail) && <th scope="col">Details</th>}</tr></thead><tbody>{filtered.slice(start,start+pageSize).map(row => <tr key={id(row)}>{columns.map(col => <td key={col.label}>{col.render(row)}</td>)}{(href || detail) && <td><div className="flex items-center gap-1">{detail && <Button type="button" variant="outline" size="icon" aria-label={`Inspect ${name(row)}`} onClick={() => inspect(row)}><Eye size={16}/></Button>}{href && <Link className="tn-op-link" href={href(row)} aria-label={`View ${name(row)}`}>View <ArrowRight size={14}/></Link>}</div></td>}</tr>)}</tbody></table></TableScroll>
    {!filtered.length && <div className="tn-op-empty"><Search size={25}/><h3>No matching {noun}</h3><p>Try changing your search or filters.</p><Button type="button" variant="outline" onClick={reset}>Clear filters</Button></div>}
    <footer className="tn-op-pagination"><span aria-live="polite">{filtered.length ? `${start+1}–${Math.min(start+pageSize,filtered.length)} of ${filtered.length}` : '0'} {noun}</span><div className="flex items-center gap-2"><Button variant="outline" size="icon" aria-label="Previous page" disabled={current===1} onClick={() => setPage(current-1)}><ChevronLeft size={16}/></Button><span>Page {current} of {pages}</span><Button variant="outline" size="icon" aria-label="Next page" disabled={current===pages} onClick={() => setPage(current+1)}><ChevronRight size={16}/></Button></div></footer>
    {detail && <dialog ref={dialog} className="tn-op-dialog" aria-labelledby="tn-op-detail-title" onClose={() => setSelected(null)}><div className="tn-op-drawer"><header><div><p className="tn-op-label">RECORD INSPECTION</p><h2 id="tn-op-detail-title">{selected ? name(selected) : 'Record details'}</h2></div><Button type="button" variant="ghost" size="icon" aria-label="Close details" onClick={() => dialog.current?.close()}><X size={20}/></Button></header><div className="tn-op-drawer-body">{selected && detail(selected)}</div><footer><ShieldCheck size={16}/> Read-only inspection</footer></div></dialog>}
  </section>;
}
