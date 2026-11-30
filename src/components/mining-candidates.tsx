import Link from 'next/link';
import { OriginalResume } from '@/components/original-resume';
import { ResumePreview } from '@/components/resume-preview';
import type { MiningEvidence, MiningResult } from '@/server/rga-assistant';

const status: Record<MiningEvidence['status'], string> = {
  found: 'Evidência profissional localizada',
  mention: 'Menção que precisa de confirmação',
  negative: 'Declaração explícita de que não atende',
  missing: 'Não localizado nos dados disponíveis',
};

const context = { practice: 'Prática relatada', mention: 'Interesse ou menção', unclear: 'Contexto inconclusivo' };

export function MiningCandidates({ result, linked, onOpenSource }: {
  result: MiningResult; linked?: ReadonlySet<string>; onOpenSource?: () => void;
}) {
  if (!result.candidates.length) return <p>Nenhum perfil autorizado encontrado para estes critérios.</p>;
  return <div className="grid min-w-0 gap-3">
    {result.candidates.map(person => <article className="rga-card grid min-w-0 gap-2 p-4 text-sm" key={person.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="break-words font-semibold"><Link className="underline" onClick={onOpenSource} href={'/contacts/' + person.id}>{person.name}</Link></h2>
        {linked && (linked.has(person.id) ? <span>Já vinculado à vaga</span> :
          <label><input type="checkbox" name="person" value={person.id} /> Selecionar para a vaga</label>)}
      </div>
      <p className="break-words">{[person.headline, person.city, person.state].filter(Boolean).join(' · ') || 'Cargo e localidade sem cadastro'}</p>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link className="underline" onClick={onOpenSource} href={'/contacts/' + person.id + '#texto-cv'}>Consultar Texto CV</Link>
        {person.resumeFileId ? <ResumePreview fileId={person.resumeFileId} /> : <OriginalResume contactId={person.id} />}
      </div>
      <dl className="grid gap-2">
        {person.evidence.map(e => <div key={e.requirement} className="min-w-0 rounded-field border border-line p-2">
          <dt className="break-words font-medium">{e.requirement}</dt>
          <dd className="mt-1 break-words">{status[e.status]}</dd>
          {e.snippet && <dd className="mt-1 whitespace-pre-wrap break-words text-ink-2">{e.source} · “{e.snippet}”</dd>}
          {e.groqContext && <dd className="mt-1 text-xs text-ink-2">Leitura do trecho pelo Groq · {context[e.groqContext]}</dd>}
        </div>)}
      </dl>
    </article>)}
  </div>;
}
