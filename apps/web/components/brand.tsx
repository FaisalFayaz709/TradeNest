import Link from 'next/link';
import { Store } from 'lucide-react';

export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} aria-label="TradeNest home" className="inline-flex shrink-0 items-center gap-2 rounded-lg text-[19px] font-bold tracking-[-0.04em] text-[var(--tradenest-navy)]">
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[var(--tradenest-navy)] text-white"><Store size={17} strokeWidth={2.4} aria-hidden="true" /></span>
      <span>trade<span className="font-normal text-[var(--tradenest-teal-ink)]">Nest</span></span>
    </Link>
  );
}
