import { navigation } from '@/lib/i18n/pt-BR/navigation';
import { Suspense } from 'react';
import { loadInterviewsPage } from '@/app/(app)/page-loaders';
import { canManageRecruiting, requireAuthenticatedSession } from '@/lib/session';
import { PageSkeleton } from '@/components/page-skeleton';
import { InterviewsScreen } from './screen';

export const metadata = { title: navigation.interviews };

async function InterviewsContent() {
  const [data, ctx] = await Promise.all([loadInterviewsPage(), requireAuthenticatedSession()]);
  return <InterviewsScreen data={data} canSchedule={canManageRecruiting(ctx)} />;
}

// The header + skeleton stream immediately; the data follows in the same response.
export default function InterviewsPage() {
  return (
    <Suspense fallback={<PageSkeleton title={navigation.interviews} subtitle={navigation.loadingSubtitles.interviews} />}>
      <InterviewsContent />
    </Suspense>
  );
}
