import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const severe = new Set(['critical', 'high']);

export function auditFingerprints(report) {
  if (report?.error || !report?.metadata?.vulnerabilities || !report?.vulnerabilities) {
    throw new Error('Auditoria npm indisponível ou em formato inesperado.');
  }
  const findings = new Set();
  for (const [pkg, entry] of Object.entries(report.vulnerabilities)) {
    for (const advisory of entry.via) {
      if (typeof advisory !== 'object' || advisory === null || !severe.has(advisory.severity)) continue;
      if (!advisory.source || !entry.nodes.length) throw new Error('Advisory sem identificação ou caminho.');
      for (const installedPath of entry.nodes) {
        const parts = [pkg, advisory.source, advisory.severity, installedPath];
        findings.add(createHash('sha256').update(JSON.stringify(parts)).digest('hex'));
      }
    }
  }
  return [...findings].sort();
}

function runAudit() {
  try {
    return JSON.parse(execFileSync('npm', [
      'audit', '--json', '--package-lock-only', '--registry=https://registry.npmjs.org/',
    ], { maxBuffer: 16_000_000, stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (error) {
    if (error.status !== 1 || !error.stdout) throw new Error('Falha ao consultar a auditoria npm.');
    return JSON.parse(error.stdout);
  }
}

function main() {
  const [, , mode, inputPath] = process.argv;
  if (mode === '--snapshot' && inputPath) {
    const findings = auditFingerprints(JSON.parse(readFileSync(inputPath, 'utf8')));
    const source = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    console.log(JSON.stringify({ version: 1, source, findings }, null, 2));
    return;
  }
  if (mode !== '--check' && mode !== '--release') throw new Error('Use --check BASELINE, --release ou --snapshot RELATORIO.');
  const report = runAudit();
  const findings = auditFingerprints(report);
  const baseline = mode === '--check' ? JSON.parse(readFileSync(inputPath, 'utf8')) : { version: 1, findings: [] };
  if (baseline.version !== 1 || !Array.isArray(baseline.findings) ||
      !baseline.findings.every(item => typeof item === 'string' && /^[a-f0-9]{64}$/.test(item))) {
    throw new Error('Baseline inválido.');
  }
  const known = new Set(baseline.findings);
  const blocked = findings.filter(id => !known.has(id)).length;
  const counts = report.metadata.vulnerabilities;
  console.log(`npm audit: ${counts.critical} registros críticos, ${counts.high} altos, ${findings.length} combinações de advisory e caminho de alta severidade.`);
  if (blocked) {
    console.error(`Gate bloqueado: ${blocked} achados fora do baseline autorizado para esta verificação.`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
