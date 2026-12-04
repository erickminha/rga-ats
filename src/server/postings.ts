import { lockPostingForEdit, mayEditPostingDetails } from '@/server/posting-policy';
import { PostingState, type Commitment, type Prisma, type WorkplaceType } from '@prisma/client';
import type { AdFields } from '@/lib/rga-productivity';
import { postingContent } from '@/lib/public-careers';
import { db } from '@/lib/db';
import { actorOf, emitEvent } from '@/server/events';
import { closePendingApprovals, requestApproval } from '@/server/approvals';
import { isAdmin, requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { lockClientWrites } from '@/server/client-companies';
import { invalidateListMeta, invalidatePipelineCounts } from '@/server/lists/cache';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 64);
}

export type CreatePostingInput = {
  title: string;
  departmentId?: string;
  clientCompanyId?: string;
  location?: string;
  workplaceType: WorkplaceType;
  commitment: Commitment;
  fixedSalaryCents?: number | null;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  description?: string;
  advertisement?: AdFields;
  requirements?: string[];
};

export async function createPosting(ctx: SessionContext, input: CreatePostingInput) {
  requireRecruitingAccess(ctx);
  const baseSlug = slugify(input.title) || 'role';
  const existing = await db.posting.findUnique({
    where: { orgId_slug: { orgId: ctx.orgId, slug: baseSlug } },
  });
  const slug = existing ? `${baseSlug}-${Math.random().toString(36).slice(2, 7)}` : baseSlug;

  if (input.departmentId) {
    const dept = await db.department.findFirst({
      where: { id: input.departmentId, orgId: ctx.orgId },
    });
    if (!dept) throw new Error('Department not found');
  }
  const created = await db.$transaction(async (tx) => {
    if (input.clientCompanyId) {
      await lockClientWrites(tx, ctx.orgId);
      const client = await tx.clientCompany.findFirst({
        where: { id: input.clientCompanyId, orgId: ctx.orgId, active: true }, select: { id: true },
      });
      if (!client) throw new Error('Client not found');
    }
    const posting = await tx.posting.create({
      data: {
        orgId: ctx.orgId,
        slug,
        title: input.title,
        departmentId: input.departmentId || null,
        clientCompanyId: input.clientCompanyId || null,
        location: input.location || null,
        workplaceType: input.workplaceType,
        commitment: input.commitment,
        fixedSalaryCents: input.fixedSalaryCents,
        salaryMin: input.salaryMin ?? null,
        salaryMax: input.salaryMax ?? null,
        salaryCurrency: input.salaryCurrency || null,
        content: input.description || input.advertisement || input.requirements ? { ...(input.description ? { description: input.description } : {}), ...(input.advertisement ? { advertisement: input.advertisement } : {}), ...(input.requirements ? { requirements: input.requirements } : {}) } as Prisma.InputJsonObject : undefined,
        // whoever opens the role owns it until someone hands it over
        ownerId: ctx.userId ?? null,
      },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: 'posting.created',
      subjectType: 'posting',
      subjectId: posting.id,
      payload: { title: posting.title },
    });
    return posting;
  });
  invalidateListMeta(ctx.orgId);
  return created;
}

export class PostingEditError extends Error {}

export async function updatePostingDetails(
  ctx: SessionContext,
  postingId: string,
  input: Omit<CreatePostingInput, 'departmentId' | 'clientCompanyId'>,
) {
  requireRecruitingAccess(ctx);
  const posting = await db.$transaction(async (tx) => {
    // Serialize changes to content with the client identity and approval paths.
    await lockClientWrites(tx, ctx.orgId);
    const current = await lockPostingForEdit(tx, ctx, postingId);
    if (!current) throw new PostingEditError('Vaga não encontrada.');
    if (!mayEditPostingDetails(ctx, current.state, current.org.requirePostingApproval)) {
      throw new PostingEditError('Somente administradores podem editar vagas publicadas quando a aprovação está ativa.');
    }
    const data = {
      title: input.title,
      location: input.location ?? null,
      workplaceType: input.workplaceType,
      commitment: input.commitment,
      fixedSalaryCents: input.fixedSalaryCents === undefined ? current.fixedSalaryCents : input.fixedSalaryCents,
      salaryMin: input.salaryMin ?? null,
      salaryMax: input.salaryMax ?? null,
      salaryCurrency: input.salaryCurrency ?? null,
    };
    const description = input.description ?? '';
    const content = postingContent(current.content);
    if (Object.keys(data).every((key) => data[key as keyof typeof data] === current[key as keyof typeof data])
      && description === (content.description ?? '') && (input.advertisement === undefined || JSON.stringify(input.advertisement) === JSON.stringify(content.advertisement ?? {})) && (input.requirements === undefined || JSON.stringify(input.requirements) === JSON.stringify(content.requirements ?? []))) return current;
    const updated = await tx.posting.update({
      where: { id: postingId, orgId: ctx.orgId },
      data: { ...data, content: { ...content, description, ...(input.advertisement !== undefined ? { advertisement: input.advertisement } : {}), ...(input.requirements !== undefined ? { requirements: input.requirements } : {}) } as Prisma.InputJsonObject },
      include: { org: { select: { slug: true, requirePostingApproval: true } } },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId, ...actorOf(ctx), verb: 'posting.updated', subjectType: 'posting', subjectId: postingId,
      payload: { title: updated.title },
    });
    return updated;
  });
  invalidateListMeta(ctx.orgId);
  return posting;
}

