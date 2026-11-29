'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode, type FormEvent } from 'react';
import { ArrowRight, Ban, CheckCircle, Download, Eye, LayoutGrid, List, Package, Search, ShieldCheck, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ErrorNotice } from '@/components/error-notice';
import { TableScroll } from '@/components/table-scroll';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { MetricCard } from '@/components/workspace-primitives';
import './moderation-directory.css';

export type DirectoryAction = 'suspend' | 'reactivate' | 'delete';
type Column<T> = { label: string; render: (row: T) => ReactNode };
type Filter<T> = { value: string; label: string; matches: (row: T) => boolean };
type Props<T> = {
  rows: T[]; kind: 'users' | 'sellers' | 'products'; noun: string; name: (row: T) => string; id: (row: T) => string;
  status: (row: T) => string; searchText: (row: T) => string; identity: (row: T) => ReactNode;
  columns: Column<T>[]; details: Column<T>[]; filters: Filter<T>[]; actions: (row: T) => DirectoryAction[];
  onAction: (row: T, action: DirectoryAction, reason: string) => Promise<void>;
  csv: { headings: string[]; row: (row: T) => string[] }; grid?: (row: T) => ReactNode;
};
const labels: Record<DirectoryAction, string> = { suspend: 'Suspend', reactivate: 'Reactivate', delete: 'Delete' };
const pageSize = 10;

