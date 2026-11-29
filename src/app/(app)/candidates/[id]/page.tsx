import { Suspense } from 'react';
import { CandidateProfile } from '@/components/candidate-profile';
import { DrawerContent } from '@/components/drawer-host';
import PipelinePage from '@/app/(app)/pipeline/page';

export const metadata = { title: 'Candidate' };

/**
 * A candidate opened directly (a refresh, a shared link): the same drawer as
 * in-app navigation, over the pipeline. Closing it lands on the pipeline.
 */
export default async function CandidatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ secao?: string }> }) {
  const [{ id }, { secao }] = await Promise.all([params, searchParams]);
  return (
    <>
      <PipelinePage searchParams={Promise.resolve({})} />
      <DrawerContent standalone>
        {/* the drawer's own skeleton shows until the profile crossfades in */}
        <Suspense fallback={null}>
          <CandidateProfile id={id} expandOpinion={secao === 'parecer'} />
        </Suspense>
      </DrawerContent>
    </>
  );
}
