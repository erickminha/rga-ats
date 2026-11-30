// Task deadlines are calendar dates, stored at midnight UTC for compatibility.
export function taskDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString().slice(0,10) !== value) throw new Error('Informe um prazo válido.');
  return new Date(value+'T00:00:00Z');
}

export function taskDay(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',dateStyle:'short'}).format(now);
}

export function taskDateLabel(value: string) {
  return value.slice(0,10).split('-').reverse().join('/');
}

export function taskStatus(dueAt: string | null, completed: boolean, today: string) {
  if (completed) return 'completed';
  if (!dueAt) return 'pending';
  const day=dueAt.slice(0,10);
  return day<today?'overdue':day===today?'today':'pending';
}


// RGA recruiting forms collect local calendar time in Brasília.
export function brasiliaDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value + ':00-03:00');
  const local = new Date(+date - 3 * 3_600_000);
  return Number.isFinite(+date) && local.toISOString().slice(0, 16) === value ? date : null;
}
