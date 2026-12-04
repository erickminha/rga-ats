'use client';

import { createContext, useContext, useState, useActionState } from 'react';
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
  toggle: (id: string, name: string) => void;
  selectFile: (id: string, fileId: string) => void;
} | null>(null);

export function PickTalent({ id, name }: { id: string; name: string }) {
  const selection = useContext(Selection);
  if (!selection) return null;
  const selected = !!selection.people[id];
  return <button type="button" aria-pressed={selected} className={btnTonal}
    disabled={!selected && Object.keys(selection.people).length >= 30}
    onClick={() => selection.toggle(id, name)}>{selected ? 'Desfazer' : '+ Adicionar'}</button>;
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
  const [review, setReview] = useState(false);
  const [state, action, pending] = useActionState(async (prev: { error?: string; message?: string }, data: FormData) => {
    const result = await reuseTalentsAction(postingId, prev, data);
    if (!result.error) { setPeople({}); setReview(false); }
    return result;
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
  return <Selection.Provider value={{ people, toggle, selectFile }}>
    <div className="sticky top-0 z-20 grid gap-2 rounded-card border border-line bg-surface p-3 shadow-lift">
      <button type="button" className={btnTonal} disabled={!entries.length} onClick={() => setReview(!review)}>
        Revisar selecionados ({entries.length})
      </button>
      {review && entries.length > 0 && <form action={action} className="grid max-h-[55vh] gap-2 overflow-auto">
        {entries.map(([id, person]) => <div key={id}>
          <input type="hidden" name="person" value={id} /><input type="hidden" name={`file:${id}`} value={person.fileId ?? ''} />
          {person.name} <button type="button" className="underline" onClick={() => toggle(id, person.name)}>Remover</button>
        </div>)}
        <label>Etapa inicial <select className={inputClass} name="stage" required defaultValue={initialStage ?? stages[0]?.id}>
          {stages.map(stage => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></label>
        <button name="confirm" value="on" className={btnPrimary} disabled={pending || !stages.length}>Confirmar inclusão sem enviar mensagens</button>
      </form>}
      {state.error && <p role="alert">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}
    </div>
    {children}
  </Selection.Provider>;
}
