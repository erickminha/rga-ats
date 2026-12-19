import { afterEach, expect, it, vi } from 'vitest';
import { initial, apply, person, pending, type Action } from '@/app/demo-rh/model';
import { canOpenDemo, requireDemo } from '@/server/rh-demo';
import { getSessionContext } from '@/lib/session';

vi.mock('@/lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/session')>()),
  getSessionContext: vi.fn(),
}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it('nega por padrão e exige administração do workspace RGA', async () => {
  const ctx = { orgId: 'rga', userId: 'id', accessRole: 'ADMIN' };
  vi.stubEnv('RGA_WORKSPACE_ID', 'rga');
  vi.stubEnv('RGA_RH_DEMO_ENABLED', undefined);
  await expect(requireDemo()).rejects.toThrow();
  expect(getSessionContext).not.toHaveBeenCalled();
  vi.stubEnv('RGA_RH_DEMO_ENABLED', 'true');
  for (const invalid of [
    null,
    { ...ctx, userId: null },
    { ...ctx, orgId: 'cliente' },
    { ...ctx, accessRole: 'MEMBER' },
    { ...ctx, apiKeyId: 'key' },
  ]) {
    vi.mocked(getSessionContext).mockResolvedValue(invalid);
    await expect(requireDemo()).rejects.toThrow();
  }
  vi.mocked(getSessionContext).mockResolvedValue(ctx);
  await expect(requireDemo()).resolves.toBeUndefined();
  expect(canOpenDemo({ ...ctx, accessRole: 'SUPER_ADMIN' })).toBe(true);
});
const request = {
  type: 'request',
  data: { title: 'Compras', quantity: 2, requirements: 'Excel', deadline: '2027-01-05' },
} as const;
const decision: Action = {
  type: 'decide',
  job: 'a01',
  finalist: 'af0',
  reason: 'Rever experiência',
  approved: false,
};
it('isola pedidos, pendências, decisões e reset', () => {
  const [a, b] = initial();
  const next = apply(a, 'empresa', request);
  expect(next.jobs).toHaveLength(3);
  expect(() => apply(next, 'empresa', request)).toThrow();
  const result = apply(next, 'empresa', decision);
  expect(result.jobs.flatMap(pending)).toHaveLength(1);
  expect(result.jobs[1].finalists[0].decision?.reason).toBe(decision.reason);
  expect(() => apply(result, 'empresa', decision)).toThrow();
  const approved = apply(result, 'empresa', { ...decision, finalist: 'af1', approved: true, reason: '' });
  expect(approved.jobs.flatMap(pending)).toHaveLength(0);
  expect(approved.agenda).toEqual(a.agenda);
  expect(initial()).toEqual([a, b]);
});
it('bloqueia perfis, IDs e entradas inválidas', () => {
  const [a, b] = initial();
  expect(person(b, a.people[0].id)).toBeUndefined();
  for (const action of [request, decision]) expect(() => apply(a, 'colaborador', action)).toThrow();
  expect(() => apply(b, 'empresa', decision)).toThrow();
  expect(() => apply(a, 'empresa', { ...decision, finalist: 'bf0' })).toThrow();
  expect(() => apply(a, 'empresa', { ...decision, reason: ' ' })).toThrow();
  for (const patch of [
    { quantity: 0 },
    { quantity: 1.5 },
    { title: ' ' },
    { requirements: '' },
    { deadline: '2027-02-29' },
    { deadline: '2026-12-17' },
  ]) {
    expect(() => apply(a, 'empresa', { ...request, data: { ...request.data, ...patch } })).toThrow();
  }
});
