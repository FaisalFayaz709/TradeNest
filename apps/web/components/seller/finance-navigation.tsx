import Link from 'next/link';
import { CreditCard, ShieldCheck } from 'lucide-react';

export function FinanceNavigation({ active }: { active: 'payments' | 'escrow' }) {
  return <nav className="tn-tools-tabs" aria-label="Seller finance">{([{ key: 'payments', label: 'Payment summary', Icon: CreditCard }, { key: 'escrow', label: 'Escrow transactions', Icon: ShieldCheck }] as const).map(({ key, label, Icon }) => <Link key={key} href={`/seller/${key}`} aria-current={active === key ? 'page' : undefined}><Icon className="size-4" />{label}</Link>)}</nav>;
}
