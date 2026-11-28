import type { OrderStatus } from '@/lib/api-types';
import { Badge } from './ui/badge';

export function OrderBadge({ status }: { status: OrderStatus }) {
  const tone = status === 'COMPLETED'
    ? 'success'
    : status === 'CANCELLED' || status === 'REFUNDED'
      ? 'danger'
      : status === 'DISPUTED' || status === 'PENDING_PAYMENT'
        ? 'warning'
        : 'escrow';
  return <Badge tone={tone}><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />{status.replaceAll('_', ' ')}</Badge>;
}