export function DirectoryStatus({ status }: { status: string }) {
  return <Badge tone={status === 'ACTIVE' ? 'success' : ['SUSPENDED', 'BANNED'].includes(status) ? 'danger' : 'neutral'}><span aria-hidden="true" className="size-1.5 rounded-full bg-current"/>{status}</Badge>;
}
export function DirectoryAvatar({ name }: { name: string }) {
  return <span aria-hidden="true" className="tn-ad-avatar">{name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || '?'}</span>;
}
function download(filename: string, rows: string[][]) {
  const encode = (value: string) => `"${(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob([rows.map(row => row.map(encode).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ModerationDirectory<T>({ rows, kind, noun, name, id, status, searchText, identity, columns, details, filters, actions, onAction, csv, grid }: Props<T>) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [selected, setSelected] = useState<T | null>(null);
  const [action, setAction] = useState<DirectoryAction | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const suspended = rows.filter(row => status(row) === 'SUSPENDED');
  const active = rows.filter(row => status(row) === 'ACTIVE');
  const filtered = rows.filter(row => (filters.find(item => item.value === filter)?.matches(row) ?? true) && searchText(row).toLowerCase().includes(query.trim().toLowerCase()));
  if (sort === 'name') filtered.sort((a, b) => name(a).localeCompare(name(b)));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  function choose(value: string) { setFilter(value); setPage(1); }
  function inspect(row: T) { setSelected(row); setAction(null); setReason(''); setError(null); dialog.current?.showModal(); }
  function close() { if (!submitting.current) dialog.current?.close(); }
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !action || !actions(selected).includes(action) || submitting.current) return;
    const clean = reason.trim();
    if (action !== 'delete' && (clean.length < 10 || clean.length > 500)) { setError('Enter a moderation reason of 10–500 characters.'); return; }
    submitting.current = true; setBusy(true); setError(null); setNotice('');
    try {
      await onAction(selected, action, clean);
      setNotice(`${labels[action]} action completed for ${name(selected)}.`);
      dialog.current?.close();
    } catch (value) { setError(value instanceof Error ? value.message : 'The action failed. Please try again.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <div className="tn-ad-directory">
    {kind !== 'products' && <nav aria-label="Account management" className="tn-ad-nav">{([{ href: '/admin/users', label: 'Users', key: 'users' }, { href: '/admin/sellers', label: 'Sellers', key: 'sellers' }] as const).map(item => <Link key={item.key} href={item.href} aria-current={kind === item.key ? 'page' : undefined}>{item.label}</Link>)}</nav>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard label={`Loaded ${kind}`} value={rows.length} icon={kind === 'products' ? <Package/> : <Users/>} detail="Current API results" editorial/>
      <MetricCard label="Active" value={active.length} icon={<CheckCircle/>} tone="success" detail="Active records" editorial/>
      <MetricCard label="Suspended" value={suspended.length} icon={<Ban/>} tone="danger" detail="Suspended records" editorial/>
      <MetricCard label="Other statuses" value={rows.length - active.length - suspended.length} icon={<ShieldCheck/>} tone="gold" detail="All other loaded records" editorial/>
    </div>
    <section className="tn-ad-feature">
      <div><p className="tn-ad-gold"><ShieldCheck size={16}/> {kind === 'products' ? 'CATALOG INTEGRITY' : 'ACCOUNT INTEGRITY'}</p><h2>{kind === 'products' ? 'Thoughtful listings.' : 'A community built'}<br/><em>{kind === 'products' ? 'Trusted discoveries.' : 'on trust.'}</em></h2><p>Inspect marketplace records and manage visibility using the existing moderation policies.</p><button type="button" onClick={() => choose('suspended')} className="tn-ad-review-link">View suspended records <ArrowRight size={16}/></button></div>
      <div className="tn-ad-queue"><p className="tn-ad-gold">CURRENTLY SUSPENDED</p><h3>{suspended.length} loaded {kind}</h3>{suspended.slice(0, 3).map(row => <button key={id(row)} type="button" onClick={() => inspect(row)}><DirectoryAvatar name={name(row)}/><span className="min-w-0 flex-1 break-words text-left">{name(row)}</span><Eye size={16}/></button>)}{!suspended.length && <p>No suspended records in the loaded results.</p>}</div>
    </section>
    {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    <section className="tn-ad-panel" aria-label={`${kind} directory`}>
      <header className="tn-ad-panel-head"><div><p className="tn-ad-label">MARKETPLACE DIRECTORY</p><h2>All {kind}</h2><p>Search and inspect the loaded records. Up to 100 records are returned by the existing request.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" type="button" disabled={!filtered.length} onClick={() => download(`tradenest-${kind}.csv`, [csv.headings, ...filtered.map(csv.row)])}><Download size={16}/> Export filtered</Button>{grid && <div role="group" aria-label="Display mode" className="flex gap-1"><Button variant={view === 'table' ? 'default' : 'outline'} size="icon" aria-label="Table view" aria-pressed={view === 'table'} onClick={() => setView('table')}><List size={18}/></Button><Button variant={view === 'grid' ? 'default' : 'outline'} size="icon" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={18}/></Button></div>}</div></header>
      <div className="tn-ad-toolbar"><FilterTabs label={`${kind} filters`} value={filter} onChange={choose} options={filters.map(item => ({ value: item.value, label: item.label, count: rows.filter(item.matches).length }))}/><div className="flex flex-wrap items-center gap-3"><SearchField label={`Search ${kind}`} placeholder={`Search ${kind}…`} value={query} onChange={event => { setQuery(event.target.value); setPage(1); }}/><select className="tn-ad-select" aria-label="Sort records" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="default">API order</option><option value="name">Name A–Z</option></select></div></div>
      {!visible.length ? <div className="tn-ad-empty"><Search size={28}/><h3>No matching records</h3><p>Try another search or filter.</p><Button variant="outline" onClick={() => { choose('all'); setQuery(''); }}>Reset filters</Button></div> : view === 'grid' && grid ? <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{visible.map(row => <button type="button" className="tn-ad-grid-card" key={id(row)} onClick={() => inspect(row)}>{grid(row)}</button>)}</div> : <TableScroll label={`${kind.charAt(0).toUpperCase()}${kind.slice(1)} moderation table`}><table className="tn-ad-table"><thead><tr><th scope="col">{noun}</th>{columns.map(column => <th scope="col" key={column.label}>{column.label}</th>)}<th scope="col">Actions</th></tr></thead><tbody>{visible.map(row => <tr key={id(row)}><td>{identity(row)}</td>{columns.map(column => <td key={column.label}>{column.render(row)}</td>)}<td><Button variant="outline" size="sm" onClick={() => inspect(row)} aria-label={`Inspect ${name(row)}`}><Eye size={16}/> Inspect</Button></td></tr>)}</tbody></table></TableScroll>}
      <footer className="tn-ad-panel-foot"><span>{filtered.length ? `${(current - 1) * pageSize + 1}–${Math.min(current * pageSize, filtered.length)} of ${filtered.length} matching loaded records` : '0 matching records'}</span><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button><span>Page {current} of {pages}</span><Button variant="outline" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button></div></footer>
    </section>
    <dialog ref={dialog} aria-labelledby="tn-ad-detail-title" className="tn-ad-dialog" onCancel={event => { if (submitting.current) event.preventDefault(); }}>
      <header><div><p className="tn-ad-label">RECORD INSPECTION</p><h2 id="tn-ad-detail-title">{noun} details</h2></div><Button type="button" variant="outline" size="icon" aria-label="Close details" disabled={busy} onClick={close}><X size={20}/></Button></header>
      {selected && <div className="tn-ad-dialog-body"><div className="flex items-center justify-between gap-3">{identity(selected)}<DirectoryStatus status={status(selected)}/></div><dl className="tn-ad-details">{details.map(column => <div key={column.label}><dt>{column.label}</dt><dd>{column.render(selected)}</dd></div>)}</dl><section className="tn-ad-action"><h3 className="flex items-center gap-2 font-semibold"><ShieldCheck size={18}/> Moderation</h3><p>Suspension and reactivation require an explicit reason and are audited by the backend.</p>{actions(selected).length ? <div className="flex flex-wrap gap-2">{actions(selected).map(value => <Button key={value} type="button" variant={value === 'reactivate' ? 'outline' : 'danger'} disabled={busy} onClick={() => { setAction(value); setReason(''); setError(null); }}>{labels[value]}</Button>)}</div> : <p>No supported moderation actions for this record.</p>}</section>
      {action && <form className="tn-ad-confirm" onSubmit={confirm}><h3 className="font-semibold">Confirm {labels[action].toLowerCase()}</h3>{action === 'delete' ? <p>Delete this product? Historical references may cause the backend to reject deletion.</p> : <><label htmlFor="tn-ad-reason" className="block text-sm font-medium">Moderation reason (10–500 characters)</label><Textarea id="tn-ad-reason" required minLength={10} maxLength={500} value={reason} disabled={busy} onChange={event => setReason(event.target.value)} placeholder="Explain why this action is needed…"/></>}{error && <ErrorNotice message={error}/>}<div className="flex flex-wrap gap-2"><Button type="submit" variant={action === 'reactivate' ? 'default' : 'danger'} disabled={busy || (action !== 'delete' && reason.trim().length < 10)}>{busy ? 'Submitting…' : `Confirm ${labels[action].toLowerCase()}`}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => { setAction(null); setError(null); }}>Cancel</Button></div></form>}</div>}
      <footer><ShieldCheck size={15}/> Actions remain subject to existing server permissions and state rules.</footer>
    </dialog>
  </div>;
}
