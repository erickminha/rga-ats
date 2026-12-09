'use client';

import { createContext, useContext, useState, useActionState, startTransition } from 'react';
import { reuseTalentsAction, saveTalentGroupAction } from '@/app/(app)/talent-search-actions';
import { btnPrimary, btnTonal, inputClass } from '@/components/form-controls';
import type { TalentFilters } from '@/lib/talent-search';

export function TalentGroupEditor({ id, name, dynamic, filters }: { id?: string; name?: string; dynamic?: boolean; filters: TalentFilters }) {
  const [state, action, pending] = useActionState(saveTalentGroupAction.bind(null, id ?? null), {});
  return <details className="rounded-field border border-line p-3">
    <summary className="cursor-pointer">{id ? 'Editar grupo selecionado' : 'Novo grupo ou segmento'}</summary>
    <form className="mt-3 grid gap-2" action={action}>
      <label className="grid gap-1">Nome do grupo <input className={inputClass} name="name" required maxLength={80} defaultValue={name} /></label>
      {!id && <label className="grid gap-1">Organização do grupo <select className={inputClass} name="kind">
        <option value="STATIC">Grupo manual</option><option value="DYNAMIC">Segmento com os filtros desta busca</option>
      </select></label>}
      {id && dynamic && Object.keys(filters).length > 0 && <label><input type="checkbox" name="applyFilters" /> Substituir regras pelos filtros desta busca</label>}
      {Object.entries(filters).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
      <button className={btnTonal} disabled={pending}>Salvar grupo</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
    </form>
  </details>;
}

type Pick = { name: string; fileId?: string };
const Selection = createContext<{
  people: Record<string, Pick>;
  include: (id: string) => void;
  busy: boolean;
  hasStage: boolean;
  toggle: (id: string, name: string) => void;
  selectFile: (id: string, fileId: string) => void;
} | null>(null);

export function PickTalent({ id, name }: { id: string; name: string }) {
  const selection = useContext(Selection);
  if (!selection) return null;
  const selected = !!selection.people[id];
  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" className={btnPrimary} disabled={selection.busy || !selection.hasStage}
      onClick={() => selection.include(id)}>Incluir no funil</button>
    <label className="flex items-center gap-1 text-xs">
      <input type="checkbox" checked={selected} disabled={selection.busy || (!selected && Object.keys(selection.people).length >= 30)}
        onChange={() => selection.toggle(id, name)} /> Selecionar para o lote
    </label>
  </div>;
}

export function SelectedResume({ id, files }: { id: string; files: { id: string; filename: string }[] }) {
  const selection = useContext(Selection);
  if (!selection?.people[id] || !files.length) return null;
  return <details><summary className="text-sm">Versões do currículo</summary>
    <select aria-label="Versão para esta vaga" className={inputClass} value={selection.people[id].fileId ?? ''}
      onChange={e => selection.selectFile(id, e.target.value)}>
      <option value="">Usar currículo principal</option>
      {files.map(file => <option key={file.id} value={file.id}>{file.filename}</option>)}
    </select></details>;
}

export function TalentReuseForm({ postingId, stages, initialStage, children }: {
  postingId: string; stages: { id: string; name: string }[]; initialStage?: string; children: React.ReactNode;
}) {
  const [people, setPeople] = useState<Record<string, Pick>>({});
  const [stageId, setStageId] = useState(initialStage ?? stages[0]?.id ?? '');
  const [state, action, pending] = useActionState(async (prev: { error?: string; message?: string }, data: FormData) => {
    try {
      const result = await reuseTalentsAction(postingId, prev, data);
      if (!result.error) {
        const sent = data.getAll('person').map(String);
        setPeople(previous => Object.fromEntries(Object.entries(previous).filter(([id]) => !sent.includes(id))));
      }
      return result;
    } catch { return { error: 'Não foi possível concluir a inclusão. Tente novamente.' }; }
  }, {});
  function toggle(id: string, name: string) {
    setPeople(previous => {
      const next = { ...previous };
      if (next[id]) delete next[id];
      else if (Object.keys(next).length < 30) next[id] = { name };
      return next;
    });
  }
  const entries = Object.entries(people);
  function selectFile(id: string, fileId: string) {
    setPeople(prev => prev[id] ? { ...prev, [id]: { ...prev[id], fileId } } : prev);
  }
  function include(id: string) {
    if (pending || !stageId) return;
    const data = new FormData();
    data.set('person', id);
    data.set('stage', stageId);
    if (people[id]?.fileId) data.set(`file:${id}`, people[id].fileId);
    startTransition(() => action(data));
  }
  return <Selection.Provider value={{ people, toggle, selectFile, include, busy: pending, hasStage: !!stageId }}>
    <form action={action} className="sticky top-0 z-20 flex flex-wrap items-end gap-2 rounded-card border border-line bg-surface p-3 shadow-lift">
      {entries.map(([id, person]) => <span key={id} hidden>
        <input type="hidden" name="person" value={id} />
        <input type="hidden" name={`file:${id}`} value={person.fileId ?? ''} />
      </span>)}
      <label className="grid gap-1 text-sm">Etapa inicial
        <select className={inputClass} name="stage" required value={stageId} disabled={pending}
          onChange={event => setStageId(event.target.value)}>
          {!stages.length && <option value="">Sem etapa disponível</option>}
          {stages.map(stage => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
        </select>
      </label>
      <button className={btnTonal} disabled={pending || !stageId || !entries.length}>Incluir selecionados ({entries.length})</button>
      {entries.length > 0 && <button type="button" className="underline text-sm" disabled={pending} onClick={() => setPeople({})}>Limpar seleção</button>}
      {pending ? <p role="status">Incluindo no funil…</p> : state.error ? <p role="alert">{state.error}</p> :
        state.message && <p role="status">{state.message}</p>}
    </form>
    {children}
  </Selection.Provider>;
}
