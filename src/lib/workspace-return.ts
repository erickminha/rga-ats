const listParams = {
  '/postings': ['status', 'state', 'client', 'q'],
  '/contacts': ['pool', 'tag', 'q', 'after'],
  '/pipeline': ['posting', 'client', 'owner', 'stage', 'q', 'status', 'sort', 'reason', 'view', 'after'],
  '/pipeline/operacao': ['posting', 'client', 'owner', 'stage', 'q', 'pending', 'page', 'view'],
} as const;

type ListPath = keyof typeof listParams;

export function workspaceReturn(value: unknown, fallback: ListPath, allowed: ListPath[] = [fallback]) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > 2048) return fallback;
  const base = 'https://workspace.invalid';
  try {
    const url = new URL(value, base);
    if (url.origin !== base || !allowed.includes(url.pathname as ListPath)) return fallback;
    const params = new URLSearchParams();
    for (const key of listParams[url.pathname as ListPath]) {
      const item = url.searchParams.get(key);
      if (item) params.set(key, item);
    }
    return url.pathname + (params.size ? '?' + params.toString() : '');
  } catch {
    return fallback;
  }
}
