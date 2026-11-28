import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Search, ShieldCheck, ShoppingBag, Store, Truck } from 'lucide-react';
import { CatalogGrid } from '@/components/catalog-grid';
import { HomeCategories } from '@/components/home-categories';
import { HomeMarketPreview } from '@/components/home-market-preview';
import { PersonalizedRecommendations } from '@/components/personalized-recommendations';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Find Your Next Great Find',
  description: 'Browse TradeNest products from independent sellers, discover categories, and shop with clear order information.',
};

export default function HomePage() {
  return (
    <main className="tn-market-page">
      <section className="tn-market-hero" aria-labelledby="market-hero-title">
        <div className="tn-market-hero-copy">
          <p className="tn-market-kicker">The good things market</p>
          <h1 id="market-hero-title">Find your kind<br />of <em>wonderful.</em></h1>
          <p>Thoughtful things from independent sellers. Discover something you love, with order and payment details you can follow.</p>
          <Button asChild className="mt-6"><Link href="#market-products">Find your next favorite <ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
        </div>
        <div className="tn-market-hero-art">
          <Image src="/tradenest-editorial.png" alt="Editorial still life featuring a blue ceramic vase" fill sizes="(max-width: 820px) 100vw, 50vw" priority />
          <div className="tn-market-hero-caption"><span>TRADENEST · EDITORIAL</span><strong>Made for the everyday.</strong></div>
          <div className="tn-market-seal"><ShieldCheck className="size-5" aria-hidden="true" /><span>Order<br />protection</span></div>
        </div>
      </section>
      <section className="tn-market-trust" aria-label="Shopping information">
        <div><ShieldCheck aria-hidden="true" /><span><strong>Payment protection</strong><small>Follow your payment and escrow status.</small></span></div>
        <div><Store aria-hidden="true" /><span><strong>Independent sellers</strong><small>Discover goods from marketplace shops.</small></span></div>
        <div><Truck aria-hidden="true" /><span><strong>Track every order</strong><small>Follow your order from checkout to delivery.</small></span></div>
      </section>
      <section className="tn-market-section" id="market-products" aria-labelledby="home-products-title">
        <div className="tn-market-heading">
          <div><p className="tn-market-kicker">The marketplace</p><h2 id="home-products-title">Good things, gathered.</h2><p>Discover pieces worth making room for.</p></div>
          <Button asChild variant="outline"><Link href="/cart"><ShoppingBag className="size-4" aria-hidden="true" /> Your bag</Link></Button>
        </div>
        <div className="tn-market-home-controls">
          <form action="/search" method="GET" role="search" className="tn-market-home-search">
            <Search className="size-4 shrink-0 text-[var(--tradenest-text-secondary)]" aria-hidden="true" />
            <label htmlFor="home-product-search" className="sr-only">Search products</label>
            <input id="home-product-search" name="q" type="search" maxLength={200} placeholder="Find something lovely" />
            <Button type="submit" size="sm">Search products</Button>
          </form>
          <Link href="/explore" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--tradenest-teal-ink)] hover:underline">Explore marketplace <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <CatalogGrid pageSize={8} />
      </section>
      <section className="tn-market-section" aria-labelledby="home-categories-title">
        <div className="tn-market-heading"><div><p className="tn-market-kicker">Find your corner</p><h2 id="home-categories-title">Shop by category</h2></div><Link href="/categories" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--tradenest-teal-ink)] hover:underline">All categories <ArrowRight className="size-4" aria-hidden="true" /></Link></div>
        <HomeCategories />
      </section>
      <PersonalizedRecommendations />
      <section className="tn-market-section" aria-label="Marketplace preview"><HomeMarketPreview /></section>
      <section className="tn-market-maker-note" aria-labelledby="home-seller-title">
        <span className="tn-market-maker-icon"><Store className="size-6" aria-hidden="true" /></span>
        <div><p className="tn-market-kicker">Good people, good things</p><h2 id="home-seller-title">Every piece has a person behind it.</h2><p>Already selling? Manage your products, inventory and orders in your seller workspace.</p></div>
        <Button asChild variant="outline"><Link href="/seller">Seller workspace <ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
      </section>
    </main>
  );
}
