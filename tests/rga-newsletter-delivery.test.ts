import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { canSendNewsletters, processNewsletters, saveNewsletter, sendTestNewsletter, startNewsletter } from '@/server/newsletters';
import { fakeSmtp } from './fake-smtp';
import { candidate, createOrg } from './fixtures';
import { hasDb } from './setup';

afterEach(() => { vi.unstubAllEnvs(); });

describe('Disponibilidade de comunicados', () => {
  it('exige transporte SMTP ou a configuração completa da Resend em qualquer ambiente', () => {
    vi.stubEnv('SMTP_URL', '');
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('EMAIL_FROM', '');
    expect(canSendNewsletters()).toBe(false);
    vi.stubEnv('RESEND_API_KEY', 'chave-ficticia');
    expect(canSendNewsletters()).toBe(false);
    vi.stubEnv('EMAIL_FROM', 'teste@example.invalid');
    expect(canSendNewsletters()).toBe(true);
  });
});

describe.skipIf(!hasDb)('Entrega registrada de comunicados', () => {
  it('mantém o rascunho sem transporte e só registra envio após resposta do SMTP local', async () => {
    vi.stubEnv('SMTP_URL', '');
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('EMAIL_FROM', 'teste@example.invalid');
    const { org, admin, stages } = await createOrg();
    const ctx = { userId: admin.id, orgId: org.id, accessRole: 'ADMIN' };
    await candidate(org.id, stages, [[0, 0]], { emails: ['destinatario@example.invalid'] });
    const draft = await saveNewsletter(ctx, null, { subject: 'Comunicado fictício', body: 'Mensagem de validação', postingIds: [] });
    const origin = 'https://ats.example.invalid';
    await expect(sendTestNewsletter(ctx, draft.id, origin)).rejects.toThrow('SMTP_URL');
    await expect(startNewsletter(ctx, draft.id, origin)).rejects.toThrow('SMTP_URL');
    expect(await db.newsletter.findUnique({ where: { id: draft.id } })).toMatchObject({ status: 'DRAFT', sentCount: 0 });

    const transport = await fakeSmtp();
    try {
      vi.stubEnv('SMTP_URL', transport.url);
      expect(await sendTestNewsletter(ctx, draft.id, origin)).toBe(admin.email);
      expect(await startNewsletter(ctx, draft.id, origin)).toBe(1);
      vi.stubEnv('SMTP_URL', '');
      await processNewsletters();
      expect(await db.newsletterRecipient.findFirst({ where: { newsletterId: draft.id } })).toMatchObject({ status: 'PENDING' });
      vi.stubEnv('SMTP_URL', transport.url);
      expect(await processNewsletters()).toMatchObject({ sent: 1 });
      expect(transport.messages).toHaveLength(2);
      expect(transport.messages[1]).toContain('List-Unsubscribe-Post: List-Unsubscribe=One-Click');
      expect(await db.newsletter.findUnique({ where: { id: draft.id } })).toMatchObject({ status: 'SENT', sentCount: 1 });
    } finally {
      await transport.close();
    }
  });
});
