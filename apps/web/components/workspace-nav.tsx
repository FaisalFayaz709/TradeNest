'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, BarChart3, Bell, Bookmark, Box, ChevronRight, CreditCard, Gauge, Gavel, LogOut, Menu, Package, Search, Settings, ShieldCheck, ShoppingBag, ShoppingCart, Sparkles, Store, Users, Wallet, X, type LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AuthUser, UserRole } from '@/lib/api-types';
import { Brand } from './brand';
import { useSession } from './session-provider';

type WorkspaceLink = { href: string; label: string; icon: LucideIcon };

const linksByRole: Record<UserRole, readonly WorkspaceLink[]> = {
  BUYER: [
    { href: '/', label: 'Home', icon: ShoppingBag },
    { href: '/explore', label: 'Explore', icon: Store },
    { href: '/categories', label: 'Categories', icon: Box },
    { href: '/orders', label: 'My orders', icon: Package },
    { href: '/wishlist', label: 'Wishlist', icon: Bookmark },
    { href: '/cart', label: 'Cart', icon: ShoppingCart },
    { href: '/payments', label: 'Payments & escrow', icon: ShieldCheck },
  ],
  SELLER: [
    { href: '/seller', label: 'Overview', icon: Gauge },
    { href: '/seller/products', label: 'Products', icon: Box },
    { href: '/seller/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/seller/inventory', label: 'Inventory', icon: Package },
    { href: '/seller/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/seller/ai-insights', label: 'AI insights', icon: Sparkles },
    { href: '/seller/payments', label: 'Payments', icon: Wallet },
    { href: '/seller/escrow', label: 'Escrow', icon: ShieldCheck },
    { href: '/seller/disputes', label: 'Disputes', icon: Gavel },
  ],
  ADMIN: [
    { href: '/admin', label: 'Overview', icon: Gauge },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/sellers', label: 'Sellers', icon: Store },
    { href: '/admin/products', label: 'Products', icon: Box },
    { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/admin/payments', label: 'Payments', icon: CreditCard },
    { href: '/admin/escrow', label: 'Escrow', icon: Wallet },
    { href: '/admin/disputes', label: 'Disputes', icon: Gavel },
    { href: '/admin/fraud-alerts', label: 'Fraud alerts', icon: Activity },
    { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ],
};

const accountRoutes: Record<UserRole, string> = { BUYER: '/profile', SELLER: '/seller/settings', ADMIN: '/admin/settings' };
const roleNames: Record<UserRole, string> = { BUYER: 'Personal account', SELLER: 'Seller workspace', ADMIN: 'Administrator' };

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'TN';
}

function currentSection(pathname: string, role: UserRole) {
  const candidates = [...linksByRole[role], { href: accountRoutes[role], label: 'Settings' }, { href: '/notifications', label: 'Notifications' }, { href: '/search', label: 'Search' }, { href: '/checkout', label: 'Checkout' }, { href: '/products', label: 'Product details' }];
  return candidates.filter(({ href }) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))).sort((a, b) => b.href.length - a.href.length)[0];
}

const navClass = 'flex min-h-11 min-w-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-[#f5f8fa] hover:text-[var(--tradenest-navy)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tradenest-focus)]';
const iconClass = 'grid size-11 shrink-0 place-items-center rounded-lg text-[var(--tradenest-text-secondary)] hover:bg-slate-100 hover:text-[var(--tradenest-navy)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tradenest-focus)]';

type NavProps = { user: AuthUser; pathname: string; onNavigate?: () => void };

