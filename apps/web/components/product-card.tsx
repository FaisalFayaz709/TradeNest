'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart, ImageOff, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';
import { jsonData } from '@/lib/api-client';
import { useSession } from './session-provider';
import { Card } from './ui/card';

/** Product information is read from the public catalog; cart mutations remain backend-validated. */
export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string | undefined }) {
  const { user } = useSession();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const image = product.images.find((candidate) => candidate.isPrimary) || product.images[0];
  const inStock = product.availableQuantity > 0;
  const productUrl = `/products/${encodeURIComponent(product.slug)}`;

  async function addToCart() {
    if (user?.role !== 'BUYER') { setMessage('Sign in as a Buyer to add products to your cart.'); return; }
    if (busy || !inStock) return;
    setBusy(true);
    setMessage(null);
    try {
      await jsonData('cart/items', 'POST', { productId: product.id, quantity: 1 });
      setMessage('Added to cart.');
      void jsonData('events', 'POST', { eventType: 'ADD_TO_CART', productId: product.id }).catch(() => undefined);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not add to cart.'); }
    finally { setBusy(false); }
  }

  async function addToWishlist() {
    if (user?.role !== 'BUYER') { setMessage('Sign in as a Buyer to save products.'); return; }
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await jsonData(`wishlist/${product.id}`, 'POST');
      setMessage('Saved to wishlist.');
      void jsonData('events', 'POST', { eventType: 'WISHLIST', productId: product.id }).catch(() => undefined);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save product.'); }
    finally { setBusy(false); }
  }

  return (
    <Card className="tn-market-product-card group flex h-full min-w-0 flex-col overflow-hidden">
      <div className="relative">
        <Link href={productUrl} aria-label={`View ${product.name}`} className="tn-market-product-image focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--tradenest-focus)]">
          {image ? (
            // Preserve the seller-media boundary: do not enable unrestricted remote optimization.
            <Image src={image.url} alt={`${product.name} product photo`} fill sizes="(min-width:1280px) 25vw, (min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" unoptimized className="object-cover transition-transform duration-300 group-hover:scale-[1.035]" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#edf3ef] text-[var(--tradenest-text-secondary)]"><ImageOff className="size-8" aria-hidden="true" /><span className="text-xs font-medium">Photo coming soon</span></div>
          )}
          {!inStock || product.availableQuantity <= 4 ? <span className="tn-market-product-badge">{inStock ? 'Low stock' : 'Out of stock'}</span> : null}
        </Link>
        <button type="button" aria-label={`Save ${product.name} to wishlist`} disabled={busy} onClick={() => void addToWishlist()} className="tn-market-heart focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tradenest-focus)] disabled:cursor-not-allowed disabled:opacity-50"><Heart className="size-5" aria-hidden="true" /></button>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        {categoryName ? <p className="tn-market-card-category">{categoryName}</p> : null}
        <Link href={productUrl} className="tn-market-card-name line-clamp-2 break-words hover:underline">{product.name}</Link>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--tradenest-border)] pt-3">
          <p className={`text-xs font-medium ${inStock ? 'text-[var(--tradenest-success-ink)]' : 'text-[var(--tradenest-danger-ink)]'}`}>{inStock ? `${product.availableQuantity} available` : 'Currently unavailable'}</p>
          <p className="break-words text-base font-bold text-[var(--tradenest-navy)]">{formatMoney(product.price, product.currency)}</p>
        </div>
        <button type="button" onClick={() => void addToCart()} disabled={busy || !inStock} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--tradenest-radius-control)] border border-[var(--tradenest-border-strong)] bg-white px-2 py-2 text-sm font-semibold text-[var(--tradenest-navy)] transition-colors hover:bg-[var(--tradenest-navy)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tradenest-focus)] disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag className="size-4 shrink-0" aria-hidden="true" />{busy ? 'Working…' : 'Add to cart'}</button>
        {message ? <p role="status" aria-live="polite" className="mt-3 break-words text-xs leading-5 text-[var(--tradenest-text-secondary)]">{message}</p> : null}
      </div>
    </Card>
  );
}
