import { notFound } from 'next/navigation';
import type { CommercialPricingRule, CommercialPlan } from '@prisma/client';
import { PageHeader } from '@/components/page-header';
import { db } from '@/lib/db';
import { isAdmin, requireSession } from '@/lib/session';
import { dateKey, today } from '@/server/commercial/common';
import { PricingConditions } from '../pricing-fields';
import { ActionForm } from '../action-form';
import { Check, Choice, DateField, Expand, FieldInput, Notes, Numeric, section } from '../ui';

export const metadata = { title: 'Configuração comercial' };

function RuleForm({ rule }: { rule?: CommercialPricingRule }) {
  return <ActionForm command="saveRule" label="Salvar regra" fields={rule ? { id: rule.id } : undefined}>
    <FieldInput label="Nome da regra" name="name" defaultValue={rule?.name} required />
    {rule?.feeKind === 'FIXED' ? <Choice label="Tipo da regra histórica" name="feeKind" value={rule.feeKind} options={[
      { id: 'FIXED', name: 'Valor fixo' }, { id: 'PERCENT', name: 'Percentual sobre o salário' },
    ]} /> : <input type="hidden" name="feeKind" value="PERCENT" />}
    <Numeric label={rule?.feeKind === 'FIXED' ? 'Honorários da regra (% ou R$)' : 'Percentual sobre o salário (%)'}
      name="fee" value={rule?.fee.toFixed(2)} />
    <PricingConditions input={rule ? {
      minimum: rule.minimum.toFixed(2), discount: rule.discount.toFixed(2),
      cancelRate: rule.cancelRate.toFixed(2), interviewCancelRate: rule.interviewCancelRate.toFixed(2),
      warrantyDays: rule.warrantyDays,
    } : undefined} />
    <Notes label="Condições especiais" name="terms" value={rule?.terms} optional />
    {rule?.feeKind === 'FIXED' ? <p className="text-sm text-ink-2 sm:col-span-full">
      Converta a regra histórica em percentual para disponibilizá-la em novas propostas avulsas.
    </p> : null}
    <Check label="Regra ativa" name="active" checked={rule?.active ?? true} />
  </ActionForm>;
}

function PlanForm({ plan }: { plan?: CommercialPlan }) {
  return <ActionForm command="savePlan" label="Salvar plano" fields={plan ? { id: plan.id } : undefined}>
    <FieldInput label="Nome do plano" name="name" defaultValue={plan?.name} required />
    <Numeric label="Mensalidade (R$)" name="monthlyFee" value={plan?.monthlyFee.toFixed(2)} />
    <Numeric label="Vagas por ciclo" name="vacancyLimit" value={plan?.vacancyLimit} integer />
    <Numeric label="Excedente por vaga (R$)" name="excessFee" value={plan?.excessFee.toFixed(2) ?? '0'} />
    <DateField label="Início da oferta" name="startsAt" value={dateKey(plan?.startsAt ?? today())} />
    <DateField label="Fim da oferta" name="endsAt" value={plan?.endsAt ? dateKey(plan.endsAt) : undefined} optional />
    <Check label="Permitir acúmulo da franquia não utilizada" name="carryover" checked={plan?.carryover} />
    <Check label="Oferecer renovação automática" name="autoRenew" checked={plan?.autoRenew} />
    <Notes label="Condições do plano" name="terms" value={plan?.terms} />
    <Check label="Plano disponível para novas propostas" name="active" checked={plan?.active ?? true} />
  </ActionForm>;
}

export default async function CommercialSettings() {
  const ctx = await requireSession();
  if (!isAdmin(ctx)) notFound();
  const [rules, plans, users, rates] = await Promise.all([
    db.commercialPricingRule.findMany({ where: { orgId: ctx.orgId }, orderBy: { name: 'asc' } }),
    db.commercialPlan.findMany({ where: { orgId: ctx.orgId }, orderBy: { name: 'asc' } }),
    db.user.findMany({ where: { orgId: ctx.orgId, deactivatedAt: null, accessRole: 'TEAM_MEMBER' },
      orderBy: { name: 'asc' }, select: { id: true, name: true, commercialGrant: true } }),
    db.commercialTaxRate.findMany({ where: { orgId: ctx.orgId }, orderBy: { startsAt: 'desc' } }),
  ]);
  return <>
    <PageHeader title="Configuração comercial" subtitle="Regras comerciais, planos recorrentes, acessos e estimativas." />
    <div className="grid gap-4 px-4 pb-8 sm:px-6">
      <section className={section}>
        <h2 className="text-lg font-semibold">Precificação</h2>
        <p className="text-sm text-ink-2">Os percentuais das regras ativas aparecem na lista de honorários das propostas avulsas.</p>
        <Expand title="Nova regra"><RuleForm /></Expand>
        {rules.map(rule => <Expand key={rule.id} title={rule.name + (rule.active ? '' : ' · Inativa')}><RuleForm rule={rule} /></Expand>)}
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Planos mensais</h2>
        <Expand title="Novo plano"><PlanForm /></Expand>
        {plans.map(plan => <Expand key={plan.id} title={plan.name + (plan.active ? '' : ' · Inativo')}><PlanForm plan={plan} /></Expand>)}
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Permissões</h2>
        <p className="text-sm text-ink-2">Administradores têm acesso às duas áreas. Conceda acessos independentes aos membros da equipe.</p>
        {users.length ? users.map(user => <Expand key={user.id} title={user.name}>
          <ActionForm command="saveGrant" label="Salvar permissões" fields={{ userId: user.id }}>
            <Check label="Operações comerciais" name="commercial" checked={user.commercialGrant?.commercial} />
            <Check label="Operações financeiras" name="finance" checked={user.commercialGrant?.finance} />
          </ActionForm>
        </Expand>) : <p className="text-sm text-ink-2">Nenhum membro ativo para configurar.</p>}
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold">Estimativa de impostos</h2>
        <p className="text-sm text-ink-2">A alíquota vale para pagamentos recebidos a partir da data informada até a próxima vigência cadastrada.</p>
        <ActionForm command="saveTaxRate" label="Salvar alíquota">
          <DateField label="Início da vigência" name="startsAt" value={dateKey(today())} />
          <Numeric label="Alíquota estimada (%)" name="rate" />
        </ActionForm>
        {rates.map(rate => <p key={dateKey(rate.startsAt)} className="text-sm">{dateKey(rate.startsAt)} · {rate.rate.toFixed(2)}%</p>)}
      </section>
    </div>
  </>;
}
