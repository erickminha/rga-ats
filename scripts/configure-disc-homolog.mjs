// Node 24. Arguments are versioned Secret Manager references, never their values.
import { execFileSync } from 'node:child_process';
import { authorizedDiscKey, dimensions } from '../src/lib/native-disc.ts';

const project = 'rga-ats-homolog';
const names = ['RGA_DISC_APPROVED_KEY', 'AUTH_URL', 'RGA_WORKSPACE_ID'];
const [mode, ...refs] = process.argv.slice(2);
if (!['--check', '--apply'].includes(mode) || refs.length !== names.length ||
    refs.some(ref => !/^[a-zA-Z0-9_-]{1,255}:[1-9][0-9]*$/.test(ref))) {
  throw new Error('Uso: node scripts/configure-disc-homolog.mjs --check|--apply chave:1 origem:1 workspace:1');
}

function gcloud(...args) {
  try {
    return execFileSync('gcloud', [...args, '--project=' + project], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    throw new Error('Falha no gcloud. Verifique instalação, autenticação, permissões e versões no projeto ' + project);
  }
}

const [raw, origin, workspace] = refs.map(ref => {
  const [secret, version] = ref.split(':');
  return gcloud('secrets', 'versions', 'access', version, '--secret=' + secret);
});
let key;
try { key = authorizedDiscKey(JSON.parse(raw)); } catch { /* never log secret content */ }
if (!key || key.mapping.some(group => group.some((d, i) => d !== dimensions[i]))) {
  throw new Error('Manifesto inválido ou divergente da sequência D/I/S/C.');
}
if (!/^https:\/\/[a-z0-9.-]+(:[0-9]+)?\/?$/.test(origin) || !URL.canParse(origin)) {
  throw new Error('AUTH_URL deve conter somente a origem HTTPS.');
}
if (!workspace || /\s/.test(workspace)) throw new Error('RGA_WORKSPACE_ID inválido.');
console.log('Formato dos três segredos conferido. Confirme o domínio e a organização com a administração.');
if (mode === '--apply') {
  const bindings = names.map((name, i) => name + '=' + refs[i]).join(',');
  gcloud('run', 'services', 'update', 'rga-ats', '--region=us-west1', '--container=placeholder-1',
    '--update-secrets=' + bindings, '--quiet');
  console.log('Referências atualizadas no Cloud Run de homologação.');
}
