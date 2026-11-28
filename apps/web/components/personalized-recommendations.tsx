'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useSession } from './session-provider';
import { ProductCard } from './product-card';
import { apiData, resolveActiveProducts } from '@/lib/api-client';
import type { Product } from '@/lib/api-types';
import type { RecommendationSet } from '@tradenest/contracts/ai';

/** Suggestions are buyer-only. A change of buyer remounts state, preventing stale results from appearing. */
export function PersonalizedRecommendations() {
  const { user } = useSession();
  if (user?.role !== 'BUYER') return null;
  return <BuyerRecommendations key={user.id} />;
}

function BuyerRecommendations() {
  const [products, setProducts] = useState<Product[]>([]);
  const [modelVersion, setModelVersion] = useState('');

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await apiData<RecommendationSet>('ai/recommendations?limit=8');
        const items = await resolveActiveProducts(result.items.map((item) => item.productId));
        if (!active) return;
        setProducts(result.items.flatMap((item) => {
          const product = items.get(item.productId);
          return product && product.availableQuantity > 0 ? [product] : [];
        }));
        setModelVersion(result.modelVersion);
      } catch {
        // Recommendations are optional; never block the regular marketplace.
        if (active) setProducts([]);
      }
    })();
    return () => { active = false; };
  }, []);

  if (!products.length) return null;
  const catalogMode = modelVersion === 'catalog-fallback-v1';
  return (
    <section className="tn-market-section" aria-label="Recommended products">
      <div className="tn-market-heading">
        <div>
          <p className="tn-market-kicker flex items-center gap-2"><Sparkles className="size-4" aria-hidden="true" />{catalogMode ? 'More to explore' : 'Picked for you'}</p>
          <h2>Thoughtful finds, just for you</h2>
          <p className="mt-1 text-sm text-[var(--tradenest-text-secondary)]">
            {catalogMode ? 'Available products to help you explore.' : 'Suggestions based on your activity on TradeNest.'}
          </p>
        </div>
        <Link href="/explore" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--tradenest-teal-ink)] hover:underline">See all <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
      <div className="tn-market-product-grid">
        {products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}
