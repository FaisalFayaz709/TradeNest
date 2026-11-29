'use client';

import { Boxes, Save, Package, TriangleAlert, CheckCircle2, Download, Minus, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { MetricCard } from '@/components/workspace-primitives';
import { CatalogThumbnail, downloadCatalogCsv, isLowStock } from '@/components/seller/catalog-presentation';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { jsonData } from '@/lib/api-client';
import type { Inventory, Product } from '@/lib/api-types';
import { allSellerProducts } from '@/lib/seller-data';

export default function SellerInventoryPage() { return <SellerShell title="Inventory" hideHeading><InventoryList /></SellerShell>; }

function InventoryList() {
  const [products, setProducts] = useState<Product[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [sort, setSort] = useState('stock');
  async function load() { setLoading(true); setError(null); try { setProducts(await allSellerProducts()); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load inventory.'); } finally { setLoading(false); } }
  useEffect(() => {
    let active = true;

    void allSellerProducts()
      .then((items) => {
        if (active) setProducts(items);
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load inventory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  if (loading) return <LoadingState label="Loading inventory…" />;
  if (error) return <ErrorNotice message={error} />;
  const low = products.filter((product) => product.availableQuantity > 0 && isLowStock(product));
  const out = products.filter((product) => product.availableQuantity === 0);
  const healthy = products.filter((product) => !isLowStock(product));
  const visible = products.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(query.trim().toLowerCase()) && (filter === 'ALL' || (filter === 'LOW' && product.availableQuantity > 0 && isLowStock(product)) || (filter === 'OUT' && product.availableQuantity === 0) || (filter === 'HEALTHY' && !isLowStock(product)))).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : a.availableQuantity - b.availableQuantity);
  return <div className="tn-catalog-workspace"><header className="tn-seller-greeting"><div><p className="tn-seller-kicker"><span /> STOCK CONTROL</p><h2>Inventory</h2><p>Know what’s available and what needs a reorder.</p></div><div className="tn-seller-actions"><Button variant="outline" disabled={!products.length} onClick={() => downloadCatalogCsv('tradenest-inventory.csv', ['Product', 'SKU', 'Status', 'Available'], products.map((product) => [product.name, product.sku, product.status, product.availableQuantity]))}><Download className="size-4" /> Export CSV</Button><Button asChild className="tn-catalog-primary"><Link href="/seller/products"><Plus className="size-4" /> Manage products</Link></Button></div></header>
    <section className="tn-seller-metrics" aria-label="Inventory summary"><MetricCard label="Catalog SKUs" value={products.length} icon={<Package />} editorial /><MetricCard label="Available stock units" value={products.reduce((total, product) => total + product.availableQuantity, 0)} detail="Excludes reservations" icon={<Boxes />} tone="teal" editorial /><MetricCard label="Low stock" value={low.length} detail="1–4 units available" icon={<TriangleAlert />} tone="gold" editorial /><MetricCard label="Out of stock" value={out.length} detail={`${healthy.length} products with 5+ units`} icon={<CheckCircle2 />} tone="danger" editorial /></section>
    {low.length + out.length > 0 ? <div className="tn-catalog-alert"><TriangleAlert className="size-5 shrink-0" /><div><strong>{low.length + out.length} products need attention</strong><p>{low.length} low stock · {out.length} out of stock</p></div><Button variant="outline" size="sm" onClick={() => setFilter(out.length ? 'OUT' : 'LOW')}>Review stock</Button></div> : null}
    <Card className="tn-catalog-panel"><div className="tn-catalog-controls"><FilterTabs label="Filter inventory" options={[{value:'ALL',label:'All stock',count:products.length},{value:'HEALTHY',label:'In stock'},{value:'LOW',label:'Low stock',count:low.length},{value:'OUT',label:'Out of stock',count:out.length}]} value={filter} onChange={setFilter} /><SearchField label="Search inventory" placeholder="Search product or SKU" value={query} onChange={(event) => setQuery(event.target.value)} /></div><div className="tn-catalog-caption"><span>Showing <strong>{visible.length}</strong> of {products.length} products</span><label className="flex items-center gap-2">Sort <select className="tn-catalog-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="stock">Lowest stock</option><option value="name">Product name</option></select></label></div>
    <div className="tn-catalog-table-wrap" role="region" aria-label="Inventory by product" tabIndex={0}><table className="tn-catalog-table"><thead><tr><th scope="col">Product</th><th scope="col">Listing status</th><th scope="col">Stock status</th><th scope="col">Available</th><th scope="col">Adjust stock</th></tr></thead><tbody>{visible.map((product) => <InventoryRow key={product.id} product={product} refresh={() => void load()} />)}</tbody></table></div>
    {!visible.length ? <div className="tn-catalog-empty"><Search className="size-6" /><strong>{products.length ? 'No inventory found' : 'No seller products yet'}</strong><p>{products.length ? 'Try a different search or stock filter.' : 'Create products before managing their inventory.'}</p>{products.length ? <Button variant="outline" onClick={() => { setQuery(''); setFilter('ALL'); }}>Clear filters</Button> : <Button asChild variant="outline"><Link href="/seller/products">Add products</Link></Button>}</div> : null}<div className="tn-catalog-caption tn-catalog-footer">{visible.length} of {products.length} products</div></Card>
    <p className="tn-seller-muted">Only available stock is editable. Reservations are managed automatically by TradeNest.</p>
  </div>;
}

function InventoryRow({ product, refresh }: { product: Product; refresh: () => void }) {
  const [quantity, setQuantity] = useState(String(product.availableQuantity)); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  async function save() { setBusy(true); setError(null); try { await jsonData<Inventory>(`products/${product.id}/inventory`, 'PATCH', { availableQuantity: Number(quantity) }); refresh(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not update inventory.'); } finally { setBusy(false); } }
  const valid = quantity.trim() !== '' && Number.isInteger(Number(quantity)) && Number(quantity) >= 0 && Number(quantity) <= 1000000;
  return <tr data-testid={`seller-inventory-${product.id}`}><td><div className="tn-catalog-product"><CatalogThumbnail product={product} /><div><strong>{product.name}</strong><small>SKU {product.sku}</small></div></div></td><td>{product.status}</td><td><span className={`tn-stock-badge ${product.availableQuantity === 0 ? 'out' : isLowStock(product) ? 'low' : 'healthy'}`}><i />{product.availableQuantity === 0 ? 'Out of stock' : isLowStock(product) ? 'Low stock' : 'In stock'}</span></td><td className="tn-catalog-price">{product.availableQuantity} units</td><td><form className="tn-stock-form" onSubmit={(event) => { event.preventDefault(); if (valid && !busy) void save(); }}><Button type="button" size="icon" variant="outline" aria-label={`Decrease available stock for ${product.name}`} disabled={busy || !valid || Number(quantity) === 0} onClick={() => setQuantity(String(Number(quantity) - 1))}><Minus className="size-4" /></Button><Input aria-label={`Available quantity for ${product.name}`} className="w-24" type="number" step="1" min="0" max="1000000" value={quantity} disabled={busy} onChange={(event) => setQuantity(event.target.value)} required /><Button type="button" size="icon" variant="outline" aria-label={`Increase available stock for ${product.name}`} disabled={busy || !valid || Number(quantity) >= 1000000} onClick={() => setQuantity(String(Number(quantity) + 1))}><Plus className="size-4" /></Button><Button type="submit" size="sm" disabled={busy || !valid}><Save className="size-4" />{busy ? 'Saving…' : 'Save'}</Button></form>{error ? <div className="mt-3"><ErrorNotice message={error} /></div> : null}</td></tr>;
}
