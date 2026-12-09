import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const origin = new URL(process.env.RGA_AUDIT_URL);
const output = process.env.RGA_AUDIT_OUTPUT;
assert(origin.hostname === '127.0.0.1' && output);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const go = (path) => page.goto(origin.origin + path, { waitUntil: 'domcontentloaded' });
const width = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

try {
  await go('/share/' + 'a'.repeat(43));
  await page.getByRole('heading', { name: 'Empresa Horizonte' }).waitFor();
  await width();
  await page.screenshot({ path: output + '/portal-cliente.png' });
  assert.equal(await page.getByText('Ana Exemplo', { exact: true }).count(), 0);

  for (const letter of ['b', 'c']) {
    const response = await go('/share/' + letter.repeat(43));
    assert.equal(response.status(), 404);
    assert.equal(await page.getByRole('heading', { name: 'Empresa Horizonte' }).count(), 0);
  }

  await go('/careers/ux-other/vaga-publica');
  await page.getByRole('heading', { name: 'Vaga pública fictícia' }).waitFor();
  await page.getByRole('link', { name: 'Quero me candidatar' }).click();
  assert.equal(new URL(page.url()).hash, '#candidatura');
  await width();
  await page.screenshot({ path: output + '/candidatura-inicio.png' });

  await go('/avaliacao-disc#invalido');
  await page.getByRole('alert').getByText(/inválido|expirado/).waitFor();
  await width();
  console.log('Portal cliente, link revogado, escopo de outra organização, início da candidatura e DISC inválido verificados em 390×844.');
} finally {
  await browser.close();
}
