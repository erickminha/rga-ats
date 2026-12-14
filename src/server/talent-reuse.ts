import type { Opportunity } from '@prisma/client';
import { stageEntry, inviteOnEntry } from './stage-automation';
import { assistantProvider } from './assistant-provider';
import { resumeParserConfig } from './resume-parse/config';
import { structuredResume } from './resume-upload';
import { availableStageWhere } from '@/server/stages';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { lockIdentifiableContact } from '@/server/contact-lock';
import { actorOf, emitEvent } from '@/server/events';
import { invalidateContactCounts, invalidatePipelineCounts } from '@/server/lists/cache';
import { TalentProfileError } from '@/server/talent-profile';

type Selection = { id: string; fileId?: string };
export const talentReuseLimit = 30;

export async function reuseTalents(ctx: SessionContext, postingId: string, stageId: string, people: Selection[]) {
  requireRecruitingAccess(ctx);
  if (!people.length || people.length > talentReuseLimit || new Set(people.map((p) => p.id)).size !== people.length) {
    throw new TalentProfileError('Selecione de 1 a 30 profissionais distintos.');
  }
  // Extract only the chosen, consented versions. Never hold a lock during Groq I/O.
  const extracted = new Map<string, { text: string; data: Awaited<ReturnType<typeof structuredResume>> }>();
  const { orgId } = ctx;
  if (assistantProvider()?.provider === 'groq' || resumeParserConfig().state === 'on') {
    const valid = await db.posting.count({ where: { id: postingId, orgId, state: { not: 'CLOSED' } } });
    if (!valid) throw new TalentProfileError('Vaga indisponível.');
    const selected = new Map(people.map((person) => [person.id, person.fileId]));
    const contacts = await db.contact.findMany({
      where: {
        orgId,
        id: { in: [...selected.keys()] },
        isAnonymized: false,
        retentionHold: false,
        consents: { some: { orgId, purpose: 'PROFILE_STORAGE', withdrawnAt: null } },
        opportunities: { none: { orgId, OR: [{ confidential: true }, { postingId }] } },
      },
      select: { id: true, resumeFileId: true },
    });
    const versions = contacts.flatMap((c) => {
      const id = selected.get(c.id) || c.resumeFileId;
      return id ? [{ id, contactId: c.id }] : [];
    });
    if (versions.length) {
      const files = await db.storedFile.findMany({
        where: { orgId, OR: versions, resumeVersion: true, deletePendingAt: null, resumeContent: { not: null } },
        select: { id: true, resumeContent: true, parsed: true },
      });
      for (const file of files)
        if (file.resumeContent && !file.parsed)
          extracted.set(file.id, { text: file.resumeContent, data: await structuredResume(orgId, file.resumeContent) });
    }
  }
  const { result, invites } = await db.$transaction(
    async (tx) => {
      const [posting] = await tx.$queryRaw<{ id: string; title: string }[]>`
      SELECT id, title FROM "Posting" WHERE id = ${postingId} AND "orgId" = ${ctx.orgId} AND state <> 'CLOSED' FOR SHARE
    `;
      if (!posting) throw new TalentProfileError('Vaga indisponível para receber candidatos.');
      const stage = await tx.stage.findFirst({
        where: { ...availableStageWhere(ctx.orgId, postingId), id: stageId, type: { not: 'HIRED' } },
      });
      if (!stage) throw new TalentProfileError('Escolha uma etapa inicial anterior à contratação.');
      const invites: Opportunity[] = [];
      const result = { created: 0, alreadyLinked: 0, unavailable: 0, invalidFile: 0 };
      for (const person of [...people].sort((a, b) => a.id.localeCompare(b.id))) {
        if (!(await lockIdentifiableContact(tx, ctx.orgId, person.id))) {
          result.unavailable++;
          continue;
        }
        const contact = await tx.contact.findFirst({
          where: {
            id: person.id,
            orgId: ctx.orgId,
            isAnonymized: false,
            retentionHold: false,
            opportunities: { none: { orgId: ctx.orgId, confidential: true } },
            consents: { some: { orgId: ctx.orgId, purpose: 'PROFILE_STORAGE', withdrawnAt: null } },
          },
          select: { id: true, resumeFileId: true },
        });
        if (!contact) {
          result.unavailable++;
          continue;
        }
        if (
          await tx.opportunity.findFirst({
            where: { orgId: ctx.orgId, contactId: person.id, postingId },
            select: { id: true },
          })
        ) {
          result.alreadyLinked++;
          continue;
        }
        const fileId = person.fileId || contact.resumeFileId;
        const file = fileId
          ? await tx.storedFile.findFirst({
              where: {
                id: fileId,
                orgId: ctx.orgId,
                deletePendingAt: null,
                OR: [
                  { contactId: person.id, resumeVersion: true },
                  { id: contact.resumeFileId ?? '', OR: [{ contactId: null }, { contactId: person.id }] },
                ],
              },
              select: { id: true, contactId: true },
            })
          : null;
        if (fileId && !file) {
          result.invalidFile++;
          continue;
        }
        if (file) {
          const parsed = extracted.get(file.id);
          if (!file.contactId || parsed?.data.parsed)
            await tx.storedFile.update({
              where: {
                orgId,
                id: file.id,
                contactId: file.contactId,
                deletePendingAt: null,
                ...(parsed ? { resumeContent: parsed.text } : {}),
              },
              data: { contactId: contact.id, resumeVersion: true, ...parsed?.data },
            });
        }
        const opportunity = await tx.opportunity.create({
          data: {
            orgId: ctx.orgId,
            contactId: person.id,
            postingId,
            stageId,
            origin: 'SOURCED',
            source: 'Banco de talentos',
            ownerId: ctx.userId,
            applicationResumeId: file?.id,
          },
        });
        await tx.stageTransition.create({
          data: { opportunityId: opportunity.id, toStageId: stageId, actorId: ctx.userId },
        });
        await emitEvent(tx, {
          orgId: ctx.orgId,
          ...actorOf(ctx),
          verb: 'talent.reused',
          subjectType: 'opportunity',
          subjectId: opportunity.id,
          payload: { stageName: stage.name, postingId, source: 'Banco de talentos' },
        });
        if (await stageEntry(tx, ctx, opportunity, stage.name)) invites.push(opportunity);
        result.created++;
      }
      return { result, invites };
    },
    { timeout: 15_000 },
  );
  invalidateContactCounts(ctx.orgId);
  invalidatePipelineCounts(ctx.orgId);
  for (const row of invites) await inviteOnEntry(ctx, row);
  return result;
}
