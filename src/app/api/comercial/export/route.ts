import { csvLine } from '@/lib/csv-stream';
import { getSessionContext } from '@/lib/session';
import { commercialAccess } from '@/server/commercial/common';
import { financialSummary, summaryMetrics } from '@/server/commercial/finance';

function spreadsheetLabel(value: string) {
  return /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
}

export async function GET(request: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response(null, { status: 401 });
  if (!(await commercialAccess(ctx)).finance) return new Response(null, { status: 403 });
  const query = new URL(request.url).searchParams;
  const data = await financialSummary(ctx, { period: query.get('period') ?? undefined, company: query.get('company') ?? undefined });
  const rows: unknown[][] = [['Período', 'Grupo', 'Indicador', 'Valor em BRL']];
  for (const [key, label] of Object.entries(summaryMetrics)) {
    rows.push([data.period, 'Resumo', label, data[key as keyof typeof summaryMetrics]?.toFixed(2) ?? '']);
  }
  for (const item of data.clients) rows.push([data.period, 'Caixa por cliente', spreadsheetLabel(item.name), item.total.toFixed(2)]);
  for (const item of data.jobs) rows.push([data.period, 'Caixa por vaga', spreadsheetLabel(item.name), item.total.toFixed(2)]);
  return new Response('\uFEFF' + rows.map(csvLine).join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="rga-financeiro-' + data.period + '.csv"',
      'Cache-Control': 'private, no-store',
    },
  });
}
