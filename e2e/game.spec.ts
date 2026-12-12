import { expect, Page, test } from '@playwright/test';

// Badges depend on the time of day (Nachteule 0-5 h, Frühaufsteher 5-6 h). A fixed midday clock keeps the
// tests from being interrupted by a badge dialog when CI happens to run at night or early in the morning.
const TEST_NOW = new Date(2026, 0, 15, 12, 0, 0);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TEST_NOW);
});

const SAVE_KEY = 'linguafusion-save';
const LEGACY_SAVE_KEY = 'alchemie-fusion-save';
const BASICS = ['feuer', 'wasser', 'erde', 'luft'];

/** Starts the app with a save already in place (only on the first load, so reloads keep real progress). */
async function seedSave(page: Page, save: Record<string, unknown>, key = SAVE_KEY) {
  await page.addInitScript(
    ([storageKey, value]) => {
      if (!localStorage.getItem('linguafusion-save') && !localStorage.getItem('alchemie-fusion-save')) {
        localStorage.setItem(storageKey as string, value as string);
      }
    },
    [key, JSON.stringify(save)],
  );
}

const baseSave = {
  unlockedElements: BASICS,
  discoveredElements: BASICS,
  tutorialCompleted: true,
  // Already-owned badges keep celebration dialogs out of the way of these tests.
  badges: ['tutorial', 'first-discovery', 'first-word', 'first-combo', 'ten-discoveries', 'perfect-words'],
};

const card = (page: Page, name: string) => page.locator('.element-grid .element-card', { hasText: name }).first();
const getSave = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), SAVE_KEY);

async function combine(page: Page, a: string, b: string) {
  await card(page, a).click();
  await card(page, b).click();
  await page.getByRole('button', { name: /Kombiniere/ }).click();
}

async function solve(page: Page, answer: string) {
  await page.getByLabel('Name des Elements').fill(answer);
  await page.getByRole('button', { name: 'Prüfen' }).click();
}

test('the tutorial can be skipped and the board is usable', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Tutorial' })).toBeVisible();
  await page.getByRole('button', { name: 'Tutorial überspringen' }).click();
  await expect(page.getByRole('button', { name: 'Feuer' })).toBeVisible();
});

test('an element can be combined with itself (Feuer + Feuer = Energie)', async ({ page }) => {
  await seedSave(page, baseSave);
  await page.goto('/');

  await card(page, 'Feuer').click();
  await card(page, 'Feuer').click();
  await expect(page.locator('.combination-slot.filled')).toHaveCount(2);

  await page.getByRole('button', { name: /Kombiniere/ }).click();
  await expect(page.getByText('Neue Entdeckung!')).toBeVisible();

  await solve(page, 'Wasser');
  await expect(page.getByRole('alert')).toContainText('falsch');
  await page.getByRole('tab', { name: /Statistiken/ }).click();
  await page.getByRole('tab', { name: /Kombination/ }).click();
  await expect(page.getByText('Fehlversuche: 1')).toBeVisible();
  await solve(page, 'ENERGIE');

  const dialog = page.getByRole('dialog', { name: 'Richtig' });
  await expect(dialog).toContainText('Energie');
  await dialog.getByRole('button', { name: 'Weiter' }).click();
  await expect(card(page, 'Energie')).toBeVisible();

  const save = await getSave(page);
  expect(save.unlockedElements).toContain('energie');
  expect(save.wordsSolved).toBe(1);
  expect(save.mistakes).toBe(1);
  expect(save.perfectWords).toBe(0); // solved on the second try, so not perfect
});

test('element search filters the combination grid', async ({ page }) => {
  await seedSave(page, { ...baseSave, unlockedElements: [...BASICS, 'dampf', 'lava'], discoveredElements: [...BASICS, 'dampf', 'lava'] });
  await page.goto('/');
  await page.getByLabel('Elemente suchen').fill('lav');
  await expect(page.locator('.element-grid .element-card')).toHaveCount(1);
  await expect(card(page, 'Lava')).toBeVisible();
});

test('vocabulary review schedules a learned word and shows grammar notes', async ({ page }) => {
  await seedSave(page, { ...baseSave, unlockedElements: [...BASICS, 'baum'], discoveredElements: [...BASICS, 'baum'] });
  await page.goto('/');
  await page.getByRole('tab', { name: /Wiederholen/ }).click();
  await expect(page.getByRole('heading', { name: 'Wortschatz wiederholen' })).toBeVisible();
  await page.getByRole('button', { name: 'Antwort anzeigen' }).first().click();
  await expect(page.getByText('Artikel:')).toBeVisible();
  await page.getByRole('button', { name: /Gewusst/ }).first().click();
  await expect(page.getByText(/Demnächst/)).toBeVisible();
  await expect.poll(async () => (await getSave(page))?.reviews?.feuer?.intervalDays, { timeout: 10_000 }).toBe(1);
  await page.reload();
  await page.getByRole('tab', { name: /Wiederholen/ }).click();
  await expect(page.locator('.review-upcoming')).toContainText('Feuer');
  expect((await getSave(page)).perfectWords).toBe(0);
});

