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

test('busca rápida (Ctrl+K) leva ao campeão e oferece o invocador', async ({ page }, testInfo) => {
  // No tablet e no celular a busca rápida fica escondida: lá vale o ☰ com o formulário.
  test.skip(testInfo.project.name !== 'desktop-1440', 'só no desktop');
  await page.goto('/pt-BR/tier-list', { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog');
  // O clique pode chegar antes da hidratação (suíte em paralelo): tenta até a janela abrir.
  await expect(async () => {
    await page.getByRole('button', { name: /Buscar campeão, página ou Nome#TAG/ }).click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  await page.keyboard.type('Faker#KR1');
  await expect(dialog.getByText('Buscar o invocador Faker#KR1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Ahri');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pt-BR\/champions\/Ahri/);
});

test('CDN da Riot bloqueado: nenhuma imagem fica como caixa preta vazia (issue #81)', async ({
  page,
}) => {
  await page.route('**://ddragon.leagueoflegends.com/**', (route) => route.abort());
  for (const path of ['/pt-BR', '/pt-BR/champions', '/pt-BR/champions/Ahri', '/pt-BR/draft']) {
    await page.goto(path, { waitUntil: 'load' });
    // Dá tempo de o plano B entrar e confere: toda <img> do CDN some e dá lugar a texto.
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              [...document.images].filter(
                (i) => i.src.includes('ddragon.leagueoflegends.com') && i.complete,
              ).length,
          ),
        { message: `imagens do CDN ainda na tela em ${path}` },
      )
      .toBe(0);
    await expect(page.locator('main')).not.toBeEmpty();
  }
});
