export const signupClosedMessage = 'O cadastro público está fechado. Peça um convite à administração da RGA ATS.';

export function isSingleWorkspace() {
  return process.env.RGA_SINGLE_WORKSPACE === 'true';
}

/** The exact ID of the existing agency authorized to reconcile its pipeline. */
export function isRgaWorkspace(orgId: string) {
  return !!orgId && orgId === process.env.RGA_WORKSPACE_ID?.trim();
}

export class WorkspaceSignupClosedError extends Error {
  constructor() {
    super(signupClosedMessage);
  }
}

export function rgaTalentBank(org: { id: string; slug: string }) {
  if (!isRgaWorkspace(org.id) && org.id !== process.env.RGA_TALENT_SYNC_ORG_ID && org.slug !== 'rga-consultoria-de-rh') return null;
  const configured = process.env.RGA_TALENT_BANK_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch { /* Use the approved institutional address. */ }
  }
  return 'https://tinyurl.com/rga-banco-talentos';
}

export function nativeRgaEnabled() {
  return process.env.RGA_NATIVE_APPLICATIONS === 'true' && !!process.env.TURNSTILE_SITE_KEY
    && !!process.env.TURNSTILE_SECRET_KEY && !!process.env.TURNSTILE_HOSTNAME;
}