function NavigationContent({ user, pathname, onNavigate }: NavProps) {
  const router = useRouter();
  const { logout } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = currentSection(pathname, user.role);
  const settings = accountRoutes[user.role];

  async function signOut() {
    setSigningOut(true); setError(null);
    try {
      await logout();
      onNavigate?.();
      router.push('/');
      router.refresh();
    } catch {
      setError('Could not sign out. Please try again.');
    } finally { setSigningOut(false); }
  }

  function navLink({ href, label, icon: Icon }: WorkspaceLink) {
    const active = current?.href === href;
    return <Link key={href} href={href} onClick={() => onNavigate?.()} aria-current={active ? 'page' : undefined} className={`${navClass} ${active ? 'bg-[#edf4f8] font-semibold text-[var(--tradenest-navy)]' : 'text-[var(--tradenest-text-secondary)]'}`}><Icon size={18} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{label}</span></Link>;
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col gap-5">
      <div className="border-b border-[var(--tradenest-border)] px-2 pb-5"><Brand /></div>
      <Link href={settings} onClick={() => onNavigate?.()} className="flex min-w-0 items-center gap-3 rounded-[10px] border border-[var(--tradenest-border)] p-2.5 hover:bg-slate-50">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#eaf4f1] font-semibold text-[#22685d]">{initials(user.name)}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[var(--tradenest-navy)]">{user.name}</span><span className="block text-xs text-[var(--tradenest-text-secondary)]">{roleNames[user.role]}</span></span>
        <ChevronRight size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
      </Link>
      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.13em] text-[var(--tradenest-text-secondary)]">WORKSPACE</p>
        <nav aria-label="Main navigation" className="grid gap-1">{linksByRole[user.role].map(navLink)}</nav>
      </div>
      <div className="mt-auto grid gap-1 pt-3">
        <Link href={user.role === 'BUYER' ? '/payments' : user.role === 'SELLER' ? '/seller/escrow' : '/admin/escrow'} onClick={() => onNavigate?.()} className="mb-2 flex items-center gap-2 rounded-[10px] border border-[#f1e7cc] bg-[#fffaf0] p-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#fff1cf] text-[var(--tradenest-gold-ink)]"><ShieldCheck size={17} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[#5b4c2d]">TradeNest protection</span><span className="block text-[11px] text-[var(--tradenest-gold-ink)]">Payment & escrow details</span></span><ChevronRight size={14} className="shrink-0 text-[var(--tradenest-gold-ink)]" aria-hidden="true" />
        </Link>
        <nav aria-label="Account navigation" className="grid gap-1">
          {navLink({ href: settings, label: 'Settings', icon: Settings })}
          {navLink({ href: '/notifications', label: 'Notifications', icon: Bell })}
          {user.role !== 'BUYER' ? <Link href="/explore" onClick={() => onNavigate?.()} className={`${navClass} text-[var(--tradenest-text-secondary)]`}><Store size={18} aria-hidden="true" />Browse marketplace</Link> : null}
        </nav>
        <button type="button" aria-label={signingOut ? 'Signing out…' : 'Sign out'} disabled={signingOut} onClick={() => void signOut()} className="mt-2 flex min-h-11 items-center gap-3 border-t border-[var(--tradenest-border)] px-2 pt-4 text-left text-sm hover:text-[var(--tradenest-danger-ink)] disabled:opacity-60">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#d9e9e8] text-xs font-bold text-[#1e6a68]">{initials(user.name)}</span>
          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{user.name}</span><span className="block text-xs text-[var(--tradenest-text-secondary)]">{signingOut ? 'Signing out…' : 'Sign out'}</span></span><LogOut size={17} aria-hidden="true" />
        </button>
        {error ? <p role="alert" className="text-xs text-[var(--tradenest-danger-ink)]">{error}</p> : null}
      </div>
    </div>
  );
}

export function WorkspaceNav({ user, pathname }: NavProps) {
  return <aside className="tn-workspace-sidebar hidden min-w-0 border-r border-[var(--tradenest-border)] bg-white px-4 py-5 xl:block"><NavigationContent user={user} pathname={pathname} /></aside>;
}

export function WorkspaceTopbar({ user, pathname }: NavProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const current = currentSection(pathname, user.role);
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--tradenest-border)] bg-white" onKeyDown={(event) => { if (event.key === 'Escape' && open) { setOpen(false); menuRef.current?.focus(); } }}>
      <div className="flex min-h-16 min-w-0 items-center justify-between gap-2 px-3 sm:px-6 xl:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button ref={menuRef} type="button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="tn-workspace-mobile-navigation" onClick={() => setOpen(!open)} className={`${iconClass} xl:hidden`}>{open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}</button>
          <div className="flex min-w-0 items-center gap-2 text-sm text-[var(--tradenest-text-secondary)]"><span className="hidden sm:inline">Workspace</span><ChevronRight size={14} className="hidden shrink-0 text-slate-400 sm:block" aria-hidden="true" /><span className="truncate font-medium text-[var(--tradenest-navy)]">{current?.label ?? 'Workspace'}</span></div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link href="/search" aria-label="Search" className={iconClass}><Search size={19} aria-hidden="true" /></Link>
          <Link href="/notifications" aria-label="Notifications" className={iconClass}><Bell size={19} aria-hidden="true" /></Link>
          {user.role === 'BUYER' ? <Link href="/cart" aria-label="Cart" className={iconClass}><ShoppingCart size={19} aria-hidden="true" /></Link> : null}
          <Link href={accountRoutes[user.role]} aria-label="Account settings" className="ml-1 grid size-9 shrink-0 place-items-center rounded-full bg-[#d9e9e8] text-xs font-bold text-[#1e6a68]">{initials(user.name)}</Link>
        </div>
      </div>
      <div id="tn-workspace-mobile-navigation" hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-[var(--tradenest-border)] bg-white px-4 py-4 xl:hidden">
        {open ? <NavigationContent user={user} pathname={pathname} onNavigate={() => setOpen(false)} /> : null}
      </div>
    </header>
  );
}
