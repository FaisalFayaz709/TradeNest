'use client';

import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import type { Product } from '@/lib/api-types';

/** Display threshold from the UI prototype, not a server-side reorder policy. */
export function isLowStock(product: Product) {
  return product.availableQuantity < 5;
}

export function CatalogThumbnail({ product }: { product: Product }) {
  const image = product.images.find((item) => item.isPrimary) || product.images[0];
  return <span className="tn-catalog-thumbnail">{image ? <Image src={image.url} alt="" width={52} height={52} unoptimized className="size-full object-cover" /> : <ImageOff className="size-5" aria-hidden="true" />}</span>;
}

/** Export only loaded seller-owned records; neutralize spreadsheet formulas in text cells. */
export function downloadCatalogCsv(filename: string, headings: string[], rows: (string | number)[][]) {
  const encode = (cell: string | number) => {
    const value = String(cell);
    const safe = typeof cell === 'string' && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const csv = [headings, ...rows].map((row) => row.map(encode).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
