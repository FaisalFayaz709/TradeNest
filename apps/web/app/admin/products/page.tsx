'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { ModerationDirectory, DirectoryStatus, type DirectoryAction } from '@/components/admin/moderation-directory';
import { CatalogThumbnail } from '@/components/seller/catalog-presentation';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { apiCollection, jsonData } from '@/lib/api-client';
import { moderateResource } from '@/lib/admin-moderation';
import type { Product } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function AdminProductsPage() {
  const [rows, setRows] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setRows((await apiCollection<Product>('admin/products?page=1&limit=100')).data); }
    catch (error) { setError(error instanceof Error ? error.message : 'Could not load products.'); }
  }, []);
  useEffect(() => {
    let active = true;

    void apiCollection<Product>('admin/products?page=1&limit=100')
      .then((response) => {
        if (!active) return;
        setRows(response.data);
      })
      .catch((value: unknown) => {
        if (!active) return;
        setError(
          value instanceof Error
            ? value.message
            : 'Could not load products.'
        );
        setRows([]);
      });

    return () => {
      active = false;
    };
  }, []);
  async function moderate(product: Product, action: DirectoryAction, reason: string) {
    setError(null);
    if (action === 'delete') { await jsonData<{deleted: true}>(`products/${product.id}`, 'DELETE'); await load(); return; }
    const changed = await moderateResource<Product>('products', product.id, action, reason);
    if (changed) await load();
  }
  return <AdminShell title="Products" description="Moderate product visibility using audited, state-specific commands without deleting order history.">
    {error && <ErrorNotice message={error}/>}
    {!rows ? <LoadingState label="Loading products…"/> : <ModerationDirectory<Product> rows={rows} onAction={moderate}

    noun="Product" kind="products" name={row => row.name} id={row => row.id} status={row => row.status}
    searchText={row => `${row.name} ${row.sku} ${row.id} ${row.sellerId} ${row.categoryId}`}
    identity={row => <div className="flex min-w-0 items-center gap-3"><CatalogThumbnail product={row}/><div className="min-w-0 break-words"><p className="font-semibold">{row.name}</p><p className="text-xs text-slate-500">{row.sku}</p></div></div>}
    columns={[
      {label:'Status',render:row => <DirectoryStatus status={row.status}/>}, {label:'Price',render:row => formatMoney(row.price,row.currency)},
      {label:'Stock',render:row => <span>{row.availableQuantity} units{row.availableQuantity < 5 && <small className="block text-amber-800">{row.availableQuantity === 0 ? 'Out of stock' : 'Low stock'}</small>}</span>},
      {label:'Seller',render:row => <span className="font-mono text-xs" title={row.sellerId}>{row.sellerId.slice(0,8)}…</span>}, {label:'Updated',render:row => new Date(row.updatedAt).toLocaleDateString()}
    ]}
    details={[
      {label:'Product ID',render:row => row.id}, {label:'SKU',render:row => row.sku}, {label:'Description',render:row => row.description},
      {label:'Price',render:row => formatMoney(row.price,row.currency)}, {label:'Available stock',render:row => row.availableQuantity},
      {label:'Seller ID',render:row => row.sellerId}, {label:'Category ID',render:row => row.categoryId}, {label:'Updated',render:row => new Date(row.updatedAt).toLocaleDateString()}
    ]}
    filters={[
      {value:'all',label:'All listings',matches:() => true}, {value:'active',label:'Active',matches:row => row.status === 'ACTIVE'}, {value:'draft',label:'Draft',matches:row => row.status === 'DRAFT'},
      {value:'suspended',label:'Suspended',matches:row => row.status === 'SUSPENDED'}, {value:'archived',label:'Archived',matches:row => row.status === 'ARCHIVED'}, {value:'low',label:'Low stock',matches:row => row.availableQuantity < 5}
    ]}
    actions={row => row.status === 'ACTIVE' ? ['suspend','delete'] : row.status === 'SUSPENDED' ? ['reactivate','delete'] : ['delete']}
    csv={{headings:['ID','Product','SKU','Seller ID','Category ID','Status','Price','Currency','Available stock'],row:row => [row.id,row.name,row.sku,row.sellerId,row.categoryId,row.status,row.price,row.currency,String(row.availableQuantity)]}}
    grid={row => <div className="grid gap-3"><CatalogThumbnail product={row}/><DirectoryStatus status={row.status}/><p className="font-semibold break-words">{row.name}</p><p className="text-xs text-slate-500">{row.sku}</p><p className="flex justify-between gap-2"><strong>{formatMoney(row.price,row.currency)}</strong><span>{row.availableQuantity} units</span></p></div>}
    />}
  </AdminShell>;
}
