import { processRecurringContracts } from '@/server/commercial/contracts';
import { cronAuthorized, takeCronLease } from '@/server/cron';

export async function POST(request: Request) {
  if (!process.env.CRON_SECRET?.trim() || !cronAuthorized(request)) return new Response(null, { status: 401 });
  const release = await takeCronLease('commercial-recurring', new Date(Date.now() + 10 * 60_000));
  if (!release) return Response.json({ busy: true });
  try {
    const result = await processRecurringContracts();
    return Response.json(result, {
      status: result.failed ? 503 : 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } finally {
    await release();
  }
}
