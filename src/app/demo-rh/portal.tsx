'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, RotateCcw, Megaphone } from 'lucide-react';
import { RgaDashboard, RgaJobs, RgaTalents, RgaTasks, RgaInterviews } from '@/components/ui/rga-icons';
import { Hero, heroAction } from './hero';
import { Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { inputClass } from '@/components/form-controls';
import { initial, br, today, person, pending, apply, type Company, type Action } from './model';
import { Jobs } from './jobs';

function useDemo() {
  const [companies, setCompanies] = useState(initial);
  const [index, setIndex] = useState(0);
  const [persona, setPersona] = useState(companies[0].people[0].id);
  const [revision, setRevision] = useState(0);
  function select(i: number, list = companies) {
    setIndex(i);
    setPersona(list[i].people[0].id);
    setRevision((v) => v + 1);
  }
  function reset() {
    if (!confirm('Descartar as alterações das duas empresas?')) return;
    const list = initial();
    setCompanies(list);
    select(0, list);
  }
  return {
    companies,
    index,
    persona,
    setPersona,
    revision,
    select,
    reset,
    replace: (company: Company) => setCompanies(companies.map((c) => (c.id === company.id ? company : c))),
  };
}
const Context = createContext<ReturnType<typeof useDemo> | null>(null);
export function Session({ children }: { children: ReactNode }) {
  const value = useDemo();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
const menu = [
  { path: 'empresa', label: 'Painel RH', icon: RgaDashboard },
  { path: 'empresa/vagas', label: 'Vagas', icon: RgaJobs },
  { path: 'colaborador', label: 'Colaborador', icon: RgaTalents },
];
export function Portal({ route }: { route: 'empresa' | 'empresa/vagas' | 'colaborador' }) {
  const state = useContext(Context)!;
  const { companies, index, persona, revision } = state;
  const c = companies[index],
    personal = route === 'colaborador';
  const p = person(c, persona);
  function dispatch(action: Action) {
    state.replace(apply(c, personal ? 'colaborador' : 'empresa', action));
  }
  return (
    <div className="rga-workspace flex min-h-screen flex-col md:flex-row">
      <aside className="rga-sidebar sticky top-0 z-20 flex shrink-0 flex-col gap-2 p-3 md:h-dvh md:w-60 md:gap-6 md:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 md:px-2">
          <div className="flex items-center gap-3">
            <span className="rga-display hidden size-11 place-items-center rounded-xl bg-[#1581c9] text-sm font-bold text-white md:grid">
              RGA
            </span>
            <div>
              <span className="rga-display block text-lg font-semibold text-white">RGA RH</span>
              <span className="hidden text-xs text-[#dae5f2] md:block">{c.name}</span>
            </div>
          </div>
          <span className="rounded-lg bg-[#6c336e] px-2 py-1.5 text-xs font-bold text-white md:mt-2">
            Demonstração • dados fictícios
          </span>
        </div>
        <nav aria-label="Visão do portal" className="grid grid-cols-3 gap-1 md:grid-cols-1">
          {menu.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              prefetch={false}
              href={'/demo-rh/' + path}
              aria-current={route === path ? 'page' : undefined}
              className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-bold hover:bg-[#304560] md:flex-row md:gap-3 md:px-3 md:py-3 md:text-sm"
            >
              <Icon size={22} />
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main id="rga-main" className="min-w-0 flex-1 text-ink">
        <div className="mx-auto max-w-[1600px] space-y-5 px-4 pb-8 pt-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-44 flex-1 text-sm">
              Empresa
              <select className={inputClass} value={index} onChange={(e) => state.select(Number(e.target.value))}>
                {companies.map((co, i) => (
                  <option key={co.id} value={i}>
                    {co.name}
                  </option>
                ))}
              </select>
            </label>
            {personal && (
              <label className="min-w-44 flex-1 text-sm">
                Persona
                <select className={inputClass} value={persona} onChange={(e) => state.setPersona(e.target.value)}>
                  {c.people.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Button onClick={state.reset}>
              <RotateCcw size={15} />
              Reiniciar
            </Button>
            <p className="self-center text-xs text-ink-2">
              Recarregar descarta as alterações.
              <br />
              Use apenas dados fictícios.
            </p>
          </div>
          <section className="space-y-5 [overflow-wrap:anywhere]" key={revision + ':' + persona + route}>
            {personal ? (
              p ? (
                <>
                  <Hero
                    company={c.name}
                    title={'Olá, ' + p.name}
                    description={[p.role, c.teams.find((t) => t.id === p.teamId)?.title]
                      .filter(Boolean)
                      .join(' · ')}
                  />
                  <Card className="rga-card space-y-4 p-5">
                    <h2 className="flex items-center gap-2 text-lg font-semibold">
                      <Megaphone className="text-brand" size={20} />
                      Comunicados
                    </h2>
                    {c.notices.map((n) => (
                      <p className="border-t border-line pt-4" key={n}>
                        {n}
                      </p>
                    ))}
                  </Card>
                </>
              ) : (
                <p>Perfil indisponível.</p>
              )
            ) : route === 'empresa' ? (
              <Dashboard c={c} />
            ) : (
              <Jobs c={c} dispatch={dispatch} />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Dashboard({ c }: { c: Company }) {
  const [selected, setSelected] = useState('Agenda');
  const events = c.agenda.filter((a) => a.date >= today);
  const cards = [
    {
      label: 'Vagas',
      icon: RgaJobs,
      tone: 'bg-[#e7f4fc] text-brand',
      hint: 'Processos de seleção',
      rows: c.jobs.map((j) => j.title + ' · ' + j.quantity + ' posição(ões)'),
    },
    ...(['Admissões previstas', 'Férias'] as const).map((kind, i) => ({
      label: kind,
      icon: i ? RgaInterviews : RgaTalents,
      tone: i ? 'bg-[#e7f4fc] text-brand' : 'bg-[#f4eaf5] text-[#6c336e]',
      hint: i ? 'Saídas programadas' : 'Entradas na equipe',
      rows: events.filter((a) => a.kind === kind).map((a) => br(a.date) + ' · ' + a.name),
    })),
    {
      label: 'Pendências',
      icon: RgaTasks,
      tone: 'bg-[#fff5d2] text-[#80580b]',
      hint: 'Finalistas aguardando decisão',
      rows: c.jobs.flatMap((j) => pending(j).map((f) => f.name + ' · ' + j.title)),
    },
  ];
  const rows =
    cards.find((card) => card.label === selected)?.rows ??
    events.map((a) => br(a.date) + ' · ' + a.kind + ' · ' + a.name);
  return (
    <>
      <Hero
        company={c.name}
        title="Visão geral"
        description="Acompanhe as vagas, as decisões pendentes e a agenda da equipe."
      >
        <Link className={heroAction} href="/demo-rh/empresa/vagas" prefetch={false}>
          Gerenciar vagas <ArrowUpRight size={18} />
        </Link>
      </Hero>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(({ label, icon: Icon, rows, tone, hint }) => (
          <button
            key={label}
            aria-pressed={selected === label}
            onClick={() => setSelected(label)}
            className="rga-card flex flex-col gap-3 p-4 text-left hover:shadow-lift aria-pressed:outline-2 aria-pressed:outline-brand"
          >
            <span className="flex w-full items-center justify-between">
              <span className={'grid size-10 place-items-center rounded-xl ' + tone}>
                <Icon size={27} strokeWidth={1.65} />
              </span>
              <ArrowUpRight size={18} className="text-ink-2" />
            </span>
            <span className="text-sm font-bold text-ink-2">
              {label}
              <strong className="rga-display mt-1 block text-3xl font-semibold tabular-nums text-ink">
                {rows.length}
              </strong>
            </span>
            <span className="text-xs text-ink-2">{hint}</span>
          </button>
        ))}
      </div>
      <Card className="rga-card space-y-4 p-5">
        <h2 className="text-lg font-semibold">{selected}</h2>
        {rows.length ? (
          rows.map((row) => (
            <p key={row} className="border-t border-line pt-3">
              {row}
            </p>
          ))
        ) : (
          <p>Nenhum item.</p>
        )}
        {selected !== 'Agenda' && <Button onClick={() => setSelected('Agenda')}>Ver agenda</Button>}
      </Card>
    </>
  );
}
