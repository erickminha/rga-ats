import { notFound } from 'next/navigation';
import { getSessionContext, isAdmin, type SessionContext } from '@/lib/session';
import { isRgaWorkspace } from './rga-workspace';

export function canOpenDemo(ctx: SessionContext | null) {
  return (
    process.env.RGA_RH_DEMO_ENABLED === 'true' &&
    !!ctx?.userId &&
    !ctx.apiKeyId &&
    isAdmin(ctx) &&
    isRgaWorkspace(ctx.orgId)
  );
}

export async function requireDemo() {
  if (process.env.RGA_RH_DEMO_ENABLED !== 'true' || !canOpenDemo(await getSessionContext())) notFound();
}
