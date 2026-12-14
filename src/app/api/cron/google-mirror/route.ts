import { cronAuthorized } from '@/server/cron';
import { processGoogleMirror } from '@/server/google-mirror';

export const maxDuration = 240;

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET?.trim() || !cronAuthorized(request)) return new Response(null, { status: 401 });
  const orgId = process.env.RGA_WORKSPACE_ID?.trim();
  if (!orgId || !process.env.RGA_OPINION_GOOGLE_SERVICE_ACCOUNT) return Response.json({ enabled: false });
  return Response.json(await processGoogleMirror(orgId));
}
export const POST = GET;
