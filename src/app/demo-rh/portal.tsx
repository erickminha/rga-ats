'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BriefcaseBusiness, CalendarDays, MessagesSquare, Palmtree } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { Button, buttonClass } from '@/components/ui/button';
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
  ['empresa', 'Painel RH'],
  ['empresa/vagas', 'Vagas'],
  ['colaborador', 'Colaborador'],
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
    <main className="mx-auto max-w-6xl space-y-6 px-4 pb-12 text-ink sm:px-8">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-1 bg-canvas py-3">
        <strong className="text-lg text-brand">RGA RH</strong>
        <span className="rounded-full bg-ink px-3 py-2 text-xs text-surface">Demonstração • dados fictícios</span>
      </header>
      <Card className="space-y-4 p-4">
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
          <Button onClick={state.reset}>Reiniciar</Button>
        </div>
        <p className="text-sm text-ink-2">Ao recarregar, você perde as alterações. Use apenas dados fictícios.</p>
      </Card>
      <nav aria-label="Visão do portal" className="flex flex-wrap gap-1">
        {menu.map(([path, label]) => (
          <Link
            key={path}
            prefetch={false}
            href={'/demo-rh/' + path}
            aria-current={route === path ? 'page' : undefined}
            className={buttonClass({ variant: route === path ? 'primary' : 'ghost', size: 'sm' })}
          >
            {label}
          </Link>
        ))}
      </nav>
      <section className="space-y-5 [overflow-wrap:anywhere]" key={revision + ':' + persona + route}>
        <p className="text-sm text-ink-2">
          {c.name} · {br(today)}
        </p>
        {personal ? (
          p ? (
            <>
              <h1 className="text-3xl">Olá, {p.name}</h1>
              <p>
                {p.role} · {c.teams.find((t) => t.id === p.teamId)?.title}
              </p>
              <Card className="space-y-4 p-5">
                <h2 className="text-lg font-medium">Comunicados</h2>
                {c.notices.map((n) => (
                  <p key={n}>{n}</p>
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
    </main>
  );
}

function Dashboard({ c }: { c: Company }) {
  const [selected, setSelected] = useState('Agenda');
  const events = c.agenda.filter((a) => a.date >= today);
  const cards = [
    {
      label: 'Vagas',
      icon: BriefcaseBusiness,
      rows: c.jobs.map((j) => j.title + ' · ' + j.quantity + ' posição(ões)'),
    },
    ...(['Admissões previstas', 'Férias'] as const).map((kind, i) => ({
      label: kind,
      icon: i ? Palmtree : CalendarDays,
      rows: events.filter((a) => a.kind === kind).map((a) => br(a.date) + ' · ' + a.name),
    })),
    {
      label: 'Pendências',
      icon: MessagesSquare,
      rows: c.jobs.flatMap((j) => pending(j).map((f) => f.name + ' · ' + j.title)),
    },
  ];
  const rows =
    cards.find((card) => card.label === selected)?.rows ??
    events.map((a) => br(a.date) + ' · ' + a.kind + ' · ' + a.name);
  return (
    <>
      <h1 className="text-3xl">Visão geral</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(({ label, icon: Icon, rows }) => (
          <button
            key={label}
            aria-pressed={selected === label}
            onClick={() => setSelected(label)}
            className="rounded-2xl bg-surface p-4 text-left hover:bg-muted aria-pressed:ring-2 aria-pressed:ring-brand"
          >
            <Icon className="mb-4 text-brand" size={22} />
            <strong className="block text-3xl">{rows.length}</strong>
            {label}
          </button>
        ))}
      </div>
      <Card className="space-y-4 p-5">
        <h2 className="text-xl">{selected}</h2>
        {rows.length ? (
          rows.map((row) => (
            <p key={row} className="border-t border-line pt-3">
              {row}
            </p>
          ))
        ) : (
          <p>Nenhum item.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {selected !== 'Agenda' && <Button onClick={() => setSelected('Agenda')}>Ver agenda</Button>}
          <Link className={buttonClass()} href="/demo-rh/empresa/vagas" prefetch={false}>
            Gerenciar vagas →
          </Link>
        </div>
      </Card>
    </>
  );
}
