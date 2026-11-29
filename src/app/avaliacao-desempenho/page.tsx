import { PerformanceQuestionnaire } from '@/components/performance-questionnaire';

export const metadata = { title: 'Avaliação de desempenho', robots: { index: false, follow: false } };

export default function PerformancePage() {
  return <main className="mx-auto max-w-xl px-4 py-8"><PerformanceQuestionnaire /></main>;
}
