import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditFingerprints } from './npm-audit-gate.mjs';

const report = (severity = 'high', nodes = ['node_modules/a']) => ({
  vulnerabilities: {
    a: { via: [{ source: 1234, severity }, 'b'], nodes },
    b: { via: [{ source: 9999, severity: 'moderate' }], nodes: ['node_modules/b'] },
  },
  metadata: { vulnerabilities: {} },
});

test('a mesma ocorrência é estável e caminhos duplicados não aumentam a contagem', () => {
  assert.deepEqual(auditFingerprints(report()), auditFingerprints(report('high', ['node_modules/a', 'node_modules/a'])));
});

test('novos caminhos e aumento de severidade mudam os identificadores', () => {
  const [original] = auditFingerprints(report());
  assert.notEqual(auditFingerprints(report('critical'))[0], original);
  const newPaths = auditFingerprints(report('high', ['node_modules/a', 'node_modules/b/node_modules/a']));
  assert.equal(newPaths.length, 2);
  assert.ok(newPaths.includes(original));
});

test('falha da fonte de advisories não equivale a uma auditoria limpa', () => {
  assert.throws(() => auditFingerprints({ error: { code: 'REGISTRY_FAILURE' } }));
  assert.throws(() => auditFingerprints(report('high', [])));
});
