import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isAdmin, requireSession } from '@/lib/session';
import { taskDay } from '@/lib/task-dates';
import { admissionOpportunity, admissionScope } from '@/server/admission';
import { PageHeader } from '@/components/page-header';
import { btnPrimary, btnTonal, inputClass, surface } from '@/components/form-controls';
import { admissionAction } from './actions';

export const metadata = { title: 'Admissão e desempenho' };
const card = surface + ' grid gap-3 p-4';
const label = 'grid gap-1 text-sm';
const day = (date: Date) => date.toISOString().slice(0, 10);
const displayDate = (date: Date) => day(date).split('-').reverse().join('/');

function Action({ name, id }: { name: string; id?: string }) {
  return <><input type="hidden" name="action" value={name} />{id && <input type="hidden" name="id" value={id} />}</>;
}

export default async function AdmissionPage({ searchParams }: { searchParams: Promise<{ ficha?: string; aviso?: string; busca?: string }> }) {
  const ctx = await requireSession();
  if (!ctx.userId || !isAdmin(ctx)) notFound();
  const { orgId } = ctx;
  const { ficha, aviso, busca } = await searchParams;
  const selected = typeof ficha === 'string' ? ficha.slice(0, 100) : '';
  const query = typeof busca === 'string' ? busca.trim().slice(0, 120) : '';
  const match = query ? { name: { contains: query, mode: 'insensitive' as const } } : {};
  const today = taskDay();
  const ready = admissionOpportunity(orgId);
  const [eligible, records, templates, row] = await Promise.all([
    db.opportunity.findMany({ where: { ...ready, admission: null, contact: { ...ready.contact, ...match } },
      select: { id: true, contact: { select: { name: true } }, posting: { select: { title: true } } },
      orderBy: [{ hiredAt: 'desc' }, { id: 'desc' }], take: 50 }),
    db.admissionRecord.findMany({ where: { orgId, opportunity: { ...ready, contact: { ...ready.contact, ...match } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50, select: { id: true, startedOn: true, guaranteeUntil: true,
        opportunity: { select: { contact: { select: { name: true } }, posting: { select: { title: true } } } } } }),
    db.performanceTemplate.findMany({ where: { orgId }, orderBy: { name: 'asc' } }),
    selected ? db.admissionRecord.findFirst({
      where: { id: selected, ...admissionScope(orgId) },
      include: { opportunity: { select: { id: true, contact: { select: { name: true } },
        posting: { select: { id: true, title: true, clientCompanyId: true } } } },
        documents: { orderBy: { label: 'asc' } }, reviews: { orderBy: { cycleDays: 'asc' } },
        replacementPosting: { select: { id: true, orgId: true, title: true } },
      },
    }) : null,
  ]);
  const job = row?.opportunity.posting;
  const contracts = row && !row.startedOn && job?.clientCompanyId ? await db.commercialContract.findMany({
    where: { orgId, postingId: job.id, clientId: job.clientCompanyId, client: { orgId } }, select: { id: true, number: true },
  }) : [];
  return <div className="grid gap-4 p-5">
    <PageHeader title="Admissão e desempenho" subtitle="Registre o início efetivo, confira documentos e acompanhe os ciclos após a contratação." />
    {typeof aviso === 'string' && <p role="status" className={card}>{aviso.slice(0, 120)}</p>}
    <nav className="flex flex-wrap gap-4 text-sm">
      <Link className="underline" href="/pipeline">Abrir funil</Link>
      <Link className="underline" href="/comercial#contratos">Contratos e recebíveis</Link>
      <a className="underline" href="#modelos">Modelos de desempenho</a>
    </nav>
    <form className={card + ' sm:flex sm:items-end'}>
      <label className={label}>Pesquisar profissional<input name="busca" defaultValue={query} maxLength={120} className={inputClass} /></label>
      <button className={btnTonal}>Pesquisar</button>
    </form>
    <section className={card}>
      <h2 className="font-semibold">Abrir ficha admissional</h2>
      {eligible.length ? <form action={admissionAction} className="grid gap-2 sm:flex sm:items-end">
        <Action name="open" />
        <label className={label}>Contratação registrada<select name="opportunityId" required className={inputClass}>
          <option value="">Selecione</option>{eligible.map(item => <option value={item.id} key={item.id}>{item.contact.name} · {item.posting?.title}</option>)}
        </select></label><button className={btnPrimary}>Abrir ficha</button>
      </form> : <p className="text-sm">As contratações registradas no funil ficam disponíveis para abrir uma ficha.</p>}
      {records.length > 0 && <ul className="grid gap-2">
        {records.map(item => <li key={item.id}><Link className="text-sm underline"
          href={'/admissao?' + new URLSearchParams({ ficha: item.id, busca: query }) + '#ficha'}>
          {item.opportunity.contact.name} · {item.opportunity.posting?.title} · {item.startedOn ? 'Início em ' + displayDate(item.startedOn) : 'Início pendente'}
        </Link></li>)}
      </ul>}
    </section>
    {selected && !row && <p>Ficha indisponível.</p>}
    {row && <section id="ficha" className="grid gap-3">
      <div className={card}>
        <h2 className="break-words font-semibold">{row.opportunity.contact.name} · {job?.title}</h2>
        <Link className="text-sm underline" href={'/candidates/' + row.opportunity.id}>Abrir ficha de seleção</Link>
        {row.startedOn ? <p>Admissão efetiva em {displayDate(row.startedOn)}.</p> : <form action={admissionAction} className="grid gap-2 sm:flex sm:items-end">
          <Action name="confirm" id={row.id} />
          <label className={label}>Data do início efetivo<input name="startedOn" required type="date" max={today} className={inputClass} /></label>
          <label className={label}>Contrato<select name="contractId" defaultValue={contracts.length === 1 ? contracts[0].id : ''} className={inputClass}>
            <option value="">Sem contrato vinculado</option>
            {contracts.map(contract => <option value={contract.id} key={contract.id}>{contract.number}</option>)}
          </select></label><button className={btnPrimary}>Confirmar admissão efetiva</button>
        </form>}
      </div>
      <article className={card}>
        <h3 className="font-semibold">Checklist documental</h3>
        <form action={admissionAction} className="grid gap-2 sm:flex sm:items-end">
          <Action name="checklist" id={row.id} />
          <label className={label}>Documento necessário<input name="label" required maxLength={180} className={inputClass} /></label>
          <button className={btnTonal}>Adicionar item</button>
        </form>
        {row.documents.map(doc => <div className="grid gap-2 rounded-field border border-line p-3" key={doc.id}>
          <p className="break-words">{doc.label} · {doc.verifiedAt ? 'Conferido' : doc.fileId ? 'Recebido' : 'Pendente'}</p>
          {doc.fileId ? <>
            <a className="underline" href={'/api/admissao/documentos/' + doc.id}>Baixar PDF privado</a>
            {!doc.verifiedAt && <form action={admissionAction}>
              <Action name="verify" id={row.id} /><input type="hidden" name="documentId" value={doc.id} />
              <button className={btnTonal}>Confirmar conferência</button>
            </form>}
          </> : <form action={admissionAction} className="grid gap-2 sm:flex sm:items-end">
            <Action name="receive" id={row.id} /><input type="hidden" name="documentId" value={doc.id} />
            <label className={label}>PDF recebido<input name="file" type="file" accept="application/pdf" required className="max-w-full" /></label>
            <button className={btnTonal}>Guardar documento privado</button>
          </form>}
        </div>)}
      </article>
      <article className={card}>
        <h3 className="font-semibold">Garantia e reposição</h3>
        {!row.guaranteeUntil ? <p className="text-sm">A garantia começa na admissão efetiva quando a vaga tem contrato com cobertura definida.</p> : <>
          <p>Fim da cobertura em {displayDate(row.guaranteeUntil)} · {row.guaranteeClosedAt ? 'Encerrada' : day(row.guaranteeUntil) < today ? 'Prazo expirado' : 'Vigente'}</p>
          {row.guaranteeNote && <p className="whitespace-pre-wrap break-words">{row.guaranteeNote}</p>}
          {row.replacementPosting?.orgId === orgId && <Link className="underline" href={'/postings/' + row.replacementPosting.id}>
            {row.replacementPosting.title}</Link>}
          {!row.guaranteeClosedAt && <form action={admissionAction} className="grid gap-2">
            <input type="hidden" name="id" value={row.id} />
            <label className={label}>Motivo e referência contratual<textarea name="note" rows={2} required maxLength={1200} className={inputClass} /></label>
            {day(row.guaranteeUntil) >= today && <label className="text-sm"><input type="checkbox" name="covered" /> Confirmei cobertura de reposição sem nova cobrança.</label>}
            <div className="flex flex-wrap gap-2">
              <button className={btnTonal} name="action" value="close">Encerrar garantia</button>
              {day(row.guaranteeUntil) >= today && <button className={btnPrimary} name="action" value="replace">Gerar vaga de reposição</button>}
            </div>
          </form>}
        </>}
      </article>
      <article className={card}>
        <h3 className="font-semibold">Avaliações de desempenho</h3>
        {row.startedOn ? templates.length ? <form action={admissionAction} className="grid gap-2 sm:flex sm:items-end">
          <Action name="schedule" id={row.id} />
          <label className={label}>Modelo<select name="templateId" required className={inputClass}><option value="">Selecione</option>
            {templates.map(template => <option value={template.id} key={template.id}>{template.name}</option>)}
          </select></label><button className={btnTonal}>Programar ciclos</button>
        </form> : <a className="underline" href="#modelos">Cadastrar primeiro modelo</a> : <p className="text-sm">Confirme a data de início para programar os ciclos.</p>}
        {row.reviews.map(review => <details className="rounded-field border border-line p-3" key={review.id}>
          <summary className="cursor-pointer">Ciclo de {review.cycleDays} dias · {displayDate(review.dueOn)} · {review.managerAt && review.selfAt ? 'Concluído' : day(review.dueOn) < today ? 'Em atraso' : 'Aguardando respostas'}</summary>
          <p className="mt-2 text-sm">Relatório individual · {review.templateName}</p>
          <div className="mt-2 grid gap-3 lg:grid-cols-2">
            {(['manager', 'self'] as const).map(source => {
              const recorded = source === 'manager' ? review.managerAt : review.selfAt;
              const answers = source === 'manager' ? review.managerAnswers : review.selfAnswers;
              const title = source === 'manager' ? 'Avaliação do gestor' : 'Autoavaliação';
              return <div className="grid gap-2" key={source}><strong>{title}</strong>
                {recorded ? <dl className="grid gap-2 text-sm">
                  {review.questions.map((question, index) => <div key={index}>
                    <dt className="font-medium">{question}</dt><dd className="whitespace-pre-wrap break-words">{answers[index]}</dd>
                  </div>)}<p>Devolutiva registrada em {displayDate(recorded)}.</p>
                </dl> : <form action={admissionAction} className="grid gap-2">
                  <Action name={source} id={row.id} /><input type="hidden" name="reviewId" value={review.id} />
                  {review.questions.map((question, index) => <label className={label} key={index}>{question}
                    <textarea name={'answer-' + index} rows={2} required maxLength={1600} className={inputClass} />
                  </label>)}
                  <label className="text-sm"><input type="checkbox" required name="confirmed" /> Confirmei a origem das respostas recebidas.</label>
                  <button className={btnTonal}>Registrar devolutiva</button>
                </form>}
              </div>;
            })}
          </div>
        </details>)}
      </article>
    </section>}
    <section id="modelos" className={card}>
      <h2 className="font-semibold">Modelos de desempenho</h2>
      {templates.map(template => <details key={template.id} className="rounded-field border border-line p-3">
        <summary className="cursor-pointer">{template.name} · {template.offsets.join(', ')} dias</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm">{template.questions.join('\n')}</p>
      </details>)}
      <form action={admissionAction} className="grid gap-2">
        <Action name="template" id={row?.id} />
        <label className={label}>Nome do modelo<input name="name" maxLength={150} required className={inputClass} /></label>
        <label className={label}>Prazos em dias, separados por vírgula<input name="offsets" defaultValue="30, 45, 60, 90" required className={inputClass} /></label>
        <label className={label}>Perguntas, uma por linha<textarea name="questions" rows={3} required maxLength={4400} className={inputClass} /></label>
        <button className={btnPrimary + ' justify-self-start'}>Salvar modelo</button>
      </form>
    </section>
  </div>;
}
