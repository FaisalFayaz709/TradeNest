'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BuyerGate } from '@/components/buyer-gate';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiData, jsonData, resolveActiveProducts } from '@/lib/api-client';
import type { Product, WishlistItem } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

export default function WishlistPage() { return <main className="tn-market-page tn-bag-page"><Link href="/explore" className="tn-bag-back"><ArrowLeft className="size-4" aria-hidden="true" /> Continue shopping</Link><header className="tn-bag-heading"><p className="tn-market-kicker">Your saved finds</p><h1>Wishlist</h1><p>Keep the good ones close.</p></header><BuyerGate><WishlistContent /></BuyerGate></main>; }

function WishlistContent() {
  const [items, setItems] = useState<WishlistItem[]>([]); const [products, setProducts] = useState<Map<string, Product>>(new Map()); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(null); try { const list = await apiData<WishlistItem[]>('wishlist'); setItems(list); setProducts(await resolveActiveProducts(list.map((item) => item.productId))); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load wishlist.'); } finally { setLoading(false); } }, []);
  useEffect(() => {
    let active = true;

    void apiData<WishlistItem[]>('wishlist')
      .then(async (list) => {
        const activeProducts = await resolveActiveProducts(list.map((item) => item.productId));
        if (!active) return;
        setItems(list);
        setProducts(activeProducts);
        setError(null);
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load wishlist.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  async function remove(productId: string) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(productId); setError(null); setMessage(null);
    try { await jsonData(`wishlist/${productId}`, 'DELETE'); await load(); }
    catch (value) { setError(value instanceof Error ? value.message : 'Could not remove saved product.'); }
    finally { busyRef.current = false; setBusy(null); }
  }
  async function add(productId: string) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(productId); setError(null); setMessage(null);
    try { await jsonData('cart/items', 'POST', { productId, quantity: 1 }); setMessage('Added to your bag.'); }
    catch (value) { setError(value instanceof Error ? value.message : 'Could not add to cart.'); }
    finally { busyRef.current = false; setBusy(null); }
  }
  if (loading) return <LoadingState label="Loading wishlist…" />;
  if (error && !items.length) return <ErrorNotice message={error} />;
  if (!items.length) return <EmptyState icon={Heart} title="Your wishlist is empty" description="Tap the heart on anything that catches your eye." action={<Button asChild><Link href="/explore">Explore products <ArrowRight aria-hidden="true" className="size-4" /></Link></Button>} />;

  return <div className="min-w-0">
    <div className="tn-bag-saved-heading"><p>{items.length} saved {items.length === 1 ? 'item' : 'items'}</p><Button variant="ghost" asChild><Link href="/cart"><ShoppingBag className="size-4" aria-hidden="true" /> Your bag</Link></Button></div>
    {error ? <div className="mb-4"><ErrorNotice message={error} /></div> : null}
    {message ? <div className="tn-bag-feedback" role="status">{message} <Link href="/cart">View cart</Link></div> : null}
    <div className="tn-market-product-grid">
      {items.map((item) => {
        const product = products.get(item.productId);
        const image = product?.images.find((candidate) => candidate.isPrimary) ?? product?.images[0];
        const href = product ? `/products/${encodeURIComponent(product.slug)}` : null;
        const available = product?.status === 'ACTIVE' && product.availableQuantity > 0;
        const art = image ? <Image src={image.url} alt={product?.name ?? 'Product'} fill sizes="(min-width: 1024px) 25vw, 50vw" unoptimized className="object-cover" /> : <div className="flex h-full items-center justify-center p-3 text-center text-xs text-[var(--tradenest-text-secondary)]">{product ? 'No photo' : 'Unavailable product'}</div>;
        return <Card key={item.id} className="tn-market-product-card overflow-hidden">
          <div className="relative">
            {href ? <Link href={href} className="tn-market-product-image" aria-label={`View ${product?.name}`}>{art}</Link> : <div className="tn-market-product-image">{art}</div>}
            <button type="button" className="tn-market-heart tn-bag-saved-heart" aria-label={`Remove ${product?.name ?? 'unavailable product'} from wishlist`} disabled={busy !== null} onClick={() => void remove(item.productId)}><Heart className="size-5 fill-current" aria-hidden="true" /></button>
            {!available ? <span className="tn-market-product-badge">Unavailable</span> : null}
          </div>
          <div className="p-3 sm:p-4">
            <h2 className="tn-market-card-name break-words">{href ? <Link href={href} className="hover:underline">{product?.name}</Link> : 'No longer active'}</h2>
            <p className="mb-3 break-all text-sm font-semibold text-[var(--tradenest-navy)]">{product ? formatMoney(product.price, product.currency) : item.productId}</p>
            <Button size="sm" className="w-full" disabled={!available || busy !== null} onClick={() => void add(item.productId)}><ShoppingBag className="size-4" aria-hidden="true" /> Add to cart</Button>
            <Button size="sm" variant="ghost" className="mt-1 w-full" disabled={busy !== null} onClick={() => void remove(item.productId)}>Remove</Button>
            {href ? <Link href={href} className="mt-2 inline-block text-xs font-semibold text-[var(--tradenest-blue)] hover:underline">View product →</Link> : null}
          </div>
        </Card>;
      })}
    </div>
  </div>;
}