test('the installed app shell remains usable after going offline', async ({ page, context }) => {
  await seedSave(page, baseSave);
  await page.goto('/');
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) throw new Error('Service workers are unavailable');
    await navigator.serviceWorker.ready;
  });
  await expect(page.getByRole('button', { name: 'Feuer' })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Feuer' })).toBeVisible();
  await page.getByRole('tab', { name: /Wiederholen/ }).click();
  await expect(page.getByRole('heading', { name: 'Wortschatz wiederholen' })).toBeVisible();
  await page.getByRole('tab', { name: /Sammlung/ }).click();
  await expect(page.locator('.react-flow')).toBeVisible();
});

test('production preview sends security headers and includes a dedicated maskable icon', async ({ request }) => {
  const response = await request.get('/');
  expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
  const manifestResponse = await request.get('/manifest.webmanifest');
  const manifest = await manifestResponse.json();
  const maskableIcon = manifest.icons.find((icon: { purpose?: string }) => icon.purpose?.split(/\s+/).includes('maskable'));
  expect(maskableIcon).toBeDefined();
  expect(maskableIcon).toMatchObject({ sizes: '512x512', type: 'image/png' });
  const iconUrl = new URL(maskableIcon.src, manifestResponse.url()).toString();
  expect((await request.get(iconUrl)).status()).toBe(200);
});

