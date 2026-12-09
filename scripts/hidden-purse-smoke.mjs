// Demo-only UI regression; no signed-in user and no database mutations.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? '../tavern-tool/shots-hidden-purse';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto('http://127.0.0.1:4181/campaigns/demo?tab=inventar');
    const purse = page.locator('.purse').filter({ has: page.getByRole('heading', { name: 'Versteckter Geldbeutel (nur DM)' }) });
    await purse.getByLabel('500 Gold', { exact: true }).waitFor();
    await purse.getByRole('button', { name: '1 Gold hinzufügen', exact: true }).click();
    await purse.getByLabel('501 Gold', { exact: true }).waitFor();
    await purse.getByRole('button', { name: '↶ Rückgängig' }).click();
    await purse.getByLabel('500 Gold', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await purse.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${width}-private-purse.png` });
    console.log(`${width}: hidden purse add/undo/layout PASS`);
    await page.close();
  }
} finally { await browser.close(); }
