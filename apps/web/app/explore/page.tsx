import { Suspense } from 'react';
import { LoadingState } from '@/components/loading-state';
import { PageShell } from '@/components/page-shell';
import { ExploreQueryGrid } from './explore-query';

export default function ExplorePage() {
  return (
    <PageShell eyebrow="The marketplace" title="Good things, gathered." description="Find your kind of wonderful. Browse by category or search for something specific.">
      <Suspense fallback={<LoadingState label="Loading marketplace…" />}>
        <ExploreQueryGrid />
      </Suspense>
    </PageShell>
  );
}
