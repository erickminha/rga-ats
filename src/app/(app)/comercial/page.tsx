import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CommercialStage, type Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/session';
import { firstParams, type SearchParams } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { badge, btnSecondary } from '@/components/form-controls';
import { commercialAccess } from '@/server/commercial/common';
import { localDate } from '@/server/commercial/documents';
import { ActionForm } from './action-form';
import { Choice, DateField, FieldInput, Pager, section, stages } from './ui';

export const metadata = { title: 'Central comercial' };
const size = 25;

export default async function CommercialPage({ searchParams }: {
  searchParams: SearchParams;
}) {
  const ctx = await requireSession();
  if (!(await commercialAccess(ctx)).commercial) redirect('/comercial/financeiro');
  const { stage, company, q: raw, page: rawPage } = await firstParams(searchParams);
  const q = (raw ?? '').trim().slice(0, 100);
  const selected = Object.values(CommercialStage).find(key => key === stage);
  const where: Prisma.CommercialDealWhereInput = {
    orgId: ctx.orgId, stage: selected, companyId: company || undefined,
    ...(q ? { title: { contains: q, mode: 'insensitive' } } : {}),
  };
  const [companies, owners, total] = await Promise.all([
    db.clientCompany.findMany({ where: { orgId: ctx.orgId }, select: { id: true, name: true, active: true }, orderBy: { name: 'asc' } }),
    db.user.findMany({ where: { orgId: ctx.orgId, deactivatedAt: null, OR: [{ accessRole: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      { accessRole: 'TEAM_MEMBER', commercialGrant: { orgId: ctx.orgId, commercial: true } }] }, select: { id: true, name: true },
      orderBy: { name: 'asc' } }),
    db.commercialDeal.count({ where }),
  ]);
  const page = Math.min(/^\d{1,6}$/.test(rawPage ?? '') ? Math.max(1, Number(rawPage)) : 1, Math.max(1, Math.ceil(total / size)));
  const deals = await db.commercialDeal.findMany({
    where, select: { id: true, title: true, stage: true, expectedCloseAt: true, company: { select: { name: true } }, owner: { select: { name: true } } },
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * size, take: size,
  });
  const activeCompanies = companies.filter(item => item.active);
  const stageOptions = Object.entries(stages).map(([id, name]) => ({ id, name }));
  const href = (next: number) => '/comercial?' + new URLSearchParams({ q, stage: selected ?? '', company: company ?? '', page: String(next) });
  return <>
    <PageHeader title="Central comercial" subtitle="Prospecção, propostas e contratos de serviços de recrutamento."
      actions={<Link href="/clients/new" className={btnSecondary}>Cadastrar empresa</Link>} />
    <div className="grid gap-4 px-4 pb-8 sm:px-6">
      <section className={section}>
        <h2 className="text-lg font-semibold">Nova oportunidade comercial</h2>
        {activeCompanies.length ? <ActionForm command="saveDeal" label="Criar oportunidade">
          <FieldInput label="Título da oportunidade" name="title" maxLength={250} required />
          <Choice label="Empresa" name="companyId" options={activeCompanies} value={company} empty="Selecione a empresa" required />
          <Choice label="Responsável comercial" name="ownerId" options={owners} value={ctx.userId} required />
          <Choice label="Etapa inicial" name="stage" options={stageOptions.slice(0, 2)} />
          <DateField label="Previsão de fechamento" name="expectedCloseAt" optional />
        </ActionForm> : <p>Cadastre uma empresa ativa para iniciar uma oportunidade.</p>}
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Oportunidades</h2>
        <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FieldInput label="Buscar oportunidade" name="q" type="search" defaultValue={q} />
          <Choice label="Etapa" name="stage" options={stageOptions} value={selected} empty="Todas" />
          <Choice label="Filtrar empresa" name="company" options={companies} value={company} empty="Todas" />
          <button className={btnSecondary}>Filtrar</button>
        </form>
        {deals.length ? <ul className="divide-y divide-line">
          {deals.map(deal => <li key={deal.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
            <div className="min-w-0">
              <Link className="break-words font-semibold underline underline-offset-2" href={'/comercial/' + deal.id}>{deal.title}</Link>
              <p className="text-sm text-ink-2">{deal.company.name} · {deal.owner.name}
                {deal.expectedCloseAt ? ' · Previsão ' + localDate(deal.expectedCloseAt) : ''}</p>
            </div>
            <span className={badge}>{stages[deal.stage]}</span>
          </li>)}
        </ul> : <p className="text-sm text-ink-2">Nenhuma oportunidade nesta seleção.</p>}
        <Pager page={page} total={total} size={size} href={href} />
      </section>
    </div>
  </>;
}
