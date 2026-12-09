import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const url = new URL(process.env.DATABASE_URL);
if (url.hostname !== '127.0.0.1' || !['/rga_base', '/rga_ux'].includes(url.pathname)) {
  throw new Error('Use um banco local descartável rga_base ou rga_ux.');
}

const db = new PrismaClient();
const orgId = 'ux-rga';
const day = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short',
}).format(new Date());

try {
  await db.$transaction(async (tx) => {
    await tx.organization.create({ data: { id: orgId, name: 'RGA Auditoria', slug: 'rga', kind: 'AGENCY', onboardedAt: new Date() } });
    await tx.organization.create({ data: { id: 'ux-other', name: 'Outra agência fictícia', slug: 'ux-other', onboardedAt: new Date() } });
    const passwordHash = await bcrypt.hash('Auditoria-local-2026!', 10);
    await tx.user.createMany({ data: [
      { id: 'ux-admin', orgId, name: 'Recrutadora Teste', email: 'admin@example.test', accessRole: 'ADMIN', passwordHash },
      { id: 'ux-interviewer', orgId, name: 'Pessoa Entrevistadora', email: 'interviewer@example.test', accessRole: 'INTERVIEWER', passwordHash },
      { id: 'ux-foreign', orgId: 'ux-other', name: 'Outra Recrutadora', email: 'other@example.test', accessRole: 'ADMIN', passwordHash },
    ] });
    await tx.clientCompany.createMany({ data: [
      { id: 'ux-client', orgId, name: 'Empresa Horizonte', responsibleName: 'Contato Teste', email: 'empresa@example.test' },
      { id: 'ux-client-b', orgId, name: 'Empresa Aurora' },
    ] });
    await tx.posting.createMany({ data: [
      { id: 'ux-job', orgId, slug: 'atendimento', title: 'Analista de atendimento', state: 'PUBLISHED', clientCompanyId: 'ux-client', location: 'Curitiba / PR', tags: [] },
      { id: 'ux-job-b', orgId, slug: 'logistica', title: 'Analista de logística', state: 'INTERNAL', clientCompanyId: 'ux-client-b', tags: [] },
      { id: 'ux-job-draft', orgId, slug: 'rascunho', title: 'Vaga em rascunho', state: 'DRAFT', tags: [] },
    ] });
    await tx.posting.create({ data: { id: 'ux-public', orgId: 'ux-other', slug: 'vaga-publica',
      title: 'Vaga pública fictícia', state: 'PUBLISHED', tags: [] } });
    await tx.shareLink.createMany({ data: ['a', 'b', 'c'].map((letter) => ({
      code: createHash('sha256').update(letter.repeat(43)).digest('hex'),
      orgId: letter === 'c' ? 'ux-other' : orgId, scope: 'client', targetId: 'ux-client',
      expiresAt: new Date(Date.now() + 86_400_000), revokedAt: letter === 'b' ? new Date() : null,
    })) });
    await tx.stage.createMany({ data: [
      { id: 'ux-lead', orgId, name: 'Triagem inicial', type: 'APPLICANT', order: 0 },
      { id: 'ux-screen', orgId, name: 'Entrevista de triagem', type: 'SCREEN', order: 1 },
    ] });
    const contact = { orgId, headline: 'Atendimento ao cliente', location: 'Curitiba / PR', emails: [], phones: [], links: [], tags: [] };
    await tx.contact.createMany({ data: [
      { ...contact, id: 'ux-ana', name: 'Ana Exemplo', emails: ['ana@rga.invalid'] },
      { ...contact, id: 'ux-beto', name: 'Beto Exemplo' },
      { ...contact, id: 'ux-clara', name: 'Clara Exemplo', headline: 'Logística' },
    ] });
    await tx.consentRecord.createMany({ data: ['ux-ana', 'ux-beto', 'ux-clara'].map(contactId => ({
      orgId, contactId, purpose: 'PROFILE_STORAGE', policyVersion: 'fixture',
    })) });
    await tx.opportunity.create({ data: { id: 'ux-candidacy', orgId, contactId: 'ux-ana', postingId: 'ux-job', stageId: 'ux-lead', ownerId: 'ux-admin' } });
    await tx.recruitingAssessment.create({ data: {
      opportunityId: 'ux-candidacy', opinion: { recommendation: 'Exemplo fictício para verificar exportação.' },
      opinionDraftAt: new Date(), opinionAuthorId: 'ux-admin',
    } });
    await tx.interview.create({ data: {
      id: 'ux-interview', orgId, opportunityId: 'ux-candidacy', title: 'Entrevista de atendimento',
      startAt: new Date(day + 'T15:00:00-03:00'), focusAreas: [],
      panelists: { connect: { id: 'ux-interviewer' } },
    } });
    await tx.task.create({ data: {
      id: 'ux-task', orgId, opportunityId: 'ux-candidacy', assigneeId: 'ux-admin',
      title: 'Revisar ficha fictícia', dueAt: new Date(day + 'T00:00:00Z'),
    } });
  });
} finally {
  await db.$disconnect();
}