for (const width of [320, 390, 768]) {
  test(`the game and vocabulary review fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await seedSave(page, baseSave);
    await page.goto('/');
    const headerActions = page.locator('.header-actions');
    const bounds = await headerActions.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    await page.getByRole('tab', { name: /Wiederholen/ }).click();
    const review = await page.locator('.review-card').first().boundingBox();
    expect(review).not.toBeNull();
    expect(review!.x + review!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('umlauts can be typed as ue/oe/ae/ss', async ({ page }) => {
  await seedSave(page, { ...baseSave, unlockedElements: [...BASICS, 'sand'], discoveredElements: [...BASICS, 'sand'] });
  await page.goto('/');
  await combine(page, 'Sand', 'Sand');
  await solve(page, 'Wueste');
  await expect(page.getByRole('dialog', { name: 'Richtig' })).toContainText('Wüste');
});

test('a puzzle that was open during a reload is resumed', async ({ page }) => {
  await seedSave(page, baseSave);
  await page.goto('/');
  await combine(page, 'Feuer', 'Wasser');
  await expect(page.getByText('Neue Entdeckung!')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Neue Entdeckung!')).toBeVisible();
  await solve(page, 'Dampf');
  await expect(page.getByRole('dialog', { name: 'Richtig' })).toBeVisible();
});

test('skipping a puzzle gives the element back to be found again', async ({ page }) => {
  await seedSave(page, baseSave);
  await page.goto('/');
  await combine(page, 'Feuer', 'Wasser');
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await expect(page.getByText(/Übersprungen/)).toBeVisible();
  expect((await getSave(page)).unlockedElements).not.toContain('dampf');

  await combine(page, 'Feuer', 'Wasser');
  await expect(page.getByText('Neue Entdeckung!')).toBeVisible();
});

test('repeating a known combination or trying an invalid one gives feedback and no points', async ({ page }) => {
  await seedSave(page, baseSave);
  await page.goto('/');
  await combine(page, 'Feuer', 'Wasser');
  await solve(page, 'Dampf');
  await page.getByRole('dialog', { name: 'Richtig' }).getByRole('button', { name: 'Weiter' }).click();

  await combine(page, 'Feuer', 'Wasser');
  await expect(page.getByText(/kennst du schon/)).toBeVisible();
  await expect(page.getByText('Neue Entdeckung!')).toHaveCount(0);

  await combine(page, 'Dampf', 'Erde');
  await expect(page.getByText('Aus dieser Kombination entsteht nichts.')).toBeVisible();

  const save = await getSave(page);
  expect(save.wordsSolved).toBe(1);
  expect(save.streak).toBe(0);
});

test('a corrupt save does not brick the app', async ({ page }) => {
  await seedSave(page, { unlockedElements: null });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Feuer' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('beschädigt');
  expect(await page.evaluate(() => localStorage.getItem('linguafusion-save-corrupt'))).toContain('unlockedElements');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Feuer' })).toBeVisible();
});

test('a save from before the rebrand is picked up', async ({ page }) => {
  await seedSave(
    page,
    { ...baseSave, unlockedElements: [...BASICS, 'dampf'], discoveredElements: [...BASICS, 'dampf'], hintsUsed: 3 },
    LEGACY_SAVE_KEY,
  );
  await page.goto('/');
  await expect(card(page, 'Dampf')).toBeVisible();
  await expect.poll(async () => (await getSave(page))?.unlockedElements).toContain('dampf');
});

test('resetting asks for confirmation from the statistics tab', async ({ page }) => {
  await seedSave(page, { ...baseSave, unlockedElements: [...BASICS, 'dampf'], discoveredElements: [...BASICS, 'dampf'] });
  await page.goto('/');
  await page.getByRole('tab', { name: /Statistiken/ }).click();

  let prompts = 0;
  page.once('dialog', dialog => { prompts++; void dialog.dismiss(); });
  await page.getByRole('button', { name: /Spiel zurücksetzen/ }).click();
  expect(prompts).toBe(1);
  await expect.poll(async () => (await getSave(page)).unlockedElements).toContain('dampf');

  page.once('dialog', dialog => { void dialog.accept(); });
  await page.getByRole('button', { name: /Spiel zurücksetzen/ }).click();
  await expect.poll(async () => (await getSave(page)).unlockedElements).toEqual(BASICS);
});

test('importing rejects files that are not saves', async ({ page }) => {
  await seedSave(page, baseSave);
  await page.goto('/');
  page.on('dialog', dialog => { void dialog.accept(); });
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByRole('status')).toContainText('kein gültiger Spielstand');
  expect((await getSave(page)).tutorialCompleted).toBe(true);
});

test('all tabs render and the collection loads lazily without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

  await seedSave(page, baseSave);
  await page.goto('/');
  await page.getByRole('tab', { name: /Sammlung/ }).click();
  await expect(page.locator('.react-flow')).toBeVisible();
  await page.getByRole('tab', { name: /Abzeichen/ }).click();
  await expect(page.locator('.badge-grid')).toBeVisible();
  await page.getByRole('tab', { name: /Statistiken/ }).click();
  await expect(page.locator('.stats-grid')).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('native modal dialog', () => {
  const openSettings = async (page: Page) => {
    const opener = page.getByRole('button', { name: 'Einstellungen', exact: true });
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Einstellungen' });
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate(element => (element as HTMLDialogElement).matches(':modal'))).toBe(true);
    return { opener, dialog };
  };
  const focusInsideDialog = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('dialog[open]'));

  test.beforeEach(async ({ page }) => {
    await seedSave(page, baseSave);
    await page.goto('/');
  });

  test('Escape closes it and focus returns to the opener', async ({ page }) => {
    const { opener, dialog } = await openSettings(page);
    expect(await focusInsideDialog(page)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('a backdrop click closes it, a click on its padding does not', async ({ page }) => {
    const { opener, dialog } = await openSettings(page);
    const box = (await dialog.boundingBox())!;
    await page.mouse.click(box.x + 4, box.y + box.height / 2);
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('Tab and Shift+Tab never reach the page behind the dialog', async ({ page }) => {
    await openSettings(page);
    // A native modal lets focus leave to the browser UI (document.body is active) after the last control, so
    // keyboard users can reach the address bar; the next press cycles back into the dialog, never the page.
    const focusOwner = () => page.evaluate(() => {
      const active = document.activeElement;
      if (active?.closest('dialog[open]')) return 'dialog';
      return active === document.body || active === null ? 'browser' : 'page';
    });
    for (const key of ['Tab', 'Shift+Tab']) {
      let previous = 'dialog';
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press(key);
        const owner = await focusOwner();
        expect(owner, `${key} #${i + 1}`).not.toBe('page');
        if (previous === 'browser') expect(owner, `${key} #${i + 1} returns to the dialog`).toBe('dialog');
        previous = owner;
      }
    }
  });

  test('a toast raised while the dialog is open shows above the backdrop', async ({ page }) => {
    const { dialog } = await openSettings(page);
    page.on('dialog', prompt => { void prompt.accept(); });
    await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    const toast = page.locator('.toast');
    await expect(toast).toContainText('kein gültiger Spielstand');
    expect(await toast.evaluate(element => element.matches(':popover-open'))).toBe(true);
    await expect(dialog).toBeVisible();
  });

  test('light dismiss works without closedby support (Safari fallback)', async ({ page }) => {
    await page.addInitScript(() => { delete (HTMLDialogElement.prototype as { closedBy?: string }).closedBy; });
    await page.reload();
    expect(await page.evaluate(() => 'closedBy' in HTMLDialogElement.prototype)).toBe(false);
    const { opener, dialog } = await openSettings(page);
    const box = (await dialog.boundingBox())!;
    await page.mouse.click(box.x + 4, box.y + box.height / 2);
    await expect(dialog).toBeVisible();
    // A drag that starts inside and ends on the backdrop (text selection) must not dismiss.
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(4, 4);
    await page.mouse.up();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test('the dialog fits a 320px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const { dialog } = await openSettings(page);
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(box.y + box.height).toBeLessThanOrEqual(640);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
