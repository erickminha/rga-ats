import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright-core';

const version = process.env.RGA_AUDIT_VERSION;
const origin = new URL(process.env.RGA_AUDIT_URL);
const output = process.env.RGA_AUDIT_OUTPUT;
assert(['antes', 'depois'].includes(version) && output && origin.hostname === '127.0.0.1');
const after = version === 'depois';
const viewport = { width: Number(process.env.RGA_AUDIT_WIDTH ?? 1440), height: Number(process.env.RGA_AUDIT_HEIGHT ?? 900) };
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ viewport, acceptDownloads: true, timezoneId: 'America/Sao_Paulo' });
const page = await context.newPage();
page.setDefaultTimeout(60_000);
const reports = [];
const log = [];
page.on('pageerror', error => log.push(error.message));
const go = (path) => page.goto(new URL(path, origin).href, { waitUntil: 'domcontentloaded' });
const heading = (name) => page.getByRole('heading', { name, exact: true }).first().waitFor();
const screenshot = (name) => page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled', caret: 'initial', timeout: 10_000 });
const button = (name) => page.getByRole('button', { name, exact: true });
const link = (name) => page.getByRole('link', { name, exact: true });
const pipeline = '/pipeline?posting=ux-job&view=kanban';
const card = (id) => page.locator('#perfil-' + id);

let clicks;
let entries;
let keyboard;
const click = async (locator) => {
  await locator.click();
  clicks++;
};
const type = async (locator, value) => {
  await locator.fill(value);
  entries++;
};

async function signIn(email) {
  await go('/login');
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=password]').fill('Auditoria-local-2026!');
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await page.waitForURL(url => url.pathname !== '/login');
}

async function scenario(name, prepare, run) {
  clicks = 0;
  if (process.env.RGA_AUDIT_ONLY && !process.env.RGA_AUDIT_ONLY.split(',').includes(name)) return;
  entries = 0;
  keyboard = 0;
  let started;
  const report = { name, clicks: null, entries: null, ms: null, result: 'pendente' };
  await context.tracing.start({ screenshots: true, snapshots: true });
  try {
    await prepare();
    await page.waitForLoadState('networkidle');
    await screenshot(name + '-inicio');
    started = performance.now();
    await run();
    report.ms = Math.round(performance.now() - started);
    await screenshot(name + '-resultado');
    report.result = 'passou';
  } catch (error) {
    report.result = error.message.split('\n').slice(0, 7).join('\n');
  } finally {
    report.clicks = clicks;
    report.entries = entries;
    report.keyboard = keyboard;
    reports.push(report);
    console.log(JSON.stringify(report));
    await context.tracing.stop({ path: output + '/' + name + '.zip' });
  }
}

