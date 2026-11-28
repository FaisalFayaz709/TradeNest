'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Sparkles, Star, Truck } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { ProductCard } from '@/components/product-card';
import { ProductGallery } from '@/components/product-gallery';
import { useSession } from '@/components/session-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiCollection, apiData, jsonData, resolveActiveProducts } from '@/lib/api-client';
import type { Category, Product, Review } from '@/lib/api-types';
import { formatMoney } from '@/lib/money';

type RecommendationSet = { items: Array<{ productId: string; score: number }>; modelVersion: string; generatedAt: string };
type PurchaseAction = 'cart' | 'wishlist';

export function ProductDetailClient() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug || '';
  if (!slug) {
    return <main className="mx-auto max-w-7xl px-4 py-12"><ErrorNotice message="Product not found." /></main>;
  }
  // A route change remounts the content, so gallery, quantity and requests cannot leak between products.
  return <ProductDetailContent key={slug} slug={slug} />;
}

function ProductDetailContent({ slug }: { slug: string }) {
  const { user } = useSession();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [category, setCategory] = useState<Category | null>(null);
  const [similarModel, setSimilarModel] = useState('');
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [reviewsFailed, setReviewsFailed] = useState(false);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<PurchaseAction | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const value = await apiData<Product>(`products/${encodeURIComponent(slug)}`);
        if (!active) return;
        setProduct(value);
        setLoading(false);

        void apiData<Category[]>('categories')
          .then((items) => { if (active) setCategory(items.find((item) => item.id === value.categoryId) ?? null); })
          .catch(() => undefined);

        void apiCollection<Review>(`products/${value.id}/reviews?page=1&limit=20`)
          .then((result) => { if (active) setReviews(result.data); if (active) setReviewTotal(result.meta.total); })
          .catch(() => { if (active) setReviewsFailed(true); })
          .finally(() => { if (active) setReviewsLoaded(true); });

        void apiData<RecommendationSet>(`ai/recommendations/products/${value.id}?limit=4`)
          .then(async (recommendations) => {
            const found = await resolveActiveProducts(recommendations.items.map((item) => item.productId));
            if (active) setSimilar(recommendations.items.map((item) => found.get(item.productId)).filter((item): item is Product => item !== undefined && item.id !== value.id));
            if (active) setSimilarModel(recommendations.modelVersion);
          })
          .catch(() => { if (active) setSimilar([]); });

        void jsonData('events', 'POST', { eventType: 'PRODUCT_VIEW', productId: value.id }).catch(() => undefined);
      } catch (value) {
        if (active) {
          setError(value instanceof Error ? value.message : 'Could not load product.');
          setLoading(false);
        }
      }
    })();
    return () => { active = false; };
  }, [slug]);

  const averageRating = useMemo(
    () => reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null,
    [reviews],
  );

  async function addToCart(viewCart = false) {
    if (!product || busy || product.status !== 'ACTIVE' || product.availableQuantity < 1) return;
    if (user?.role !== 'BUYER') { setActionMessage('Sign in as a Buyer to add this product to your cart.'); return; }
    setBusy('cart');
    setActionMessage(null);
    try {
      await jsonData('cart/items', 'POST', { productId: product.id, quantity });
      setActionMessage('Added to cart.');
      void jsonData('events', 'POST', { eventType: 'ADD_TO_CART', productId: product.id }).catch(() => undefined);
      if (viewCart) router.push('/cart');
    } catch (value) {
      setActionMessage(value instanceof Error ? value.message : 'Could not add to cart.');
    } finally { setBusy(null); }
  }

  async function save() {
    if (!product || busy) return;
    if (user?.role !== 'BUYER') { setActionMessage('Sign in as a Buyer to save this product.'); return; }
    setBusy('wishlist');
    setActionMessage(null);
    try {
      await jsonData(`wishlist/${product.id}`, 'POST');
      setActionMessage('Saved to wishlist.');
      void jsonData('events', 'POST', { eventType: 'WISHLIST', productId: product.id }).catch(() => undefined);
    } catch (value) {
      setActionMessage(value instanceof Error ? value.message : 'Could not save product.');
    } finally { setBusy(null); }
  }

  if (loading) return <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"><LoadingState label="Loading product…" /></main>;
  if (error || !product) return <main className="mx-auto grid max-w-7xl gap-5 px-4 py-12 sm:px-6 lg:px-8"><ErrorNotice message={error || 'Product not found.'} /><Button asChild variant="outline"><Link href="/explore">Back to marketplace</Link></Button></main>;

  const available = Math.max(0, Math.floor(product.availableQuantity));
  const canPurchase = product.status === 'ACTIVE' && available > 0;
  const setBoundedQuantity = (value: number) => setQuantity(Math.max(1, Math.min(available || 1, Math.trunc(value) || 1)));

  return (
    <main className="tn-market-page tn-detail-page">
      <nav aria-label="Breadcrumb" className="tn-detail-back flex min-w-0 items-center gap-2 text-sm text-[var(--tradenest-text-secondary)]">
        <Link href="/explore" className="shrink-0 font-medium hover:text-[var(--tradenest-navy)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)]"><ArrowLeft className="mr-2 inline size-4" aria-hidden="true" />Back to the marketplace</Link>
        <span aria-hidden="true">/</span>
        <span className="min-w-0 truncate text-[var(--tradenest-navy)]" aria-current="page">{product.name}</span>
      </nav>

      <div className="tn-detail-grid grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start lg:gap-10">
        <ProductGallery productName={product.name} images={product.images} />

        <div className="tn-detail-info min-w-0 lg:pt-2">
          <div className="tn-detail-kicker">{category ? <Link href={`/explore?categoryId=${encodeURIComponent(category.id)}`}>{category.name}</Link> : <span>Marketplace find</span>}</div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={product.status === 'ACTIVE' ? 'success' : 'warning'}>{product.status === 'ACTIVE' ? 'Active listing' : 'Listing unavailable'}</Badge>
            <Badge tone="escrow">Secure checkout</Badge>
          </div>
          <h1 className="tn-detail-name break-words">{product.name}</h1>
          <div className="tn-detail-rating">
            {averageRating !== null ? (
              <><span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700"><Star className="size-4 fill-current" aria-hidden="true" />{averageRating.toFixed(1)}</span><a href="#product-reviews-heading">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'} shown{reviewTotal > reviews.length ? ` of ${reviewTotal} · average of shown reviews` : ''}</a></>
            ) : reviewsLoaded && !reviewsFailed ? <span className="text-sm text-[var(--tradenest-text-secondary)]">No ratings yet</span> : null}
          </div>
          <p className="tn-detail-price break-words">{formatMoney(product.price, product.currency)}</p>
          <p className="tn-detail-description whitespace-pre-wrap break-words">{product.description}</p>
          <div className="tn-detail-sku"><span>SKU</span><strong className="break-all">{product.sku}</strong></div>
          <p className={`tn-detail-stock ${canPurchase ? 'text-[var(--tradenest-success-ink)]' : 'text-[var(--tradenest-danger-ink)]'}`}><span aria-hidden="true" className="tn-detail-stock-dot" />{canPurchase ? `${available} available` : 'Currently unavailable'}</p>
          <div className="tn-detail-delivery"><Truck className="size-5 shrink-0" aria-hidden="true" /><div><strong>Shipping information</strong><span>Review shipping and order totals at checkout.</span></div></div>
          <div className="tn-detail-purchase">
            <div className="tn-detail-actions mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="shrink-0">
                <label htmlFor="product-quantity" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--tradenest-text-secondary)]">Quantity</label>
                <div className="tn-detail-quantity flex h-12 w-full items-stretch overflow-hidden rounded-[var(--tradenest-radius-control)] border border-[var(--tradenest-border-strong)] sm:w-40">
                  <button type="button" aria-label="Decrease quantity" disabled={!canPurchase || busy !== null || quantity <= 1} onClick={() => setBoundedQuantity(quantity - 1)} className="flex min-w-11 flex-1 items-center justify-center hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)] disabled:cursor-not-allowed disabled:opacity-40"><Minus className="size-4" aria-hidden="true" /></button>
                  <input id="product-quantity" type="number" inputMode="numeric" min={1} max={Math.max(1, available)} step={1} value={quantity} onChange={(event) => setBoundedQuantity(Number(event.target.value))} disabled={!canPurchase || busy !== null} className="w-12 min-w-0 border-x border-[var(--tradenest-border)] bg-white text-center text-sm font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)]" />
                  <button type="button" aria-label="Increase quantity" disabled={!canPurchase || busy !== null || quantity >= available} onClick={() => setBoundedQuantity(quantity + 1)} className="flex min-w-11 flex-1 items-center justify-center hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[var(--tradenest-focus)] disabled:cursor-not-allowed disabled:opacity-40"><Plus className="size-4" aria-hidden="true" /></button>
                </div>
              </div>
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Button size="lg" className="w-full" disabled={!canPurchase || busy !== null} onClick={() => void addToCart()}><ShoppingBag className="size-4" aria-hidden="true" />{busy === 'cart' ? 'Adding…' : 'Add to cart'}</Button>
                <Button size="lg" variant="outline" className="w-full" disabled={busy !== null} onClick={() => void save()}><Heart className="size-4" aria-hidden="true" />{busy === 'wishlist' ? 'Saving…' : 'Save'}</Button>
              </div>
            </div>
            <Button size="lg" variant="outline" className="tn-detail-buy mt-3 w-full" disabled={!canPurchase || busy !== null} onClick={() => void addToCart(true)}>Add &amp; view cart <ArrowRight className="size-4" aria-hidden="true" /></Button>
            {actionMessage ? <p role="status" aria-live="polite" className="mt-4 break-words rounded-lg bg-slate-50 px-3 py-2 text-sm text-[var(--tradenest-text-secondary)]">{actionMessage}</p> : null}
            <div className="tn-detail-protection"><ShieldCheck className="size-5 shrink-0" aria-hidden="true" /><div><strong>TradeNest payment protection</strong><span>Price and availability are checked at checkout. Follow your payment and escrow status in your order details.</span></div></div>
          </div>
        </div>
      </div>

      <section aria-labelledby="product-reviews-heading" className="tn-detail-reviews tn-market-section">
        <div className="tn-market-heading"><div><p className="tn-market-kicker">From other shoppers</p><h2 id="product-reviews-heading" tabIndex={-1}>Buyer reviews</h2>{reviewsLoaded && !reviewsFailed && reviewTotal > 0 ? <p>Showing {reviews.length} of {reviewTotal} reviews</p> : null}</div></div>
        {!reviewsLoaded ? <p role="status" className="text-sm text-[var(--tradenest-text-secondary)]">Loading reviews…</p> : reviewsFailed ? <p className="text-sm text-[var(--tradenest-text-secondary)]">Reviews are unavailable right now.</p> : reviews.length ? (
          <div className="grid gap-4 md:grid-cols-2">{reviews.map((review) => <Card key={review.id} className="tn-detail-review-card min-w-0 p-5"><div className="flex gap-1 text-amber-500" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: review.rating }, (_, index) => <Star key={index} className="size-4 fill-current" aria-hidden="true" />)}</div><p className="mt-3 break-words text-sm leading-6 text-[var(--tradenest-text-secondary)]">{review.comment || 'Rating submitted without a written comment.'}</p><p className="mt-3 text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</p></Card>)}</div>
        ) : <p className="text-sm text-[var(--tradenest-text-secondary)]">No reviews yet.</p>}
      </section>

      {similar.length ? <section aria-labelledby="similar-products-heading" className="tn-market-section"><div className="tn-market-heading"><div><p className="tn-market-kicker">More to love</p><h2 id="similar-products-heading">Thoughtful finds, just for you</h2><div className="flex items-center gap-2 text-sm text-[var(--tradenest-text-secondary)]">{similarModel === 'catalog-fallback-v1' ? 'More from the marketplace' : <><Sparkles className="size-4 text-[var(--tradenest-teal-ink)]" aria-hidden="true" /><Badge tone="ai">AI-assisted</Badge></>}</div></div><Button asChild variant="ghost"><Link href="/explore">See all <ArrowRight className="size-4" aria-hidden="true" /></Link></Button></div><div className="tn-market-product-grid">{similar.map((candidate) => <ProductCard key={candidate.id} product={candidate} />)}</div></section> : null}
    </main>
  );
}
