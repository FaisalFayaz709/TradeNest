'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { ModerationDirectory, DirectoryStatus, DirectoryAvatar, type DirectoryAction } from '@/components/admin/moderation-directory';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { apiCollection } from '@/lib/api-client';
import { moderateResource } from '@/lib/admin-moderation';
import type { AdminSellerSummary } from '@/lib/api-types';

export default function AdminSellersPage() {
  const [rows, setRows] = useState<AdminSellerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setRows((await apiCollection<AdminSellerSummary>('admin/sellers?page=1&limit=100')).data); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not load sellers.'); }
  }, []);
  useEffect(() => {
    let active = true;

    void apiCollection<AdminSellerSummary>('admin/sellers?page=1&limit=100')
      .then((response) => {
        if (!active) return;
        setRows(response.data);
        setError(null);
      })
      .catch((value: unknown) => {
        if (!active) return;
        setError(
          value instanceof Error
            ? value.message
            : 'Could not load sellers.'
        );
        setRows([]);
      });

    return () => {
      active = false;
    };
  }, []);
  async function moderate(seller: AdminSellerSummary, action: DirectoryAction, reason: string) {
    setError(null);
    if (action === 'delete') throw new Error('Deletion is not supported for this record.');
    const changed = await moderateResource<AdminSellerSummary>('sellers', seller.userId, action, reason);
    if (changed) await load();
  }
  return <AdminShell title="Sellers" description="Audited seller suspension/reactivation. Suspended stores are excluded from public discovery and new purchases.">
    {error && <ErrorNotice message={error}/>}
    {!rows ? <LoadingState label="Loading sellers…"/> : <ModerationDirectory<AdminSellerSummary> rows={rows} onAction={moderate}

    noun="Store" kind="sellers" name={row => row.storeName} id={row => row.userId} status={row => row.status}
    searchText={row => `${row.storeName} ${row.slug} ${row.userId}`}
    identity={row => <div className="flex min-w-0 items-center gap-3"><DirectoryAvatar name={row.storeName}/><div className="min-w-0 break-words"><p className="font-semibold">{row.storeName}</p><p className="text-xs text-slate-500">{row.slug}</p></div></div>}
    columns={[
      {label:'Status',render:row => <DirectoryStatus status={row.status}/>}, {label:'Rating',render:row => row.rating === null ? 'No rating' : `${row.rating.toFixed(1)}/5`},
      {label:'Joined',render:row => new Date(row.createdAt).toLocaleDateString()}
    ]}
    details={[
      {label:'Seller user ID',render:row => row.userId}, {label:'Shop identifier',render:row => row.slug},
      {label:'Rating',render:row => row.rating === null ? 'No rating' : `${row.rating.toFixed(1)}/5`}, {label:'Created',render:row => new Date(row.createdAt).toLocaleDateString()}, {label:'Updated',render:row => new Date(row.updatedAt).toLocaleDateString()}
    ]}
    filters={[
      {value:'all',label:'All stores',matches:() => true}, {value:'active',label:'Active',matches:row => row.status === 'ACTIVE'}, {value:'suspended',label:'Suspended',matches:row => row.status === 'SUSPENDED'}, {value:'other',label:'Other statuses',matches:row => !['ACTIVE','SUSPENDED'].includes(row.status)}
    ]}
    actions={row => row.status === 'ACTIVE' ? ['suspend'] : row.status === 'SUSPENDED' ? ['reactivate'] : []}
    csv={{headings:['User ID','Store','Slug','Status','Rating','Created'],row:row => [row.userId,row.storeName,row.slug,row.status,row.rating === null ? '' : String(row.rating),row.createdAt]}}
    />}
  </AdminShell>;
}
