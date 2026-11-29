import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import type { loadInterviewsPage } from '@/app/(app)/page-loaders';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { LocalTime } from '@/components/local-time';
import { NotetakerSuggestions } from '@/components/notetaker-suggestions';
import { btnPrimary, surface } from '@/components/form-controls';
import { Avatar } from '@/components/ui/orb';
import { Badge, SectionHeader, type Tone } from '@/components/ui/primitives';

const STATE_TONES: Record<string, Tone> = {
  SCHEDULED: 'neutral',
  COMPLETED: 'positive',
  CANCELED: 'critical',
};

const stateLabels: Record<string, string> = { SCHEDULED: 'Agendada', COMPLETED: 'Concluída', CANCELED: 'Cancelada' };

export function InterviewsScreen({ data, canSchedule }: {
  data: Awaited<ReturnType<typeof loadInterviewsPage>>;
  canSchedule: boolean;
}) {
  const { upcoming, past, suggested } = data;

  const renderRow = (iv: (typeof upcoming)[number]) => (
    <Link
      key={iv.id}
      href={`/interviews/${iv.id}`}
      title="Abrir ficha da entrevista"
      className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 transition-colors duration-[120ms] hover:bg-muted/60"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={iv.contactName} size={32} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {iv.contactName}
            <span className="ml-2 font-normal text-ink-2">{iv.title}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-2">
            {iv.postingTitle ?? "Geral"}
            {iv.panelistNames.length ? ` · com ${iv.panelistNames.join(', ')}` : ''}
            {iv.location ? ` · ${iv.location}` : ''}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-xs tabular-nums text-ink-2">
          <LocalTime date={iv.startAt} />
        </span>
        <Badge tone={STATE_TONES[iv.state] ?? 'neutral'}>{stateLabels[iv.state] ?? 'Situação não informada'}</Badge>
      </div>
    </Link>
  );

  return (
    <div className="t-reveal">
      <PageHeader
        title="Entrevistas"
        subtitle="Agenda, participantes e avaliações"
        actions={canSchedule ? <Link href="/pipeline" className={btnPrimary}>Escolher candidato para entrevistar</Link> : null}
      />
      <div className="mx-6 mt-4 empty:hidden"><NotetakerSuggestions meetings={suggested} /></div>

      {upcoming.length === 0 && past.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhuma entrevista disponível"
          description={canSchedule
            ? 'Escolha uma participação no funil. Na ficha do candidato, abra Entrevistas e selecione Agendar.'
            : 'As entrevistas atribuídas ao seu perfil aparecem aqui.'}
        />
      ) : (
        <div className="mx-6 mt-4 flex flex-col gap-8 pb-8">
          <section>
            <SectionHeader title="Próximas" />
            {upcoming.length ? (
              <div className={`${surface} divide-y divide-line overflow-hidden`}>
                {upcoming.map(renderRow)}
              </div>
            ) : (
              <p className="text-sm text-ink-2">Nenhuma entrevista agendada.</p>
            )}
          </section>
          {past.length ? (
            <section>
              <SectionHeader title="Recentes" />
              <div className={`${surface} divide-y divide-line overflow-hidden`}>
                {past.map(renderRow)}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
