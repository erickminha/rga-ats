import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { isAdmin, type SessionContext } from '@/lib/session';
import { taskDate, taskDay } from '@/lib/task-dates';
import { actorOf, emitEvent } from '@/server/events';

export type Area = 'commercial' | 'finance';
export class CommercialError extends Error {}

export function requireValue<T>(value: T, message = 'Registro indisponível.'): NonNullable<T> {
  if (value == null || value === false) throw new CommercialError(message);
  return value;
}

export async function commercialAccess(ctx: SessionContext) {
  if (!ctx.userId) return { commercial: false, finance: false };
  if (isAdmin(ctx)) return { commercial: true, finance: true };
  if (ctx.accessRole !== 'TEAM_MEMBER') return { commercial: false, finance: false };
  return await db.commercialGrant.findFirst({
    where: { orgId: ctx.orgId, userId: ctx.userId, user: { orgId: ctx.orgId, deactivatedAt: null, accessRole: 'TEAM_MEMBER' } },
    select: { commercial: true, finance: true },
  }) ?? { commercial: false, finance: false };
}

export async function requireCommercial(ctx: SessionContext, area: Area) {
  if (!(await commercialAccess(ctx))[area]) throw new CommercialError('Seu perfil não tem acesso a esta operação.');
}

export function orgContract(orgId: string) {
  return { orgId, proposal: { deal: { orgId } } };
}

export function audit(tx: Prisma.TransactionClient, ctx: SessionContext, verb: string, subjectId: string, payload?: Prisma.InputJsonValue) {
  const actor = ctx.userId || ctx.apiKeyId ? actorOf(ctx) : { actorType: 'system' as const };
  return emitEvent(tx, { orgId: ctx.orgId, ...actor, verb, subjectType: verb.split('.')[0], subjectId, payload });
}

export async function nextNumber(tx: Prisma.TransactionClient, orgId: string, kind: 'proposal' | 'contract') {
  const counter = await tx.commercialCounter.upsert({
    where: { orgId_kind: { orgId, kind } }, create: { orgId, kind, value: 1 }, update: { value: { increment: 1 } },
  });
  return counter.value;
}

export function transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return retry();
  async function retry() {
    for (let attempt = 0; ; attempt++) {
      try {
        return await db.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2034' || attempt === 3) throw error;
      }
    }
  }
}

export function text(form: FormData, field: string, label: string, limit = 250, optional = false) {
  const raw = form.get(field);
  const value = typeof raw === 'string' ? raw.trim() : '';
  if ((!value && !optional) || value.length > limit) throw new CommercialError(`Confira o campo ${label} (até ${limit} caracteres).`);
  return value;
}

export function integer(form: FormData, field: string, label: string, min: number, max: number) {
  const value = text(form, field, label, 10);
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || parsed < min || parsed > max) throw new CommercialError(`Informe ${label} de ${min} a ${max}.`);
  return parsed;
}

export function decimal(form: FormData, field: string, label: string, max = '9999999999.99') {
  const value = text(form, field, label, 16).replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw new CommercialError(`Informe ${label} com até duas casas decimais.`);
  const parsed = new Prisma.Decimal(value);
  if (parsed.gt(max)) throw new CommercialError(`Valor acima do limite para ${label}.`);
  return parsed;
}

export function date(form: FormData, field: string, label: string) {
  try {
    return taskDate(text(form, field, label, 10));
  } catch {
    throw new CommercialError(`Informe uma data válida para ${label}.`);
  }
}

export function today() { return taskDate(taskDay()); }
export function dateKey(date: Date) { return date.toISOString().slice(0, 10); }

export function addDays(day: Date, count: number) {
  const result = new Date(day);
  result.setUTCDate(result.getUTCDate() + count);
  return result;
}

/** Preserve the original day when crossing a shorter month. */
export function addMonths(day: Date, count: number) {
  const result = new Date(day);
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + count);
  const last = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day.getUTCDate(), last));
  return result;
}

export function calculatePrice({ salary, fee, feeKind, vacancyCount, minimum, discount }: {
  salary: Prisma.Decimal; fee: Prisma.Decimal; feeKind: 'PERCENT' | 'FIXED'; vacancyCount: number;
  minimum: Prisma.Decimal; discount: Prisma.Decimal;
}) {
  const perVacancy = feeKind === 'FIXED' ? fee : salary.mul(fee).div(100);
  const base = Prisma.Decimal.max(perVacancy.mul(vacancyCount), minimum).toDecimalPlaces(2);
  if (discount.gt(base)) throw new CommercialError('O desconto deve ser menor ou igual ao valor do serviço.');
  return base.minus(discount);
}

export type PlanTerms = {
  name: string;
  monthlyFee: string;
  vacancyLimit: number;
  carryover: boolean;
  autoRenew: boolean;
  excessFee: string;
  terms: string;
};

export function planTerms(value: Prisma.JsonValue | null) {
  return value as PlanTerms | null;
}

export function documentNumber(prefix: string, number: number) {
  return prefix + '-' + String(number).padStart(6, '0');
}
