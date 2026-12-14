import { opinionPagination } from '@/lib/opinion-pagination';
import { recentDisc } from '@/lib/talent-disc';
import sharp from 'sharp';
import { rgaTalentBank } from '@/server/rga-workspace';
import { simulationDiscInstrument } from '@/lib/native-disc';
import { opinionKeys, rgaOpinionLayout } from '@/lib/professional-opinion';
import { discDetails, discScale } from '@/lib/competency-assessment';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { discAxes, screeningLabels, textRecord } from '@/lib/i18n/pt-BR/assessment';
import { lockIdentifiableContact } from '@/server/contact-lock';
import { actorOf, emitEvent } from '@/server/events';
import { discardUnlinkedFile, retryPendingFileDeletion, storeFile } from '@/server/storage';
import { MAX_RESUME_BYTES } from '@/server/resume';
import { sniffFormat } from '@/server/text';

export type AssessmentPart = 'screening' | 'disc' | 'opinion';

function read(form: FormData, key: string, max = 4000) {
  const value = String(form.get(key) ?? '').trim();
  if (value.length > max) throw new Error('Um dos campos excede o limite permitido.');
  return value;
}

export async function saveRecruitingAssessment(ctx: SessionContext, opportunityId: string, part: AssessmentPart, form: FormData) {
  requireRecruitingAccess(ctx);
  const opportunity = await db.opportunity.findFirst({
    where: { id: opportunityId, orgId: ctx.orgId, contact: { orgId: ctx.orgId, isAnonymized: false } },
    select: { contactId: true, postingId: true, contact: { select: { retentionHold: true } } },
  });
  if (!opportunity || (part === 'opinion' && opportunity.contact.retentionHold)) throw new Error('Participação indisponível.');
  const result = part === 'screening' ? read(form, 'result') : null;
  if (result !== null && result !== '' && !Object.hasOwn(screeningLabels, result)) throw new Error('Resultado de triagem inválido.');
  const screening = part === 'screening' ? { result: result ?? '', notes: read(form, 'notes') } : undefined;
  const disc = part === 'disc' ? {
    ...Object.fromEntries(Object.keys(discDetails).map((key) => [key, read(form, key)])),
    scaleMin: read(form, 'scaleMin', 20), scaleMax: read(form, 'scaleMax', 20), scaleName: read(form, 'scaleName', 100),
    complete: form.get('complete') === 'on', result: read(form, 'result', 500), notes: read(form, 'notes'),
    ...Object.fromEntries(discAxes.map((axis) => [axis, read(form, axis, 40)])),
  } : undefined;
  if (disc) {
    const date = (disc as Record<string, unknown>).date;
    if (date && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
      || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
      throw new Error('Informe uma data válida para o DISC.');
    }
    const scale = discScale(disc.scaleMin, disc.scaleMax);
    if ((disc.scaleMin || disc.scaleMax) && !scale) throw new Error('Informe uma escala DISC válida.');
    for (const axis of discAxes) {
      const value = (disc as Record<string, unknown>)[axis];
      if (scale && typeof value === 'string' && value && !(scale.parse(value) >= scale.min && scale.parse(value) <= scale.max)) {
        throw new Error('Confira se os resultados estão dentro da escala DISC informada.');
      }
    }
  }
  const opinion = part === 'opinion' ? Object.fromEntries(opinionKeys.filter((key) => form.has(key)).map((key) => [key, read(form, key)])) : undefined;
  const finalize = part === 'opinion' && form.get('intent') === 'finalize';
  if (finalize && opinion && Object.values(opinion).some(value => /SIMULAÇÃO\s*[—-]\s*sem validade para seleção/i.test(value))) {
    throw new Error('Remova o resultado simulado antes de emitir um parecer profissional.');
  }
  if (finalize && !opinion?.recommendation) throw new Error('Informe a recomendação para finalizar o parecer.');
  if (!screening && !disc && !opinion) throw new Error('Registro inválido.');

  const reuseId = part === 'disc' ? read(form, 'reuseId', 100) : '';
  if (reuseId && (!opportunity.postingId || form.get('reuseConfirmed') !== 'on' || !read(form, 'reusePurpose', 500))) {
    throw new Error('Confirme a autorização, a validade e a finalidade do reaproveitamento.');
  }
  const upload = part === 'disc' ? form.get('report') : null;
  if (reuseId && ((upload instanceof File && upload.size) || form.get('removeReport') === 'on')) {
    throw new Error('Salve o reaproveitamento e o relatório em ações separadas.');
  }
  let file: Awaited<ReturnType<typeof storeFile>> | null = null;
  if (upload instanceof File && upload.size > 0) {
    if (upload.size > MAX_RESUME_BYTES) throw new Error('O relatório deve ter até 5 MB.');
    const data = Buffer.from(await upload.arrayBuffer());
    if (sniffFormat(data).format !== 'pdf') throw new Error('Envie o relatório DISC em PDF.');
    file = await storeFile({ orgId: ctx.orgId, filename: 'relatorio-disc.pdf', mime: 'application/pdf', data }, { staged: true });
  }

  const referenceUpload = opinion ? form.get('referenceImage') : null;
  const removeReferenceImage = !!opinion && form.get('removeReferenceImage') === 'on';
  let referenceImage: Awaited<ReturnType<typeof storeFile>> | null = null;
  if (referenceUpload instanceof File && referenceUpload.size) {
    const org = await db.organization.findUnique({ where: { id: ctx.orgId }, select: { id: true, slug: true } });
    if (!org || !rgaTalentBank(org)) throw new Error('Imagem de referência indisponível para este modelo.');
    if (removeReferenceImage || form.get('referenceImageAuthorized') !== 'on' || referenceUpload.size > 1_000_000 ||
        !['image/png', 'image/jpeg'].includes(referenceUpload.type)) {
      throw new Error('Confirme a autorização da referência e envie uma imagem PNG ou JPEG de até 1 MB.');
    }
    const image = sharp(Buffer.from(await referenceUpload.arrayBuffer()), { limitInputPixels: 4_000_000 });
    const { format } = await image.metadata();
    if (format !== 'png' && format !== 'jpeg') throw new Error('Formato da referência inválido.');
    const png = await image.rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
    if (png.byteLength > 3_000_000) throw new Error('Reduza a imagem da referência.');
    referenceImage = await storeFile({ orgId: ctx.orgId, filename: 'referencia-profissional.png', mime: 'image/png', data: png }, { staged: true });
  }

  let revision = "";
  let version: number | undefined;
  try {
    await db.$transaction(async (tx) => {
      if (!await lockIdentifiableContact(tx, ctx.orgId, opportunity.contactId) ||
          (opinion && !await tx.contact.findFirst({ where: { id: opportunity.contactId, orgId: ctx.orgId, retentionHold: false }, select: { id: true } }))) {
        throw new Error('Participação indisponível.');
      }
      const reused = reuseId && await tx.recruitingAssessment.findFirst({
        where: { opportunityId: reuseId, opportunity: { id: { not: opportunityId }, orgId: ctx.orgId,
          contactId: opportunity.contactId, posting: { orgId: ctx.orgId }, contact: { retentionHold: false, isAnonymized: false },
          confidential: false } },
      });
      const sourceDisc = reused && reused.disc && typeof reused.disc === 'object' && !Array.isArray(reused.disc) ? reused.disc : null;
      if (reuseId && (!sourceDisc || sourceDisc.complete !== true || sourceDisc.instrument === simulationDiscInstrument)) throw new Error('Avaliação anterior indisponível.');
      const current = await tx.recruitingAssessment.findUnique({ where: { opportunityId } });
      const reuseDays = Number(process.env.RGA_DISC_REUSE_MAX_DAYS ?? 0);
      if (reuseId && sourceDisc && form.get('recentOnly') === 'on') {
        if (!recentDisc(sourceDisc.date, undefined, reuseDays) || current?.discFileId ||
            (current?.disc && Object.keys(current.disc).length) ||
            !await tx.opportunity.count({ where: { id: opportunityId, orgId: ctx.orgId, contactId: opportunity.contactId,
              status: 'ACTIVE', confidential: false, posting: { orgId: ctx.orgId, state: { not: 'CLOSED' } },
              nativeDiscs: { none: { cancelledAt: null, OR: [{ submittedAt: { not: null } }, { expiresAt: { gt: new Date() } }] } } } })) {
          throw new Error('Reaproveitamento indisponível.');
        }
      }
      if (reuseId && sourceDisc && Number.isSafeInteger(reuseDays) && reuseDays > 0) {
        const date = typeof sourceDisc.date === 'string' ? Date.parse(sourceDisc.date + 'T00:00:00-03:00') : NaN;
        if (!Number.isFinite(date) || Date.now() - date > reuseDays * 86400000) {
          throw new Error('A avaliação de origem está fora do prazo de reaproveitamento ou não tem data comprovada.');
        }
      }
      if (reuseId && current?.discFileId) throw new Error('Remova o relatório atual antes de reaproveitar outra avaliação.');
      const previousDisc = current?.disc && typeof current.disc === 'object' && !Array.isArray(current.disc) ? current.disc : null;
      const discOrigin = previousDisc?.sourceOpportunityId ? {
        sourceOpportunityId: previousDisc.sourceOpportunityId, reusedAt: previousDisc.reusedAt ?? null,
        reusedById: previousDisc.reusedById ?? null, reusePurpose: previousDisc.reusePurpose ?? null,
      } : {};
      const replace = part === 'disc' && (file || form.get('removeReport') === 'on');
      if (file) await tx.storedFile.update({
        where: { id: file.id, orgId: ctx.orgId, deletePendingAt: { gt: new Date() } },
        data: { deletePendingAt: null, contactId: opportunity.contactId },
      });
      const issuedAt = finalize ? new Date() : null;
      const editedAt = current?.opinionDraftAt?.toISOString() ?? '';
      if (opinion && (form.has('opinionRevision') && read(form, 'opinionRevision', 50) !== editedAt)) {
        throw new Error('Atualize a página antes de editar este parecer.');
      }
      if (opinion && Object.hasOwn(opinion, 'complementary') && opinion.complementary) {
        const previous = current?.opinion && typeof current.opinion === 'object' && !Array.isArray(current.opinion) ? current.opinion : {};
        const verification = {
          _verificationPurpose: read(form, 'verificationPurpose', 500),
          _verificationAuthorization: read(form, 'verificationAuthorization', 500),
          _verificationBasis: read(form, 'verificationBasis', 500),
        };
        const legacyUnchanged = previous.complementary === opinion.complementary
          && !Object.values(verification).some(Boolean) && !previous._verificationPurpose;
        if (!legacyUnchanged && !Object.values(verification).every(Boolean)) {
          throw new Error('Registre a finalidade profissional, a autorização e o fundamento da verificação complementar.');
        }
        if (!legacyUnchanged) Object.assign(opinion, verification);
      }
      if (opinion) {
        const previous = textRecord(current?.opinion)._referenceImage;
        if (referenceImage) {
          await tx.storedFile.update({
            where: { id: referenceImage.id, orgId: ctx.orgId, deletePendingAt: { gt: new Date() } },
            data: { contactId: opportunity.contactId, deletePendingAt: null },
          });
          opinion._referenceImage = referenceImage.id;
        } else if (previous && !removeReferenceImage) opinion._referenceImage = previous;

        if (previous && opinion._referenceImage !== previous) {
          const issued = await tx.professionalOpinionVersion.findFirst({
            where: { opportunityId, content: { path: ['_referenceImage'], equals: previous } },
            select: { version: true },
          });
          if (!issued) await tx.storedFile.updateMany({
            where: { id: previous, orgId: ctx.orgId, contactId: opportunity.contactId },
            data: { deletePendingAt: new Date() },
          });
        }
      }
      const data = {
        screening,
        disc: sourceDisc ? { ...sourceDisc, sourceOpportunityId: reuseId, reusedAt: new Date().toISOString(), reusedById: ctx.userId,
          reusePurpose: read(form, 'reusePurpose', 500) } : disc && { ...disc, ...discOrigin },
        opinion,
        ...(replace ? { discFileId: file?.id ?? null } : {}),
        ...(opinion ? { opinionAuthorId: ctx.userId, opinionFinalizedAt: issuedAt, opinionDraftAt: new Date(Math.max(Date.now(), (current?.opinionDraftAt?.getTime() ?? 0) + 1)) } : {}),
      };
      const saved = await tx.recruitingAssessment.upsert({ where: { opportunityId }, create: { opportunityId, ...data }, update: data, select: { opinionDraftAt: true } });
      revision = saved.opinionDraftAt?.toISOString() ?? "";
      if (issuedAt && opinion) {
        const latest = await tx.professionalOpinionVersion.findFirst({ where: { opportunityId }, orderBy: { version: 'desc' }, select: { version: true } });
        const [identity, author, issuer] = await Promise.all([
          tx.opportunity.findFirstOrThrow({ where: { id: opportunityId, orgId: ctx.orgId, contactId: opportunity.contactId },
            select: { contact: { select: { name: true } }, posting: { select: { orgId: true, id: true, clientCompanyId: true, title: true,
              clientCompany: { select: { orgId: true, name: true } } } } } }),
          ctx.userId ? tx.user.findFirst({ where: { id: ctx.userId, orgId: ctx.orgId }, select: { name: true } }) : null,
          tx.organization.findUnique({ where: { id: ctx.orgId }, select: { name: true, slug: true } }),
        ]);
        const rga = issuer && rgaTalentBank({ id: ctx.orgId, slug: issuer.slug });
        if (rga && form.get('reviewConfirmed') !== 'on') throw new Error('Confirme a revisão humana do documento editável antes da emissão.');
        const posting = identity.posting?.orgId === ctx.orgId ? identity.posting : null;
        if (rga && !opinionPagination(opinion, !!opinion._referenceImage, [
          identity.contact.name, posting?.title ?? '', posting?.clientCompany?.name ?? '',
        ]).fits) throw new Error('O parecer excede duas páginas A4. Resuma os blocos mais longos antes de emitir.');
        version = (latest?.version ?? 0) + 1;
        await tx.professionalOpinionVersion.create({ data: { opportunityId, version,
          authorId: ctx.userId, issuedAt, content: { ...opinion, _candidate: identity.contact.name,
            _postingId: posting?.id ?? '', _clientId: posting?.clientCompanyId ?? '',
            _posting: posting?.title ?? '', _client: posting?.clientCompany?.orgId === ctx.orgId ? posting.clientCompany.name : '',
            _author: author?.name ?? '', _organization: issuer?.name ?? '',
            ...(rga ? { _layout: rgaOpinionLayout } : {}) } } });
      }
      if (replace && current?.discFileId) await tx.storedFile.updateMany({
        where: { id: current.discFileId, orgId: ctx.orgId },
        data: { deletePendingAt: new Date() },
      });
      await emitEvent(tx, {
        orgId: ctx.orgId, ...actorOf(ctx),
        verb: finalize ? 'assessment.opinion_finalized' : `assessment.${part}_updated`,
        subjectType: 'opportunity', subjectId: opportunityId,
        ...(reuseId ? { payload: { sourceOpportunityId: reuseId } } : referenceImage ? { payload: { referenceImageAuthorized: true } } : {}),
      });
    });
  } catch (error) {
    if (file) await discardUnlinkedFile(ctx.orgId, file.id).catch(() => undefined);
    if (referenceImage) await discardUnlinkedFile(ctx.orgId, referenceImage.id).catch(() => undefined);
    throw error;
  }
  if (part === 'disc' || referenceImage || removeReferenceImage) await retryPendingFileDeletion(ctx.orgId).catch(() => undefined);
  return { revision, version };
}
