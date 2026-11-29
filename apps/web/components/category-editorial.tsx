import Image from 'next/image';
import { Boxes } from 'lucide-react';
import type { Category } from '@/lib/api-types';

// Illustrative imagery from the supplied UI, not an assertion of available products.
export function CategoryEditorial({ category }: { category: Category }) {
  const key = `${category.name} ${category.slug}`.toLowerCase();
  const src = /lamp|lighting/.test(key) ? '/product-table-lamp.png'
    : /textile|blanket|throw/.test(key) ? '/product-woven-throw.png'
    : /bag|accessor/.test(key) ? '/product-linen-tote.png'
    : /kitchen|tableware|drinkware/.test(key) ? '/product-ceramic-mug.png'
    : /furniture|table/.test(key) ? '/product-oak-side-table.png'
    : /candle/.test(key) ? '/product-candle-set.png'
    : /decor|ceramic|home/.test(key) ? '/product-ceramic-vase.png'
    : null;
  return <div className="tn-market-category-art" aria-hidden="true">{src ? <Image src={src} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px" className="object-cover" /> : <Boxes className="size-8 text-[var(--tradenest-teal-ink)]" />}</div>;
}