try {
  await signIn('admin@example.test');
  await scenario('agenda-do-dia', async () => {
    await go('/dashboard');
    await heading(after ? 'Painel de recrutamento' : 'Olá, Recrutadora');
  }, async () => {
    await click(after ? page.getByRole('link', { name: /Abrir agenda de hoje/ }) : link('Ver agenda'));
    await heading('Entrevistas');
    await page.getByText('Entrevista de atendimento', { exact: true }).waitFor();
    if (after) assert.equal(new URL(page.url()).searchParams.get('periodo'), 'hoje');
  });

  await scenario('voltar-com-busca', async () => {
    await go('/contacts?q=Beto');
    await link('Beto Exemplo').waitFor();
  }, async () => {
    await click(link('Beto Exemplo'));
    await heading('Beto Exemplo');
    await click(link('Voltar ao banco de talentos'));
    await heading('Banco de talentos');
    if (!after) {
      const field = page.locator('input[type=search]').first();
      await type(field, 'Beto');
      await field.press('Enter');
      keyboard++;
    }
    await page.waitForURL(url => url.searchParams.get('q') === 'Beto');
    await link('Beto Exemplo').waitFor();
    assert.equal(await link('Clara Exemplo').count(), 0);
  });

  if (process.env.RGA_AUDIT_MUTATE === '1') {
    await scenario('incluir-candidato', async () => {
      await go('/contacts/busca?posting=ux-job&todos=1&q=Beto');
      await card('ux-beto').waitFor();
    }, async () => {
      if (after) {
        await click(card('ux-beto').getByRole('button', { name: 'Incluir no funil' }));
      } else {
        await click(card('ux-beto').getByRole('button', { name: '+ Adicionar', exact: true }));
        await click(button('Revisar selecionados (1)'));
        await click(button('Confirmar inclusão sem enviar mensagens'));
      }
      await card('ux-beto').getByText(/Já vinculado a esta vaga/).waitFor();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await card('ux-beto').getByText(/Já vinculado a esta vaga/).waitFor();
    });

    await scenario('mover-no-funil', async () => {
      await go(pipeline);
      await link('Ana Exemplo').waitFor();
    }, async () => {
      const card = link('Ana Exemplo').locator('..');
      if (after) {
        await click(card.getByRole('button', { name: 'Avançar para Entrevista de triagem' }));
      } else {
        await click(card.getByRole('button', { name: 'Etapa: Triagem inicial' }));
        await click(page.getByRole('menuitem', { name: 'Entrevista de triagem' }));
      }
      const stage = page.getByRole('heading', { name: /Entrevista de triagem/ }).locator('..');
      await stage.getByRole('link', { name: 'Ana Exemplo', exact: true }).waitFor();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await stage.getByRole('link', { name: 'Ana Exemplo', exact: true }).waitFor();
    });

    await scenario('gerar-disc', async () => {
      await go('/disc?vaga=ux-job&participacao=ux-candidacy');
      await heading('Central DISC');
    }, async () => {
      await click(button('Gerar link DISC fictício'));
      const individual = page.getByLabel('Link individual', { exact: true });
      await individual.waitFor();
      const url = new URL(await individual.inputValue());
      assert.equal(url.pathname, '/avaliacao-disc');
      await click(button('Copiar link'));
      const publicPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await publicPage.goto(origin.origin + url.pathname + url.search + url.hash);
      await publicPage.getByText('Ana Exemplo', { exact: true }).waitFor();
      await publicPage.getByRole('progressbar').waitFor();
      assert.equal(await publicPage.evaluate(() => document.documentElement.scrollWidth), 390);
      await publicPage.close();
    });
  }

  await scenario('baixar-parecer', async () => {
    await go('/candidates/ux-candidacy');
    await heading('Ana Exemplo');
  }, async () => {
    await click(after ? link('Abrir parecer') : page.getByText('Parecer · Rascunho', { exact: true }));
    const formats = [
      { name: /Baixar (?:Word \(\.docx\)|DOCX editável) do rascunho salvo/, magic: 'PK' },
      { name: /^Baixar PDF$/, magic: '%PDF' },
    ];
    for (const { name, magic } of formats) {
      const control = page.getByRole('link', { name }).first();
      if (!after && magic === '%PDF' && !(await control.count())) {
        throw new Error('O baseline não oferece PDF de rascunho nesta ficha RGA. DOCX conferido.');
      }
      await control.waitFor();
      const [download] = await Promise.all([page.waitForEvent('download'), click(control)]);
      assert.equal(await download.failure(), null);
      const data = await readFile(await download.path());
      assert.equal(data.subarray(0, magic.length).toString(), magic);
    }
  });

  await scenario('consultar-assistente', async () => {
    await go('/search');
    await page.getByPlaceholder(/Descreva o perfil profissional/).waitFor();
  }, async () => {
    const input = page.getByPlaceholder(/Descreva o perfil profissional/);
    await type(input, 'Quantas vagas abertas temos?');
    await input.press('Enter');
    keyboard++;
    await page.getByText(/2 vaga\(s\)|indisponível|Não foi possível responder/i).last().waitFor();
  });

  await scenario('voltar-ao-funil', async () => {
    await go(pipeline);
    await link('Ana Exemplo').waitFor();
  }, async () => {
    await click(link('Ana Exemplo'));
    await heading('Ana Exemplo');
    if (after) await click(link('Voltar à lista'));
    else await page.goBack({ waitUntil: 'domcontentloaded' });
    await page.waitForURL(url => url.pathname === '/pipeline');
    assert.equal(new URL(page.url()).searchParams.get('posting'), 'ux-job');
    assert.equal(new URL(page.url()).searchParams.get('view'), 'kanban');
  });

  await scenario('acesso-restrito', async () => {
    await context.clearCookies();
    await signIn('interviewer@example.test');
    await go('/interviews');
    await heading('Entrevistas');
  }, async () => {
    assert.equal(await page.getByRole('link', { name: 'Empresas clientes', exact: true }).count(), 0);
    await go('/candidates/ux-candidacy');
    await page.waitForURL(url => url.pathname !== '/candidates/ux-candidacy', { timeout: 5_000 }).catch(() => {});
    assert.equal(await page.getByRole('heading', { name: 'Ana Exemplo', exact: true }).count(), 0);
  });
} finally {
  await writeFile(output + '/resultados.json', JSON.stringify({ version, viewport, reports, pageErrors: log }, null, 2));
  await browser.close();
}
if (reports.some(report => report.result !== 'passou')) process.exitCode = 1;
