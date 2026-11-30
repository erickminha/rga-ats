import { db } from '@/lib/db';
import { type SessionContext } from '@/lib/session';
import { audit, CommercialError, dateKey, documentNumber, orgContract, requireCommercial, requireValue, text, today, transaction } from './common';
import { money, proposalPdf } from './documents';
import { requireSalaryPercentage, transitionProposal } from './deals';

function resendConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  return key && from && process.env.NODE_ENV === 'production' ? { key, from } : null;
}

export function commercialResendAvailable() { return resendConfig() !== null; }

export function billingMessage(company: string, label: string, balance: Parameters<typeof money>[0], due: Date) {
  return `Olá, equipe da ${company}. A RGA identificou um saldo de ${money(balance)} referente a ${label.toLowerCase()}, com vencimento em ${dateKey(due).split('-').reverse().join('/')}. Poderiam confirmar a previsão do pagamento? Se o pagamento já foi realizado, por favor nos avisem para conferência. Obrigado, equipe RGA.`;
}

function validEmail(email: string | null | undefined) { return !!email && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email); }
function phoneNumber(phone: string | null) {
  const digits = phone?.replace(/\D/g, '') ?? '';
  return digits.length === 10 || digits.length === 11 ? '55' + digits : digits;
}

async function sendResend(id: string, destination: string, subject: string, message: string, attachment?: { filename: string; data: Buffer }) {
  const config = requireValue(resendConfig(), 'Resend indisponível neste ambiente.');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json', 'Idempotency-Key': 'rga-5d/' + id },
      body: JSON.stringify({ from: config.from, to: [destination], subject, text: message,
        ...(attachment ? { attachments: [{ filename: attachment.filename, content: attachment.data.toString('base64') }] } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return null;
    const result: { id?: unknown } = await response.json();
    return typeof result.id === 'string' ? result.id : null;
  } catch {
    return null;
  }
}

export async function contactReceivable(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'finance');
  const receivableId = text(form, 'receivableId', 'parcela');
  const requestId = text(form, 'requestId', 'identificador da tentativa');
  const kind = form.get('channel');
  if (kind !== 'EMAIL' && kind !== 'WHATSAPP' && kind !== 'NEGOTIATION') throw new CommercialError('Escolha o canal da cobrança.');
  const message = text(form, 'message', 'mensagem ou registro da negociação', 3000);
  const { attempt, destination, created } = await transaction(async tx => {
    const item = requireValue(await tx.commercialReceivable.findFirst({ where: { id: receivableId, contract: orgContract(ctx.orgId) },
      include: { contract: { include: { proposal: { include: { deal: { include: { company: true, contact: true } } } } } } } }));
    const { company, contact, companyId } = item.contract.proposal.deal;
    const linkedContact = contact?.clientCompanyId === companyId ? contact : null;
    const existing = await tx.commercialContactAttempt.findUnique({ where: { orgId_requestId: { orgId: ctx.orgId, requestId } } });
    if (existing) {
      if (existing.kind !== kind || existing.receivableId !== receivableId || existing.message !== message) {
        throw new CommercialError('Identificador já usado com outros dados.');
      }
      return { attempt: existing, destination: existing.destination, created: false };
    }
    if (kind !== 'NEGOTIATION' && item.balance.isZero()) throw new CommercialError('A parcela não tem saldo em aberto.');
    const destination = kind === 'EMAIL' ? (linkedContact?.email ?? company.email)
      : kind === 'WHATSAPP' ? phoneNumber(linkedContact?.whatsapp ?? company.whatsapp ?? company.phone) : null;
    if (kind === 'WHATSAPP' && !/^\d{10,15}$/.test(destination ?? '')) throw new CommercialError('Cadastre um WhatsApp válido no contato ou na empresa.');
    if (kind === 'EMAIL' && !validEmail(destination)) throw new CommercialError('Cadastre um e-mail válido no contato ou na empresa.');
    if (kind === 'EMAIL' && !commercialResendAvailable()) throw new CommercialError('Resend indisponível. O administrador deve configurar RESEND_API_KEY e EMAIL_FROM.');
    const attempt = await tx.commercialContactAttempt.create({ data: {
      orgId: ctx.orgId, receivableId, requestId, kind, status: kind === 'EMAIL' ? 'PENDING' : kind === 'WHATSAPP' ? 'OPENED' : 'NOTED',
      destination, message, actorId: ctx.userId!,
    } });
    await audit(tx, ctx, 'commercial_receivable.contact', receivableId, { attemptId: attempt.id, kind, status: attempt.status });
    return { attempt, destination, created: true };
  });
  if (kind === 'WHATSAPP') return { url: 'https://wa.me/' + destination + '?text=' + encodeURIComponent(message) };
  if (kind === 'NEGOTIATION') return { message: 'Negociação registrada.' };
  // A repeated browser submission returns the existing attempt, while a new
  // explicitly submitted attempt receives a new Resend idempotency key.
  if (!created) {
    if (attempt.status === 'SUBMITTED') return { message: 'Envio aceito pela Resend.' };
    if (attempt.status === 'PENDING') throw new CommercialError('Esta tentativa está pendente. Confira o histórico antes de repetir.');
    throw new CommercialError('A tentativa anterior falhou. Inicie um novo envio se necessário.');
  }
  const providerId = await sendResend(attempt.id, destination!, 'RGA | Acompanhamento de pagamento', message);
  await transaction(async tx => {
    const status = providerId ? 'SUBMITTED' : 'FAILED';
    await tx.commercialContactAttempt.update({ where: { id: attempt.id }, data: { status, providerId } });
    await audit(tx, ctx, 'commercial_receivable.delivery', receivableId, { attemptId: attempt.id, status });
  });
  if (!providerId) throw new CommercialError('A Resend não confirmou a solicitação. A tentativa foi registrada no histórico.');
  return { message: 'Envio aceito pela Resend.' };
}

export async function sendProposal(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'proposalId', 'proposta');
  const requestId = text(form, 'requestId', 'identificador do envio');
  const message = text(form, 'message', 'mensagem', 3000);
  if (!commercialResendAvailable()) throw new CommercialError('Resend indisponível. O administrador deve configurar RESEND_API_KEY e EMAIL_FROM.');
  const { proposal, attempt, created } = await transaction(async tx => {
    const proposal = requireValue(await tx.commercialProposal.findFirst({ where: { id, deal: { orgId: ctx.orgId } } }));
    const existing = await tx.commercialContactAttempt.findUnique({ where: { orgId_requestId: { orgId: ctx.orgId, requestId } } });
    if (existing) {
      if (existing.proposalId !== id || existing.kind !== 'PROPOSAL_EMAIL' || existing.message !== message) {
        throw new CommercialError('Identificador já usado com outros dados.');
      }
      return { proposal, attempt: existing, created: false };
    }
    const latest = await tx.commercialProposal.findFirst({
      where: { dealId: proposal.dealId, number: proposal.number }, orderBy: { version: 'desc' }, select: { id: true },
    });
    if (latest?.id !== id || proposal.status !== 'DRAFT' || proposal.validUntil < today()) {
      throw new CommercialError('Envie o rascunho mais recente de uma proposta válida.');
    }
    requireSalaryPercentage(proposal);
    if (await tx.commercialContactAttempt.findFirst({ where: { orgId: ctx.orgId, proposalId: id, status: { in: ['PENDING', 'SUBMITTED'] } } })) {
      throw new CommercialError('A proposta já tem um envio registrado ou em andamento.');
    }
    if (await tx.commercialProposal.findFirst({ where: { dealId: proposal.dealId, status: 'ACCEPTED' } })) {
      throw new CommercialError('Esta oportunidade já tem uma proposta aceita.');
    }
    if (!validEmail(proposal.clientEmail)) throw new CommercialError('O e-mail do cliente está ausente ou inválido nesta proposta.');
    const attempt = await tx.commercialContactAttempt.create({ data: {
      orgId: ctx.orgId, proposalId: id, requestId, kind: 'PROPOSAL_EMAIL', status: 'PENDING',
      destination: proposal.clientEmail, message, actorId: ctx.userId!,
    } });
    await audit(tx, ctx, 'commercial_proposal.delivery', id, { attemptId: attempt.id, status: attempt.status });
    return { proposal, attempt, created: true };
  });
  if (!created) {
    if (attempt.status === 'SUBMITTED') return;
    throw new CommercialError('Consulte a tentativa anterior no histórico da proposta.');
  }
  let providerId: string | null = null;
  try {
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.orgId }, select: { name: true } });
    const attachment = await proposalPdf(proposal, org.name);
    providerId = await sendResend(attempt.id, proposal.clientEmail!, 'RGA | Proposta ' + documentNumber('PROP', proposal.number), message, attachment);
  } finally {
    await transaction(async tx => {
      const status = providerId ? 'SUBMITTED' : 'FAILED';
      await tx.commercialContactAttempt.update({ where: { id: attempt.id }, data: { status, providerId } });
      await audit(tx, ctx, 'commercial_proposal.delivery', id, { attemptId: attempt.id, status });
      if (providerId) {
        await tx.commercialProposal.updateMany({ where: { id, status: 'DRAFT' }, data: { status: 'SENT' } });
        await tx.commercialDeal.updateMany({ where: { id: proposal.dealId, stage: { in: ['PROSPECTING', 'NEGOTIATION', 'REFUSED'] } },
          data: { stage: 'SENT' } });
      }
    });
  }
  if (!providerId) throw new CommercialError('A Resend não confirmou a solicitação. A tentativa foi registrada no histórico.');
}

export async function registerExternalSend(ctx: SessionContext, form: FormData) {
  await requireCommercial(ctx, 'commercial');
  const id = text(form, 'proposalId', 'proposta');
  const note = text(form, 'note', 'canal e evidência do envio', 3000);
  return transaction(async tx => {
    const proposal = requireValue(await tx.commercialProposal.findFirst({ where: { id, deal: { orgId: ctx.orgId } } }));
    if (proposal.status === 'SENT') return;
    await transitionProposal(tx, ctx, proposal, 'SENT');
    await audit(tx, ctx, 'commercial_proposal.external_send', id, { note });
  });
}
