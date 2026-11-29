'use client';

import type { ReactNode } from 'react';
import { SellerGate } from '../seller-gate';
import { WorkspaceHeading } from '../workspace-primitives';

type SellerShellProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  hideHeading?: boolean;
  children: ReactNode;
};

export function SellerShell({ title, description, action, hideHeading = false, children }: SellerShellProps) {
  return (
    <SellerGate>
      <main className="mx-auto w-full min-w-0 max-w-[1380px] px-3 py-6 sm:px-6 sm:py-8 xl:px-8">
        {hideHeading ? <h1 className="sr-only">{title}</h1> : <WorkspaceHeading kicker="Seller workspace" title={title} description={description} actions={action} className="mb-6 sm:mb-8" />}
        {children}
      </main>
    </SellerGate>
  );
}
