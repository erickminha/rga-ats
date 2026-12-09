import Link from 'next/link';
import { ArrowRight, Plus, Search } from 'lucide-react';
import type { loadDashboardPage } from '@/app/(app)/page-loaders';
import { PageHeader } from '@/components/page-header';
import { ApprovalQueue } from '@/components/approval-queue';
import { DashboardInterviews } from '@/components/dashboard-interviews';
import { LocalTime } from '@/components/local-time';
import { inputClass, noAutofill, surface } from '@/components/form-controls';
import { buttonClass } from '@/components/ui/button';

const number = new Intl.NumberFormat('pt-BR');

export function DashboardScreen({ data }: { data: Awaited<ReturnType<typeof loadDashboardPage>> }) {
  const queues = [
    { label: 'Tarefas para hoje', value: data.taskCount, href: '/tasks?situacao=today' },
    { label: 'Vagas publicadas ou internas', value: data.activePostingCount, href: '/postings?state=active' },
    { label: 'Participações com DISC pendente', value: data.discCount, href: '/pipeline/operacao?pending=disc' },
    { label: 'Participações com parecer pendente', value: data.opinionCount, href: '/pipeline/operacao?pending=opinion' },
  ];

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <PageHeader title="Painel de recrutamento"
        subtitle={<LocalTime date={data.today} options={{ weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' }} />}
        actions={<Link href="/postings/new" className={buttonClass({ variant: 'primary' })}><Plus /> Nova vaga</Link>} />

      <div className="grid gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className={surface + ' p-4'} aria-labelledby="filas">
          <h2 id="filas" className="mb-2 text-lg font-semibold">Filas de trabalho</h2>
          <ul className="divide-y divide-line">
            {queues.map(({ label, value, href }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-12 items-center gap-3 rounded-field px-2 py-2 text-sm hover:bg-muted">
                  <span className="flex-1 font-medium">{label}</span>
                  <strong className="tabular-nums">{number.format(value)}</strong>
                  <ArrowRight aria-hidden size={16} className="shrink-0 text-brand" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={surface + ' min-w-0 p-4'} aria-labelledby="agenda-hoje">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="agenda-hoje" className="text-lg font-semibold">Entrevistas de hoje</h2>
            <Link href="/interviews?periodo=hoje" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              Abrir agenda de hoje ({number.format(data.interviewCount)}) <ArrowRight />
            </Link>
          </div>
          {data.interviews.length > 0
            ? <DashboardInterviews interviews={data.interviews} timeZone="America/Sao_Paulo" />
            : <p className="text-sm text-ink-2">Nenhuma entrevista agendada para hoje.</p>}
        </section>

        <form method="get" action="/contacts/busca" className={surface + ' flex flex-wrap items-end gap-2 p-4 lg:col-span-2'}>
          <label className="grid min-w-40 flex-1 gap-1 text-sm font-medium">
            Buscar profissionais
            <input {...noAutofill} name="q" type="search" placeholder="Nome, cargo ou telefone" className={inputClass} />
          </label>
          <button type="submit" className={buttonClass({ variant: 'secondary' })}><Search /> Buscar talentos</button>
        </form>
        {data.isAdmin && data.pendingApprovals.length > 0 && <div className="lg:col-span-2"><ApprovalQueue items={data.pendingApprovals} /></div>}
      </div>
    </div>
  );
}
