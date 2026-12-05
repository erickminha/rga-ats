'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { refineMiningAction } from '@/app/(app)/contacts/busca/actions';
import { btnTonal, inputClass } from '@/components/form-controls';
import { buttonClass } from '@/components/ui/button';

export function MiningAssistant({ postingId, title, location, workplace, requirements, query, applied, initialMode }: {
  postingId: string; title: string; location: string | null; workplace: string; requirements: string[]; query: string; applied: string; initialMode: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(!!initialMode);
  const [request, setRequest] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, start] = useTransition();
  function search(criteria: string, mode: string) {
    const params = new URLSearchParams(query);
    for (const key of ['after','inicio','todos']) params.delete(key);
    params.set('posting', postingId); params.set('assistida','1');
    params.set('q',criteria); params.set('miningMode',mode);
    router.push('/contacts/busca?' + params.toString(), { scroll: false });
  }
  return <section className="rga-card grid gap-3 p-4">
    <button type="button" className={buttonClass({ variant: 'primary' })} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Recolher assistente de mineração' : 'Encontrar candidatos com IA'}</button>
    {open && <>
      <div className="rounded-lg bg-muted p-3">
        <h2 className="font-semibold">Vamos encontrar profissionais para esta vaga</h2>
        <p className="text-sm">{title} · {location || 'Localidade não informada'} · {workplace}</p>
        {requirements.length ? <><p className="mt-2 text-sm font-medium">Critérios cadastrados</p><ul className="list-disc pl-5 text-sm">{requirements.slice(0,8).map((r,i) => <li key={i}>{r}</li>)}</ul></> : <p className="text-sm">Sem requisitos adicionais cadastrados.</p>}
        <p className="mt-2 text-sm">Vou pesquisar as evidências profissionais disponíveis. O que você deseja priorizar?</p>
      </div>
      {initialMode && <div className="flex flex-wrap items-center gap-2">
        <p role="status" className="text-sm">Pesquisa e evidências locais. {applied && 'Critérios adicionais: ' + applied}</p>
        {applied && <button type="button" className={btnTonal} disabled={pending} onClick={() => search('', 'local')}>Remover refinamento</button>}
      </div>}
      <form className="grid gap-2" action={() => start(async () => {
        setNotice('');
        try {
          const result = await refineMiningAction(postingId, request);
          if ('error' in result) { setNotice(result.error ?? 'Não foi possível interpretar.'); return; }
          setNotice(result.mode === 'ai' ? 'Critérios interpretados. Consultando o banco local.' : 'Interpretação externa não utilizada. Consultando critérios locais.');
          search(result.criteria, result.mode);
        } catch { setNotice('Não foi possível concluir a solicitação. Tente a busca pelos critérios da vaga.'); }
      })}>
        <label className="grid gap-1 text-sm">Refinar em linguagem natural
          <textarea className={inputClass} rows={2} required maxLength={300} value={request} onChange={e => setRequest(e.target.value)} placeholder="Ex.: priorize emissão de notas fiscais e Excel"/>
        </label>
        <p className="text-xs text-ink-2">Use somente competências e atividades, sem nomes ou dados pessoais. A interpretação externa recebe apenas termos de um vocabulário profissional permitido; os currículos são pesquisados localmente.</p>
        <button disabled={pending || !request.trim()} className={buttonClass({ variant: 'primary' })}>{pending ? 'Interpretando critérios…' : 'Refinar com IA'}</button>
      </form>
      <button type="button" disabled={pending} className={btnTonal} onClick={() => search('', 'local')}>Buscar pelos critérios da vaga</button>
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </>}
  </section>;
}
