'use client';

import { Archive, BrainCircuit, ImagePlus, PackagePlus, Send, Trash2, CheckCircle2, Eye, Package, Plus, Download, ChevronDown, X, Search } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { FilterTabs, SearchField } from '@/components/workspace-controls';
import { MetricCard } from '@/components/workspace-primitives';
import { CatalogThumbnail, downloadCatalogCsv, isLowStock } from '@/components/seller/catalog-presentation';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiData, jsonData } from '@/lib/api-client';
import { uploadManagedFile } from '@/lib/managed-upload';
import type { Category, Product, SmartPricingSuggestion } from '@/lib/api-types';
import { allSellerProducts } from '@/lib/seller-data';
import { formatMoney } from '@/lib/money';

export default function SellerProductsPage() { return <SellerShell title="Products" hideHeading><Products /></SellerShell>; }

function Products() {
  const [products, setProducts] = useState<Product[]>([]); const [categories, setCategories] = useState<Category[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [sort, setSort] = useState('newest');
  async function load() { setLoading(true); setError(null); try { const [items, cats] = await Promise.all([allSellerProducts(), apiData<Category[]>('categories')]); setProducts(items); setCategories(cats); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load seller products.'); } finally { setLoading(false); } }
  useEffect(() => {
    let active = true;

    void Promise.all([allSellerProducts(), apiData<Category[]>('categories')])
      .then(([items, cats]) => {
        if (!active) return;
        setProducts(items);
        setCategories(cats);
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load seller products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  if (loading) return <LoadingState label="Loading seller products…" />;
  const categoryName = (product: Product) => categories.find((category) => category.id === product.categoryId)?.name || 'Uncategorized';
  const active = products.filter((product) => product.status === 'ACTIVE');
  const low = active.filter(isLowStock);
  const drafts = products.filter((product) => product.status === 'DRAFT');
  const visible = products.filter((product) => `${product.name} ${product.sku} ${categoryName(product)}`.toLowerCase().includes(query.trim().toLowerCase()) && (filter === 'ALL' || (filter === 'LOW' ? product.status === 'ACTIVE' && isLowStock(product) : product.status === filter))).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'stock' ? a.availableQuantity - b.availableQuantity : b.updatedAt.localeCompare(a.updatedAt));
  const filters = [{ value: 'ALL', label: 'All products', count: products.length }, { value: 'ACTIVE', label: 'Active' }, { value: 'DRAFT', label: 'Drafts' }, { value: 'LOW', label: 'Low stock', count: low.length }, { value: 'ARCHIVED', label: 'Archived' }, { value: 'SUSPENDED', label: 'Suspended' }];
  return <div className="tn-catalog-workspace">
    <header className="tn-seller-greeting"><div><p className="tn-seller-kicker"><span /> CATALOG MANAGEMENT</p><h2>Your products</h2><p>Keep your catalog fresh and your bestsellers in stock.</p></div><div className="tn-seller-actions"><Button variant="outline" disabled={!!error || !products.length} onClick={() => downloadCatalogCsv('tradenest-products.csv', ['Product', 'SKU', 'Category', 'Status', 'Available', 'Price', 'Currency', 'Updated'], products.map((product) => [product.name, product.sku, categoryName(product), product.status, product.availableQuantity, product.price, product.currency, product.updatedAt]))}><Download className="size-4" /> Export</Button><Button className="tn-catalog-primary" onClick={() => setShowForm(true)}><Plus className="size-4" /> Add product</Button></div></header>
    {error ? <ErrorNotice message={error} /> : null}
    <section className="tn-seller-metrics" aria-label="Catalog summary"><MetricCard label="Total products" value={products.length} icon={<Package />} editorial /><MetricCard label="Active listings" value={active.length} icon={<CheckCircle2 />} tone="teal" editorial /><MetricCard label="Low inventory" value={low.length} detail="Active listings below 5 units" icon={<PackagePlus />} tone="gold" editorial /><MetricCard label="Drafts" value={drafts.length} icon={<Eye />} editorial /></section>
    {showForm ? <CreateProduct categories={categories} onClose={() => setShowForm(false)} onCreated={() => { setShowForm(false); setFilter('ALL'); setQuery(''); void load(); }} /> : null}
    <Card className="tn-catalog-panel"><div className="tn-catalog-controls"><FilterTabs label="Filter products" options={filters} value={filter} onChange={setFilter} /><SearchField label="Search products" placeholder="Search products or SKU" value={query} onChange={(event) => setQuery(event.target.value)} /></div><div className="tn-catalog-caption"><span>Showing <strong>{visible.length}</strong> of {products.length} products</span><label className="flex items-center gap-2">Sort <select className="tn-catalog-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Last updated</option><option value="name">Product name</option><option value="stock">Lowest stock</option></select></label></div>
      <div className="tn-catalog-table-wrap" role="region" aria-label="Product catalog" tabIndex={0}><table className="tn-catalog-table"><thead><tr><th scope="col">Product</th><th scope="col">Status</th><th scope="col">Inventory</th><th scope="col">Price</th><th scope="col">Last updated</th><th scope="col">Actions</th></tr></thead><tbody>{visible.map((product) => <ProductRow key={product.id} product={product} categories={categories} refresh={() => void load()} />)}</tbody></table></div>
      {!visible.length ? <div className="tn-catalog-empty"><Search className="size-6" /><strong>{products.length ? 'No products found' : 'Your catalog is empty'}</strong><p>{products.length ? 'Try another search or adjust your filters.' : 'Create your first product as a draft, then add images and publish.'}</p><Button variant="outline" onClick={() => { if (!products.length) setShowForm(true); else { setQuery(''); setFilter('ALL'); } }}>{products.length ? 'Clear filters' : 'Add product'}</Button></div> : null}
      <div className="tn-catalog-caption tn-catalog-footer">{visible.length} of {products.length} products</div>
    </Card>
  </div>;
}

function CreateProduct({ categories, onCreated, onClose }: { categories: Category[]; onCreated: () => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', description: '', categoryId: categories[0]?.id || '', price: '', stock: '0', sku: '' }); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const effectiveCategoryId = form.categoryId || categories[0]?.id || '';
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); try { await jsonData<Product>('products', 'POST', { name: form.name, description: form.description, categoryId: effectiveCategoryId, price: Number(form.price), stock: Number(form.stock), sku: form.sku }); setForm({ name: '', description: '', categoryId: categories[0]?.id || '', price: '', stock: '0', sku: '' }); onCreated(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not create product.'); } finally { setBusy(false); } }
  return <Card className="tn-catalog-editor p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="tn-seller-kicker"><span /> NEW LISTING</p><h2>Add a product</h2><p className="tn-seller-muted">Add the essentials now. Upload images and publish after creating your draft.</p></div><Button type="button" variant="ghost" size="icon" aria-label="Close product editor" disabled={busy} onClick={onClose}><X className="size-5" /></Button></div><form aria-label="New product" onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2"><label className="grid gap-1.5 text-sm font-medium">Name<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={3} maxLength={200} required /></label><label className="grid gap-1.5 text-sm font-medium">SKU<Input value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} maxLength={100} required /></label><label className="grid gap-1.5 text-sm font-medium">Category<select value={effectiveCategoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} className="h-10 rounded-[var(--tradenest-radius-control)] border border-[var(--tradenest-border)] bg-white px-3 text-sm" required>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><div className="grid grid-cols-2 gap-3"><label className="grid gap-1.5 text-sm font-medium">Price<Input type="number" step="0.01" min="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label><label className="grid gap-1.5 text-sm font-medium">Opening stock<Input type="number" min="0" max="1000000" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required /></label></div><label className="grid gap-1.5 text-sm font-medium md:col-span-2">Description<Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} minLength={20} maxLength={5000} required /></label>{error ? <div className="md:col-span-2"><ErrorNotice message={error} /></div> : null}<div className="md:col-span-2"><Button type="submit" disabled={busy || !categories.length}>{busy ? 'Creating…' : 'Create draft'}</Button> <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button></div></form></Card>;
}

function ProductRow({ product, categories, refresh }: { product: Product; categories: Category[]; refresh: () => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const [suggestion, setSuggestion] = useState<SmartPricingSuggestion | null>(null); const [imageFile, setImageFile] = useState<File | null>(null);
  async function command(path: string, method: 'POST' | 'DELETE' = 'POST', body?: unknown) { setBusy(true); setError(null); try { await jsonData<unknown>(path, method, body); refresh(); } catch (value) { setError(value instanceof Error ? value.message : 'Product action failed.'); } finally { setBusy(false); } }
  async function pricing() { setBusy(true); setError(null); try { setSuggestion(await apiData<SmartPricingSuggestion>(`ai/pricing/products/${product.id}`)); } catch (value) { setError(value instanceof Error ? value.message : 'Could not get pricing suggestion.'); } finally { setBusy(false); } }
  async function image(event: FormEvent) {
    event.preventDefault();
    if (!imageFile) return;
    setBusy(true); setError(null);
    try {
      const objectKey = await uploadManagedFile('products', product.id, imageFile);
      await jsonData(`products/${product.id}/images`, 'POST', { objectKey, sortOrder: product.images.length, isPrimary: product.images.length === 0 });
      setImageFile(null); refresh();
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Could not upload product image.');
    } finally { setBusy(false); }
  }
  const category = categories.find((item) => item.id === product.categoryId)?.name || product.categoryId;
  const [expanded, setExpanded] = useState(false);
  return <><tr data-testid={`seller-product-${product.id}`}><td><div className="tn-catalog-product"><CatalogThumbnail product={product} /><div><strong>{product.name}</strong><small>{category} · SKU {product.sku}</small></div></div></td><td><Badge tone={product.status === 'ACTIVE' ? 'success' : product.status === 'SUSPENDED' ? 'danger' : 'neutral'}>{product.status}</Badge></td><td><span className={isLowStock(product) ? 'tn-catalog-low' : ''}>{product.availableQuantity === 0 ? 'Out of stock' : `${product.availableQuantity} in stock`}</span></td><td className="tn-catalog-price">{formatMoney(product.price, product.currency)}</td><td>{new Date(product.updatedAt).toLocaleDateString()}</td><td><Button size="sm" variant="outline" aria-expanded={expanded} aria-controls={`product-editor-${product.id}`} onClick={() => setExpanded(!expanded)} disabled={busy}>Manage <ChevronDown className={`size-4 ${expanded ? 'rotate-180' : ''}`} /></Button></td></tr><tr data-testid={`seller-product-editor-${product.id}`} id={`product-editor-${product.id}`} hidden={!expanded} className="tn-catalog-detail"><td colSpan={6}><div className="tn-catalog-editor"><p className="mb-3 text-sm leading-6 text-[var(--tradenest-text-secondary)]">{product.description}</p><div className="flex flex-wrap gap-2">{product.status === 'DRAFT' ? <Button size="sm" onClick={() => void command(`products/${product.id}/publish`)} disabled={busy}><Send className="size-4" />Publish</Button> : null}{product.status === 'ACTIVE' ? <Button size="sm" variant="outline" onClick={() => void command(`products/${product.id}/archive`)} disabled={busy}><Archive className="size-4" />Archive</Button> : null}<Button size="sm" variant="ai" onClick={() => void pricing()} disabled={busy || product.status !== 'ACTIVE'}><BrainCircuit className="size-4" />Price insight</Button><Button size="sm" variant="danger" onClick={() => confirm('Delete this product? Referenced products may be blocked by backend integrity rules.') && void command(`products/${product.id}`, 'DELETE')} disabled={busy} aria-label={`Delete ${product.name}`}><Trash2 className="size-4" />Delete</Button></div>{suggestion ? <div className="mt-4 rounded-xl bg-[var(--tradenest-teal-light)] p-4 text-sm"><p className="font-semibold text-[var(--tradenest-navy)]">AI advisory only: {formatMoney(suggestion.suggestedRange.minPrice, suggestion.currency)} – {formatMoney(suggestion.suggestedRange.maxPrice, suggestion.currency)}</p><p className="mt-1 text-xs text-[var(--tradenest-text-secondary)]">Current {formatMoney(suggestion.currentPrice, suggestion.currency)} · {suggestion.signals.productViews} views · {suggestion.signals.completedUnitsSold} units sold · model {suggestion.modelVersion}. TradeNest never changes the price automatically.</p></div> : null}{error ? <div className="mt-4"><ErrorNotice message={error} /></div> : null}<EditProduct product={product} categories={categories} busy={busy} setBusy={setBusy} setError={setError} refresh={refresh} /><form onSubmit={image} className="mt-4 grid gap-2 border-t border-[var(--tradenest-border)] pt-4 sm:grid-cols-[1fr_auto]">
    <label className="grid gap-1 text-sm font-medium">Product image (JPEG, PNG or WebP, up to 5 MB)
      <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)} required />
    </label>
    <Button type="submit" variant="outline" disabled={busy || !imageFile}><ImagePlus className="size-4" />{busy ? 'Uploading…' : 'Upload image'}</Button>
  </form><p className="mt-2 text-xs text-[var(--tradenest-text-secondary)]">Images are securely uploaded to your listing.</p></div></td></tr></>;
}

function EditProduct({ product, categories, busy, setBusy, setError, refresh }: { product: Product; categories: Category[]; busy: boolean; setBusy: (value: boolean) => void; setError: (value: string | null) => void; refresh: () => void }) {
  const [name, setName] = useState(product.name); const [description, setDescription] = useState(product.description); const [categoryId, setCategoryId] = useState(product.categoryId); const [price, setPrice] = useState(product.price); const [sku, setSku] = useState(product.sku);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); try { await jsonData<Product>(`products/${product.id}`, 'PATCH', { name, description, categoryId, price: Number(price), sku }); refresh(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not update product.'); } finally { setBusy(false); } }
  return <details className="mt-4 border-t border-[var(--tradenest-border)] pt-4"><summary className="cursor-pointer text-sm font-semibold text-[var(--tradenest-blue)]">Edit product details</summary><form onSubmit={submit} className="mt-4 grid gap-3 md:grid-cols-2"><Input aria-label="Product name" value={name} onChange={(event) => setName(event.target.value)} minLength={3} maxLength={200} required /><Input aria-label="SKU" value={sku} onChange={(event) => setSku(event.target.value)} maxLength={100} required /><select aria-label="Category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="h-10 rounded-[var(--tradenest-radius-control)] border border-[var(--tradenest-border)] bg-white px-3 text-sm">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><Input aria-label="Price" type="number" min="0.01" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required /><Textarea aria-label="Description" className="md:col-span-2" value={description} onChange={(event) => setDescription(event.target.value)} minLength={20} maxLength={5000} required /><div className="md:col-span-2"><Button type="submit" variant="outline" size="sm" disabled={busy}>Save product fields</Button></div></form></details>;
}
