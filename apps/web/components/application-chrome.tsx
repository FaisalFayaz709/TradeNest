'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Brand } from './brand';
import { useSession } from './session-provider';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { WorkspaceNav, WorkspaceTopbar } from './workspace-nav';

const buyerSections = ['/explore', '/categories', '/search', '/products', '/cart', '/checkout', '/orders', '/wishlist', '/profile', '/payments'];
const within = (path: string, section: string) => path === section || path.startsWith(`${section}/`);

/** Presentation only: the existing route gates and API authorization remain authoritative. */
export function ApplicationChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useSession();
  const auth = within(pathname, '/auth');
  const workspace = user && (
    pathname === '/notifications' ||
    (user.role === 'SELLER' && within(pathname, '/seller')) ||
    (user.role === 'ADMIN' && within(pathname, '/admin')) ||
    (user.role === 'BUYER' && (pathname === '/' || buyerSections.some((section) => within(pathname, section))))
  ) ? user : null;

  // Keep the page subtree in the same position when the session resolves.
  return (
    <div className={workspace ? 'tn-workspace-grid min-h-screen' : 'min-h-screen'}>
      {workspace ? <WorkspaceNav key={workspace.id} user={workspace} pathname={pathname} /> : null}
      <div className="flex min-h-screen min-w-0 flex-col">
        {workspace ? <WorkspaceTopbar key={`${workspace.id}:${pathname}`} user={workspace} pathname={pathname} /> : auth ? <header className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-8"><Brand /><Link href="/explore" className="text-sm font-medium text-[var(--tradenest-navy)] hover:underline">Browse marketplace</Link></header> : <SiteHeader />}
        <div className="min-w-0 flex-1">{children}</div>
        {!workspace && !auth ? <SiteFooter /> : null}
      </div>
    </div>
  );
}
