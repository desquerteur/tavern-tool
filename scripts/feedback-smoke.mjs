// Offline UI smoke: synthetic user, no Firebase reads/writes; run against Vite dev.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const out = process.argv[2] || '../tavern-tool/shots-feedback-resume';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/src/lib/useUser.ts') return route.fulfill({ contentType: 'application/javascript', body: 'export function useUser(){return {uid:"offline-test",displayName:"Offline tester"}}' });
      if (url.hostname !== '127.0.0.1') return route.abort();
      return route.continue();
    });
    await page.goto('http://127.0.0.1:4181/dice');
    if (width === 390) {
      assert.equal(await page.getByRole('button', { name: 'Feedback geben' }).isVisible(), false);
      await page.getByRole('button', { name: 'Menü', exact: true }).click();
      await page.locator('.drawer-item').filter({ hasText: 'Feedback' }).click();
    } else await page.getByRole('button', { name: 'Feedback geben' }).click();
    await page.getByRole('radio', { name: 'Feature anfragen' }).click();
    await page.locator('.fb-field textarea').fill('Offline screenshot test');
    await page.screenshot({ path: `${out}/${width}-dialog.png`, fullPage: true });
    await page.getByLabel('Screenshot anhängen').evaluate(el => el.click());
    await page.locator('.fb-canvas').waitFor({ timeout: 60000 });
    const canvas = page.locator('.fb-canvas');
    const box = await canvas.boundingBox();
    const drag = async (x1,y1,x2,y2) => {
      await page.mouse.move(box.x + box.width*x1, box.y + box.height*y1);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width*x2, box.y + box.height*y2, { steps: 8 });
      await page.mouse.up();
    };
    await drag(.1,.2,.4,.4);
    assert.deepEqual(await canvas.evaluate(c => [...c.getContext('2d').getImageData(c.width*.25,c.height*.3,1,1).data]), [0,0,0,255]);
    await page.getByRole('button', { name: 'Rückgängig' }).click();
    await page.getByRole('button', { name: 'Wiederholen' }).click();
    await page.getByRole('button', { name: 'Stift', exact: false }).click();
    await drag(.5,.4,.7,.5);
    await page.getByRole('button', { name: 'Zuschneiden', exact: false }).click();
    await drag(.05,.05,.95,.8);
    await page.screenshot({ path: `${out}/${width}-editor.png`, fullPage: true });
    const upload = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 120;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#123456'; ctx.fillRect(0,0,200,120);
      return c.toDataURL('image/png').split(',')[1];
    });
    await page.locator('.fb-upload input').setInputFiles({ name: 'offline.png', mimeType: 'image/png', buffer: Buffer.from(upload, 'base64') });
    await page.waitForFunction(() => document.querySelector('.fb-canvas')?.width === 200);
    assert.equal(await page.getByRole('button', { name: 'Rückgängig' }).isDisabled(), true);
    await page.getByRole('button', { name: 'Übernehmen' }).click();
    await page.locator('.fb-shot img').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth-window.innerWidth),0);
    const privacy = await page.evaluate(async () => {
      history.replaceState(null,'','/dice?oobCode=secret&token=secret&safe=ok#access_token=secret');
      const m = await import('/src/lib/feedback.ts');
      return { context: m.collectContext(false), text: m.redactCredentials('Bearer abc.def token=secret password: hidden') };
    });
    assert.equal(JSON.stringify(privacy).includes('secret'), false);
    assert.equal(privacy.text.includes('abc.def'), false);
    assert.equal(privacy.context.path, '/dice?safe=ok');
    console.log(`${width}: modal, hidden capture, baked redaction, undo/redo, pen, crop, upload resets history, privacy, overflow PASS`);
    await page.close();
  }
} finally { await browser.close(); }
