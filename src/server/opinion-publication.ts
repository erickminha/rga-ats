import { createHash, randomUUID } from 'node:crypto';
import { db } from '@/lib/db';
import { requireRecruitingAccess, type SessionContext } from '@/lib/session';
import { emailPublicOrigin } from '@/lib/base-url';
import { capabilityPath } from '@/lib/capability-links';
import { isRgaOpinionLayout } from '@/lib/professional-opinion';
import { textRecord } from '@/lib/i18n/pt-BR/assessment';
import { readGoogleToken } from './imports/rga-google-source';
import { createShortlistShare, publicFinalists, safeOpinion } from './share-links';
import { orgOpinionBrand, makeOpinionPdf } from './opinion-pdf';
import { makeRgaOpinionPdf } from './rga-opinion-document';

const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-zA-Z0-9_-]{10,180}$/.test(id);

export async function publicationTarget(ctx: SessionContext, id: string) {
  requireRecruitingAccess(ctx);
  return findDestination(ctx.orgId, id);
}

async function findDestination(orgId: string, id: string) {
  const origin = emailPublicOrigin();
  if (orgId !== process.env.RGA_WORKSPACE_ID?.trim() || !origin || !process.env.RGA_OPINION_GOOGLE_SERVICE_ACCOUNT)
    return null;
  const eligible = publicFinalists(orgId);
  const candidate = await db.opportunity.findFirst({
    where: {
      ...eligible,
      id,
      posting: { orgId, state: 'PUBLISHED', clientCompany: { orgId, active: true } },
    },
    select: { posting: { select: { id: true, clientCompanyId: true } } },
  });
  const job = candidate?.posting;
  if (!job?.clientCompanyId) return null;
  let target;
  try {
    target = JSON.parse(process.env.RGA_OPINION_DRIVE_FOLDERS || '{}')?.[orgId]?.[job.id];
  } catch {
    return null;
  }
  if (target?.clientId !== job.clientCompanyId || !validId(target?.folderId)) return null;
  return { postingId: job.id, clientId: job.clientCompanyId, folderId: target.folderId as string, origin };
}

export async function publishOpinion(ctx: SessionContext, id: string, version: number, revision: string) {
  const target = await publicationTarget(ctx, id);
  if (!target) throw new Error('Destino indisponível.');
  const { postingId, clientId, origin } = target;
  const share = await createShortlistShare(ctx, postingId, [id], [id], {
    pdf: [id],
    publication: { version, clientId, revision },
  });
  return new URL(capabilityPath('share', share.code), origin).href;
}

export async function mirrorOpinion(orgId: string, id: string, version: number, revision: string) {
  const target = await findDestination(orgId, id);
  if (!target) throw new Error('Destino indisponível.');
  const { postingId, clientId, folderId } = target;
  const where = {
    ...publicFinalists(orgId, postingId),
    id,
    posting: {
      orgId,
      state: 'PUBLISHED' as const,
      clientCompanyId: clientId,
      clientCompany: { orgId, active: true },
    },
  };
  const scope = {
    opportunityId: id,
    version,
    assessment: {
      opportunity: where,
      opinionFinalizedAt: { not: null },
      opinionDraftAt: new Date(revision),
      opinionVersions: { none: { version: { gt: version } } },
    },
  };
  const row = await db.professionalOpinionVersion.findFirst({
    where: scope,
    select: {
      driveFileId: true,
      content: true,
      issuedAt: true,
      assessment: {
        select: {
          opportunity: {
            select: {
              contact: { select: { name: true } },
              posting: { select: { title: true, clientCompany: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
  const brand = await orgOpinionBrand(orgId);
  if (!row || !brand) throw new Error('Parecer indisponível.');
  const identity = textRecord(row.content);
  if (
    (identity._postingId && identity._postingId !== postingId) ||
    (identity._clientId && identity._clientId !== clientId)
  )
    throw new Error('Destino alterado.');
  const { contact, posting } = row.assessment.opportunity;
  const document = {
    metadata: {
      candidate: contact.name,
      posting: posting!.title,
      client: posting!.clientCompany!.name,
      author: '',
      organization: brand.name,
    },
    content: safeOpinion(row.content),
    issuedAt: row.issuedAt,
    version,
    color: brand.color,
    logo: brand.logo,
    layoutVersion: textRecord(row.content)._layout,
  };
  const pdf = await (isRgaOpinionLayout(document.layoutVersion)
    ? makeRgaOpinionPdf(document)
    : makeOpinionPdf(document));
  const token = await readGoogleToken('https://www.googleapis.com/auth/drive.file');
  const request = (path: string, init: RequestInit = {}) =>
    fetch('https://www.googleapis.com/' + path, {
      ...init,
      headers: { ...init.headers, Authorization: 'Bearer ' + token },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
  let fileId = row.driveFileId;
  if (!fileId) {
    const generated = await request('drive/v3/files/generateIds?count=1&space=drive');
    if (!generated.ok) throw new Error('Drive indisponível.');
    const next = (await generated.json()).ids?.[0];
    if (!validId(next)) throw new Error('Identificador inválido.');
    const reserved = await db.professionalOpinionVersion.updateMany({
      where: { ...scope, driveFileId: null },
      data: { driveFileId: next },
    });
    fileId = reserved.count
      ? next
      : (await db.professionalOpinionVersion.findFirstOrThrow({ where: scope, select: { driveFileId: true } }))
          .driveFileId;
  }
  if (!validId(fileId)) throw new Error('Arquivo inválido.');
  const boundary = randomUUID();
  const digest = createHash('sha256')
    .update(JSON.stringify([orgId, id, clientId, postingId, version, document.metadata, document.content]))
    .digest('hex');
  const metadata = {
    id: fileId,
    name: 'Parecer - ' + contact.name + '.pdf',
    parents: [folderId],
    mimeType: 'application/pdf',
    appProperties: { digest },
  };
  const body = Buffer.concat([
    Buffer.from(
      '--' +
        boundary +
        '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        '\r\n--' +
        boundary +
        '\r\nContent-Type: application/pdf\r\n\r\n',
    ),
    pdf,
    Buffer.from('\r\n--' + boundary + '--\r\n'),
  ]);
  const upload = await request('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true', {
    method: 'POST',
    headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
    body,
  });
  if (upload.status === 409) {
    const check = await request(
      'drive/v3/files/' + fileId + '?supportsAllDrives=true&fields=trashed,parents,appProperties',
    );
    const prior = check.ok && (await check.json());
    if (!prior || prior.trashed || !prior.parents?.includes(folderId) || prior.appProperties?.digest !== digest)
      throw new Error('Arquivo divergente.');
  } else if (!upload.ok || (await upload.json()).id !== fileId) throw new Error('Publicação indisponível.');
}
