import type { Prisma } from '@prisma/client';

// Keep matching and advisory lock order identical across the public form,
// manual entry, referrals and imports. Never infer identity from a CV reference.
export async function identityMatches(tx: Prisma.TransactionClient, orgId: string,
  emails: string[], phones: string[] = [], profile: { cpf?: string; whatsapp?: string } = {}, except = '') {
  const [{ keys }] = await tx.$queryRaw<{ keys: string[] }[]>`
    SELECT public.rga_identity(${emails}::text[], ${phones}::text[], ${JSON.stringify(profile)}::jsonb) AS keys`;
  if (!keys.length) return [];
  for (const key of keys) {
    const scope = key.startsWith('e:') ? 'apply:' + orgId + ':' + key.slice(2) : 'identity:' + orgId + ':' + key;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${scope}))`;
  }
  return tx.$queryRaw<{id: string}[]>`
    SELECT id FROM "Contact" WHERE "orgId" = ${orgId} AND NOT "isAnonymized" AND id <> ${except}
      AND public.rga_identity(emails, phones, "careerProfile") && ${keys}::text[]
    ORDER BY id LIMIT 2 FOR NO KEY UPDATE`;
}

export async function knownContact(tx: Prisma.TransactionClient, orgId: string, emails: string[], phones: string[] = []) {
  const matches = await identityMatches(tx, orgId, emails, phones);
  if (!matches.length) return null;
  if (matches.length > 1) throw new Error('Identidades conflitantes. Revise os cadastros antes de continuar.');
  return tx.contact.findFirstOrThrow({ where: { id: matches[0].id, orgId, isAnonymized: false, retentionHold: false } });
}
