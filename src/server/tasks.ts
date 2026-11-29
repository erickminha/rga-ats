import { commercialAccess } from '@/server/commercial/common';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { actorOf, emitEvent } from '@/server/events';
import { isAdmin, requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { sendPrivateEmail } from '@/server/email';
import { taskDate, taskDay, taskDateLabel } from '@/lib/task-dates';
import { readTaskChecklist, taskChecklist, taskPriorities, type TaskPriorityValue } from '@/lib/task-fields';
import { invalidatePipelineCounts } from '@/server/lists/cache';

type TaskInput = {
  title: string;
  assigneeId?: string;
  dueAt?: Date;
  details?: {
    description: string;
    priority: string;
    checklist: string;
    repeatDays: number | null;
    reminderDays: number | null;
  };
};
const dayMs = 86_400_000;

function taskData(input: TaskInput, before?: { checklist: unknown; repeatDays: number | null; reminderDays: number | null }) {
  const title = input.title.trim();
  const dueAt = input.dueAt ?? null;
  if (!title || title.length > 300 || (dueAt && !Number.isFinite(+dueAt))) throw new Error('Confira o título e o prazo da tarefa.');
  const { details } = input;
  const repeatDays = details ? details.repeatDays : before?.repeatDays;
  const reminderDays = details ? details.reminderDays : before?.reminderDays;
  if (!dueAt && (repeatDays != null || reminderDays != null)) throw new Error('Informe um prazo para recorrência ou lembrete.');
  if (!details) return { title, dueAt };
  const description = details.description.trim();
  if (description.length > 2500 || !Object.hasOwn(taskPriorities, details.priority) ||
    (repeatDays != null && (!Number.isInteger(repeatDays) || repeatDays < 1 || repeatDays > 365)) ||
    (reminderDays != null && (!Number.isInteger(reminderDays) || reminderDays < 0 || reminderDays > 90))) {
    throw new Error('Confira descrição, prioridade, recorrência e lembrete.');
  }
  return { title, dueAt, description: description || null, priority: details.priority as TaskPriorityValue,
    checklist: taskChecklist(details.checklist, readTaskChecklist(before?.checklist)), repeatDays, reminderDays };
}

function eligibleTask(orgId: string) {
  return { orgId, OR: [{ opportunityId: null }, { opportunity: { orgId, confidential: false,
    contact: { orgId, isAnonymized: false, retentionHold: false } } }] } satisfies Prisma.TaskWhereInput;
}

export function recruitingTaskScope(orgId: string) {
  return { ...eligibleTask(orgId), commercialDealId: null } satisfies Prisma.TaskWhereInput;
}

export async function taskScope(ctx: SessionContext) {
  const { orgId } = ctx;
  return { ...eligibleTask(orgId),
    AND: (await commercialAccess(ctx)).commercial
      ? [{ OR: [{ commercialDealId: null }, { commercialDeal: { orgId } }] }]
      : [{ commercialDealId: null }] } satisfies Prisma.TaskWhereInput;
}

async function taskAudit(tx: Prisma.TransactionClient, ctx: SessionContext,
  task: { id: string; title: string; opportunityId: string | null; commercialDealId: string | null }, verb: string, extra: Prisma.InputJsonObject = {}) {
  return emitEvent(tx, { orgId: ctx.orgId, ...actorOf(ctx), verb, subjectType: task.commercialDealId ? 'commercial_deal' : task.opportunityId ? 'opportunity' : 'task',
    subjectId: task.commercialDealId ?? task.opportunityId ?? task.id, payload: { taskId: task.id, title: task.title, ...extra } });
}

async function lockTask(tx: Prisma.TransactionClient, ctx: SessionContext, taskId: string, scope: Prisma.TaskWhereInput) {
  await tx.$queryRaw`SELECT id FROM "Task" WHERE id = ${taskId} AND "orgId" = ${ctx.orgId} FOR UPDATE`;
  const task = await tx.task.findFirst({ where: { id: taskId, ...scope } });
  if (!task || task.cancelledAt) throw new Error('Tarefa indisponível.');
  return task;
}

async function validateAssignee(tx: Prisma.TransactionClient, orgId: string, assigneeId?: string, commercial = false) {
  const grant = commercial ? { OR: [{ accessRole: { in: ['SUPER_ADMIN', 'ADMIN'] as ('SUPER_ADMIN' | 'ADMIN')[] } },
    { accessRole: 'TEAM_MEMBER' as const, commercialGrant: { orgId, commercial: true } }] } : {};
  if (assigneeId && !await tx.user.findFirst({ where: { id: assigneeId, orgId, deactivatedAt: null, ...grant }, select: { id: true } })) {
    throw new Error('Responsável indisponível.');
  }
}

export async function createTask(ctx: SessionContext, input: TaskInput & { opportunityId?: string; commercialDealId?: string }) {
  requireRecruitingAccess(ctx);
  const data = taskData(input);
  if (input.commercialDealId && (input.opportunityId || !(await commercialAccess(ctx)).commercial)) throw new Error('Tarefa comercial indisponível.');
  return db.$transaction(async tx => {
    if (input.commercialDealId && !await tx.commercialDeal.findFirst({ where: { id: input.commercialDealId, orgId: ctx.orgId }, select: { id: true } })) {
      throw new Error('Oportunidade comercial indisponível.');
    }
    if (input.opportunityId && !await tx.opportunity.findFirst({
      where: { id: input.opportunityId, orgId: ctx.orgId, confidential: false,
        contact: { orgId: ctx.orgId, isAnonymized: false, retentionHold: false } }, select: { id: true },
    })) throw new Error('Participação indisponível.');
    await validateAssignee(tx, ctx.orgId, input.assigneeId, !!input.commercialDealId);
    const task = await tx.task.create({ data: { ...data, orgId: ctx.orgId, opportunityId: input.opportunityId, commercialDealId: input.commercialDealId,
      assigneeId: input.assigneeId ?? ctx.userId, creatorId: ctx.userId } });
    await taskAudit(tx, ctx, task, 'task.created');
    return task;
  });
}

export async function updateTask(ctx: SessionContext, taskId: string, input: TaskInput) {
  requireRecruitingAccess(ctx);
  const scope = await taskScope(ctx);
  return db.$transaction(async tx => {
    const task = await lockTask(tx, ctx, taskId, scope);
    await validateAssignee(tx, ctx.orgId, input.assigneeId, !!task.commercialDealId);
    const data = taskData(input, task);
    const assigneeId = input.assigneeId ?? ctx.userId;
    const resetReminder = (data.dueAt?.getTime() ?? null) !== (task.dueAt?.getTime() ?? null) || assigneeId !== task.assigneeId ||
      (input.details && input.details.reminderDays !== task.reminderDays);
    const updated = await tx.task.update({ where: { id: task.id },
      data: { ...data, assigneeId, ...(resetReminder ? { remindedAt: null } : {}) } });
    await taskAudit(tx, ctx, updated, 'task.updated');
    return updated;
  });
}

export async function setTaskCompleted(ctx: SessionContext, taskId: string, completed: boolean) {
  requireRecruitingAccess(ctx);
  if (typeof completed !== 'boolean') throw new Error('Situação inválida.');
  const scope = await taskScope(ctx);
  return db.$transaction(async tx => {
    const task = await lockTask(tx, ctx, taskId, scope);
    if (completed === !!task.completedAt) return task;
    const updated = await tx.task.update({ where: { id: task.id }, data: { completedAt: completed ? new Date() : null } });
    await taskAudit(tx, ctx, task, completed ? 'task.completed' : 'task.reopened');
    if (completed && task.repeatDays && task.dueAt &&
      !await tx.task.findUnique({ where: { previousOccurrenceId: task.id }, select: { id: true } })) {
      const today = +taskDate(taskDay());
      const interval = task.repeatDays * dayMs;
      const periods = Math.max(1, Math.floor((today - +task.dueAt) / interval) + 1);
      const next = await tx.task.create({ data: {
        orgId: task.orgId, opportunityId: task.opportunityId, commercialDealId: task.commercialDealId, assigneeId: task.assigneeId, creatorId: ctx.userId,
        title: task.title, description: task.description, priority: task.priority,
        checklist: readTaskChecklist(task.checklist).map(item => ({ ...item, checked: false })),
        repeatDays: task.repeatDays, reminderDays: task.reminderDays, dueAt: new Date(+task.dueAt + periods * interval),
        previousOccurrenceId: task.id,
      } });
      await taskAudit(tx, ctx, task, 'task.repeated', { nextTaskId: next.id });
      await taskAudit(tx, ctx, next, 'task.created', { previousOccurrenceId: task.id });
    }
    return updated;
  });
}

export async function cancelTask(ctx: SessionContext, taskId: string) {
  requireRecruitingAccess(ctx);
  const scope = await taskScope(ctx);
  return db.$transaction(async tx => {
    const task = await lockTask(tx, ctx, taskId, scope);
    if (task.completedAt) throw new Error('Reabra a tarefa antes de cancelar.');
    const updated = await tx.task.update({ where: { id: task.id }, data: { cancelledAt: new Date() } });
    await taskAudit(tx, ctx, task, 'task.cancelled');
    return updated;
  });
}

export async function setTaskChecklistItem(ctx: SessionContext, taskId: string, text: string, checked: boolean) {
  requireRecruitingAccess(ctx);
  const scope = await taskScope(ctx);
  return db.$transaction(async tx => {
    const task = await lockTask(tx, ctx, taskId, scope);
    if (task.completedAt) throw new Error('Reabra a tarefa antes de alterar o checklist.');
    const checklist = readTaskChecklist(task.checklist);
    const item = checklist.find(row => row.text === text);
    if (!item || typeof checked !== 'boolean') throw new Error('Item indisponível.');
    if (item.checked === checked) return task;
    item.checked = checked;
    const updated = await tx.task.update({ where: { id: task.id }, data: { checklist } });
    await taskAudit(tx, ctx, task, 'task.checklist_updated', { checked });
    return updated;
  });
}

export async function saveTaskAutomation(ctx: SessionContext, form: FormData) {
  if (!isAdmin(ctx) || !ctx.userId) throw new Error('Acesso restrito.');
  const id = String(form.get('ruleId') ?? '');
  const stageId = String(form.get('stageId') ?? '');
  const title = String(form.get('title') ?? '').trim();
  const description = String(form.get('description') ?? '').trim();
  const assigneeId = String(form.get('assigneeId') ?? '') || null;
  const priority = String(form.get('priority') ?? 'NORMAL');
  const due = String(form.get('dueInDays') ?? '');
  const dueInDays = Number(due);
  if (!title || title.length > 300 || description.length > 2500 || !Object.hasOwn(taskPriorities, priority) ||
    !due || !Number.isInteger(dueInDays) || dueInDays < 0 || dueInDays > 365) throw new Error('Campos inválidos.');
  return db.$transaction(async tx => {
    if (!await tx.stage.findFirst({ where: { id: stageId, orgId: ctx.orgId, disabled: false }, select: { id: true } })) {
      throw new Error('Etapa indisponível.');
    }
    await validateAssignee(tx, ctx.orgId, assigneeId ?? undefined);
    const data = { stageId, title, description: description || null, assigneeId, priority: priority as TaskPriorityValue,
      dueInDays, active: form.get('active') === 'on' };
    if (id) {
      const updated = await tx.taskAutomationRule.updateMany({ where: { id, orgId: ctx.orgId }, data });
      if (!updated.count) throw new Error('Regra indisponível.');
      return;
    }
    await tx.taskAutomationRule.create({ data: { orgId: ctx.orgId, ...data } });
  });
}

export async function addStageTasks(tx: Prisma.TransactionClient, ctx: SessionContext,
  opportunityId: string, stageId: string, fallbackOwnerId: string | null) {
  const rules = await tx.taskAutomationRule.findMany({ where: { orgId: ctx.orgId, stageId, active: true },
    orderBy: { id: 'asc' } });
  if (!rules.length) return;
  const dueBase = +taskDate(taskDay());
  const owners = new Set((await tx.user.findMany({ where: { orgId: ctx.orgId, deactivatedAt: null,
    id: { in: rules.flatMap(rule => rule.assigneeId ? [rule.assigneeId] : []).concat(fallbackOwnerId ? [fallbackOwnerId] : []) } },
    select: { id: true } })).map(owner => owner.id));
  for (const rule of rules) {
    if (await tx.task.findUnique({ where: { opportunityId_automationRuleId: { opportunityId, automationRuleId: rule.id } },
      select: { id: true } })) continue;
    const assigneeId = rule.assigneeId && owners.has(rule.assigneeId) ? rule.assigneeId :
      fallbackOwnerId && owners.has(fallbackOwnerId) ? fallbackOwnerId : ctx.userId;
    const task = await tx.task.create({ data: {
      orgId: ctx.orgId, opportunityId, automationRuleId: rule.id,
      assigneeId, creatorId: ctx.userId,
      title: rule.title, description: rule.description, priority: rule.priority,
      dueAt: new Date(dueBase + rule.dueInDays * dayMs),
    } });
    await taskAudit(tx, ctx, task, 'task.created', { ruleId: rule.id });
  }
}

export async function processTaskReminders(now = new Date()) {
  const today = +taskDate(taskDay(now));
  const rows = await db.$queryRaw<{ id: string; orgId: string }[]>`
    SELECT t.id, t."orgId" FROM "Task" t
    JOIN "User" u ON u.id = t."assigneeId" AND u."orgId" = t."orgId"
    WHERE t."completedAt" IS NULL AND t."cancelledAt" IS NULL AND t."remindedAt" IS NULL
      AND t."reminderDays" IS NOT NULL AND t."dueAt" - t."reminderDays" * INTERVAL '1 day' <= ${new Date(today)}
      AND u."deactivatedAt" IS NULL AND LOWER(u.email) NOT LIKE '%.invalid'
      AND (t."opportunityId" IS NULL OR EXISTS (
        SELECT 1 FROM "Opportunity" o JOIN "Contact" c ON c.id = o."contactId" AND c."orgId" = t."orgId"
        WHERE o.id = t."opportunityId" AND o."orgId" = t."orgId" AND NOT o.confidential
          AND NOT c."isAnonymized" AND NOT c."retentionHold"
      ))
      AND (t."commercialDealId" IS NULL OR EXISTS (
        SELECT 1 FROM "CommercialDeal" d
        WHERE d.id = t."commercialDealId" AND d."orgId" = t."orgId" AND (
          u."accessRole" IN ('SUPER_ADMIN', 'ADMIN') OR (u."accessRole" = 'TEAM_MEMBER' AND EXISTS (
            SELECT 1 FROM "CommercialGrant" g WHERE g."orgId" = u."orgId" AND g."userId" = u.id AND g.commercial
          ))
        )
      ))
    ORDER BY t."dueAt" ASC, t.id ASC LIMIT 50
  `;
  let sent = 0;
  for (const row of rows) {
    const task = await db.task.findFirst({ where: { id: row.id, ...eligibleTask(row.orgId), completedAt: null, cancelledAt: null, remindedAt: null },
      include: { assignee: { select: { id: true, email: true, orgId: true, deactivatedAt: true, accessRole: true } } } });
    if (!task?.assignee || task.assignee.orgId !== row.orgId || task.assignee.deactivatedAt ||
      task.assignee.email.toLowerCase().endsWith('.invalid') || !task.dueAt || task.reminderDays == null ||
      +task.dueAt - task.reminderDays * dayMs > today) continue;
    const scope = await taskScope({ orgId: row.orgId, userId: task.assignee.id, accessRole: task.assignee.accessRole });
    const claim = await db.task.updateMany({ where: { id: task.id, ...scope, completedAt: null, cancelledAt: null, remindedAt: null,
      assigneeId: task.assigneeId, reminderDays: task.reminderDays, dueAt: task.dueAt }, data: { remindedAt: now } });
    if (!claim.count) continue;
    try {
      await sendPrivateEmail({ toEmail: task.assignee.email, subject: 'Lembrete de tarefa · RGA ATS',
        body: 'Uma tarefa atribuída a você tem prazo em ' + taskDateLabel(task.dueAt.toISOString()) + '. Abra a Central de tarefas do RGA ATS para consultar os detalhes.' });
    } catch {
      await db.task.updateMany({ where: { id: task.id, remindedAt: now }, data: { remindedAt: null } });
      continue;
    }
    await db.$transaction(async tx => {
      await emitEvent(tx, { orgId: row.orgId, actorType: 'system', verb: 'task.reminded',
        subjectType: task.commercialDealId ? 'commercial_deal' : task.opportunityId ? 'opportunity' : 'task', subjectId: task.commercialDealId ?? task.opportunityId ?? task.id, payload: { taskId: task.id } });
    });
    sent++;
  }
  return sent;
}

export async function snoozeOpportunity(
  ctx: SessionContext,
  opportunityId: string,
  until: Date | null,
) {
  const updated = await db.$transaction(async (tx) => {
    const opportunity = await tx.opportunity.findFirst({
      where: { id: opportunityId, orgId: ctx.orgId },
      include: { contact: true },
    });
    if (!opportunity) throw new Error('Opportunity not found');
    const updated = await tx.opportunity.update({
      where: { id: opportunity.id },
      data: { snoozedUntil: until },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: until ? 'opportunity.snoozed' : 'opportunity.unsnoozed',
      subjectType: 'opportunity',
      subjectId: opportunity.id,
      payload: {
        contactName: opportunity.contact.name,
        ...(until ? { until: until.toISOString() } : {}),
      },
    });
    return updated;
  });
  invalidatePipelineCounts(ctx.orgId);
  return updated;
}
