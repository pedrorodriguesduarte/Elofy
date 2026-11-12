import { expect, test } from '@playwright/test';

/** Páginas principais: abrem, não rolam para o lado e mostram o aviso da Riot no rodapé. */
const PAGES: { path: string; text?: string }[] = [
  { path: '/pt-BR' },
  { path: '/pt-BR/tier-list', text: 'Ahri' },
  { path: '/pt-BR/tier-list?view=broadcast', text: 'Ahri' },
  { path: '/pt-BR/champions/Ahri', text: 'Ahri' },
  { path: '/pt-BR/champions/Ahri/sheet?view=broadcast', text: 'Ahri' },
  { path: '/pt-BR/draft' },
  { path: '/pt-BR/items' },
  { path: '/pt-BR/calendar' },
  { path: '/pt-BR/method', text: 'Como calculamos' },
  { path: '/en/method', text: 'How we calculate' },
  { path: '/es/why', text: 'Por qué Elofy' },
];

for (const { path, text } of PAGES) {
  test(`${path} abre sem rolagem horizontal`, async ({ page }, testInfo) => {
    // domcontentloaded: as imagens vêm do CDN da Riot e não devem decidir o teste.
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), path).toBe(200);

    if (text) await expect(page.locator('main')).toContainText(text);
    await expect(page.getByRole('contentinfo')).toContainText('Riot Games');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `rolagem horizontal em ${path}`).toBeLessThanOrEqual(1);

    await testInfo.attach(`${testInfo.project.name}${path.replace(/[/?=]/g, '_')}.png`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
}

test('modo transmissão da tier list mantém a coluna de partidas', async ({ page }) => {
  await page.goto('/pt-BR/tier-list?view=broadcast', { waitUntil: 'domcontentloaded' });
  // Pode haver duas tabelas (com nota e amostra pequena, issue #76): olha a principal.
  const headers = page.locator('table').first().locator('thead th');
  await expect(headers.filter({ hasText: /partidas/i })).toHaveCount(1);
  await expect(headers.filter({ hasText: /banimento|ban/i })).toHaveCount(0);
});
