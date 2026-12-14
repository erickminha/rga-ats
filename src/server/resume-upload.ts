import { db } from '@/lib/db';
import { reserveRequest } from './request-limit';
import { assistantProvider, directChat } from './assistant-provider';
import { orgExcluded, resumeParserConfig } from './resume-parse/config';
import { buildMessages, sanitizeResumeText, RESUME_SCHEMA } from './resume-parse/prompt';
import { validateParsedResume } from './resume-parse/validate';
import { extractText, FORMAT_EXT, FORMAT_MIME, RESUME_UPLOAD_FORMATS, sniffFormat } from '@/server/text';
import { EncryptedDocumentError } from '@/server/text/types';
import { MAX_RESUME_BYTES } from '@/server/resume';
import { discardUnlinkedFile, storeFile } from '@/server/storage';

export type ResumeUpload = { data: Buffer; filename: string };

export async function storeExtractedResume(orgId: string, resume: ResumeUpload, mine = false) {
  if (!resume.data.byteLength || resume.data.byteLength > MAX_RESUME_BYTES)
    throw new Error('Tamanho de currículo inválido.');
  const { format, reason } = sniffFormat(resume.data);
  if (reason === 'encrypted') throw new EncryptedDocumentError();
  if (!format || !RESUME_UPLOAD_FORMATS.includes(format)) throw new Error('Formato de currículo inválido.');
  const file = await storeFile(
    {
      orgId,
      filename: (resume.filename.replace(/\.[^.]*$/, '').slice(0, 180) || 'curriculo') + FORMAT_EXT[format],
      mime: FORMAT_MIME[format],
      data: resume.data,
      resume: true,
    },
    { staged: true },
  );
  let ready = false;
  try {
    const extracted = await extractText({ data: resume.data, source: 'apply', timeoutMs: 5000 });
    if (extracted.status === 'ENCRYPTED') throw new EncryptedDocumentError();
    const structured = mine ? await structuredResume(orgId, extracted.text) : {};
    ready = true;
    return { file, extracted, structured };
  } finally {
    if (!ready) await discardUnlinkedFile(orgId, file.id).catch(() => undefined);
  }
}

/** No external I/O inside a Prisma transaction. Reuse the existing parser's evidence checks. */
export async function structuredResume(orgId: string, text: string | null) {
  if (!text?.trim() || process.env.RESUME_PARSER?.toLowerCase() === 'off') return {};
  const cfg = resumeParserConfig();
  const provider =
    cfg.state === 'on' && cfg.profile === 'groq' && cfg.apiKey
      ? { provider: 'groq', token: cfg.apiKey, model: cfg.model, url: cfg.baseUrl + '/chat/completions' }
      : assistantProvider();
  if (provider?.provider !== 'groq' || cfg.state === 'misconfigured' || (cfg.state === 'on' && cfg.profile !== 'groq'))
    return {};
  const org = await db.organization.findUniqueOrThrow({ where: { id: orgId }, select: { id: true, slug: true } });
  if (orgExcluded(org)) return {};
  const day = new Date().toISOString().slice(0, 10);
  if (cfg.state === 'on' && (!cfg.dailyLimit || cfg.globalDailyLimit === 0)) return {};
  if (
    !(await reserveRequest('h04-parse', [orgId, day], cfg.state === 'on' ? cfg.dailyLimit : 100, 86400000)) ||
    (cfg.state === 'on' &&
      cfg.globalDailyLimit &&
      !(await reserveRequest('h04-global', [day], cfg.globalDailyLimit, 86400000)))
  )
    throw new Error('Limite de extração atingido.');
  const source = sanitizeResumeText(text, cfg.state === 'on' ? cfg.maxChars : 24000);
  const { value } = await directChat(provider, {
    model: provider.model,
    max_completion_tokens: 3500,
    messages: buildMessages(source).messages,
    response_format: { type: 'json_schema', json_schema: { name: 'curriculo', strict: true, schema: RESUME_SCHEMA } },
  });
  const { profile, empty } = validateParsedResume(value, source);
  if (empty) throw new Error('O currículo não retornou dados verificáveis.');
  return {
    parsed: { v: 1, parsedAt: new Date().toISOString(), ...profile },
    parseStatus: 'OK' as const,
    parseModel: provider.model,
    parseCheckedAt: new Date(),
  };
}
