import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Brand } from './brand';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--tradenest-border)] bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Brand />
          <p className="mt-3 max-w-sm text-sm leading-6 text-[var(--tradenest-text-secondary)]">Discover thoughtful finds from independent sellers, with clear order and payment information.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--tradenest-navy)]">Marketplace</p>
          <div className="mt-3 grid gap-2 text-sm text-[var(--tradenest-text-secondary)]"><Link href="/explore">Explore products</Link><Link href="/categories">Categories</Link><Link href="/search">Search</Link></div>
        </div>
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[var(--tradenest-navy)]"><ShieldCheck className="size-4 text-[var(--tradenest-gold-ink)]" aria-hidden="true" />Shop with confidence</p>
          <p className="mt-3 text-sm leading-6 text-[var(--tradenest-text-secondary)]">Review your order, payment and delivery status at each step of your purchase.</p>
        </div>
      </div>
    </footer>
  );
}