export async function setPostingState(ctx: SessionContext, postingId: string, state: PostingState) {
  requireRecruitingAccess(ctx);
  if (!Object.hasOwn(PostingState, state)) throw new Error('Situação da vaga inválida.');
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Posting" WHERE id = ${postingId} AND "orgId" = ${ctx.orgId} FOR NO KEY UPDATE`;
    const posting = await tx.posting.findFirst({
      where: { id: postingId, orgId: ctx.orgId },
    });
    if (!posting) throw new Error('Posting not found');

    // Approval chain: when the org requires it, a member's "publish"
    // becomes a request — only admins can take a posting live.
    const admin = isAdmin(ctx);
    if (!admin && posting.state === 'PENDING_APPROVAL' && state !== 'PUBLISHED' && state !== 'PENDING_APPROVAL') {
      throw new Error('Somente administradores podem resolver a aprovação de uma vaga.');
    }
    let effective = state;
    let verb =
      state === 'PUBLISHED'
        ? 'posting.published'
        : state === 'CLOSED'
          ? 'posting.closed'
          : 'posting.state_changed';
    if (state === 'PUBLISHED' && !admin) {
      const org = await tx.organization.findUnique({
        where: { id: ctx.orgId },
        select: { requirePostingApproval: true },
      });
      if (org?.requirePostingApproval) {
        effective = 'PENDING_APPROVAL';
        verb = 'posting.approval_requested';
      }
    }
    if (state === 'PUBLISHED' && admin && posting.state === 'PENDING_APPROVAL') {
      verb = 'posting.approved';
    }
    if (state === 'DRAFT' && admin && posting.state === 'PENDING_APPROVAL') {
      verb = 'posting.approval_rejected';
    }

    if (effective === 'PENDING_APPROVAL') {
      await requestApproval(tx, {
        orgId: ctx.orgId,
        actor: ctx,
        subjectType: 'POSTING',
        subjectId: posting.id,
        title: posting.title,
        href: `/postings/${posting.id}`,
      });
    } else if (posting.state === 'PENDING_APPROVAL') {
      await closePendingApprovals(tx, {
        orgId: ctx.orgId,
        actor: ctx,
        subjectType: 'POSTING',
        subjectId: posting.id,
        state: effective === 'PUBLISHED' ? 'APPROVED' : 'REJECTED',
      });
    }

    const updated = await tx.posting.update({
      where: { id: posting.id },
      data: { state: effective },
    });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb,
      subjectType: 'posting',
      subjectId: posting.id,
      payload: { title: posting.title, from: posting.state, to: effective },
    });
    return updated;
  });
}

export function listPostings(ctx: SessionContext) {
  return db.posting.findMany({
    // The filtered _count is faster as a separate query than as a join.
    relationLoadStrategy: 'query',
    where: { orgId: ctx.orgId },
    orderBy: [{ state: 'asc' }, { createdAt: 'desc' }],
    include: {
      department: true,
      clientCompany: true,
      _count: { select: { opportunities: { where: { status: 'ACTIVE' } } } },
    },
  });
}

/** Hand a role to a recruiter (or to nobody, with null). Both must be in the org. */
export async function setPostingOwner(ctx: SessionContext, postingId: string, ownerId: string | null) {
  requireRecruitingAccess(ctx);
  const [posting, owner] = await Promise.all([
    db.posting.findFirst({ where: { id: postingId, orgId: ctx.orgId }, select: { id: true, title: true } }),
    ownerId
      ? db.user.findFirst({ where: { id: ownerId, orgId: ctx.orgId, deactivatedAt: null }, select: { id: true, name: true } })
      : null,
  ]);
  if (!posting) throw new Error('Posting not found');
  if (ownerId && !owner) throw new Error('That teammate isn’t in this workspace.');
  await db.$transaction(async (tx) => {
    await tx.posting.update({ where: { id: posting.id }, data: { ownerId } });
    await emitEvent(tx, {
      orgId: ctx.orgId,
      ...actorOf(ctx),
      verb: 'posting.owner_changed',
      subjectType: 'posting',
      subjectId: posting.id,
      payload: { title: posting.title, owner: owner?.name ?? null },
    });
  });
  invalidatePipelineCounts(ctx.orgId);
}
