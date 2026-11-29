'use client';

import type { ReactNode } from 'react';
import { AdminGate } from '../admin-gate';
import { WorkspaceHeading } from '../workspace-primitives';

type AdminShellProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

export function AdminShell({ title, description, action, children }: AdminShellProps) {
  return (
    <AdminGate>
      <main className="mx-auto w-full min-w-0 max-w-[1380px] px-3 py-6 sm:px-6 sm:py-8 xl:px-8">
        <WorkspaceHeading kicker="Administration" title={title} description={description} actions={action} className="mb-6 sm:mb-8" />
        {children}
      </main>
    </AdminGate>
  );
}
