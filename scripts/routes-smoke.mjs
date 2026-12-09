// Production-preview route/chunk checks. External services are blocked; no account or data writes.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:4181';
const browser = await chromium.launch({ channel: 'chrome' });
const routes = ['/characters', '/builder', '/sheet/demo', '/campaigns/demo', '/join', '/dice', '/initiative', '/maps', '/rules', '/content', '/login', '/profile', '/about', '/feedback'];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    for (const path of routes) {
      await page.goto(base + path);
      await page.locator('.shell').waitFor();
      await page.waitForLoadState('networkidle');
      await page.getByText('Seite wird geladen …', { exact: true }).waitFor({ state: 'hidden' });
      assert.equal(await page.getByText('Seite konnte nicht geladen werden', { exact: true }).count(), 0, path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, path);
    }
    assert.deepEqual(failures, []);
    console.log(`${width}: all ${routes.length} production routes loaded without page errors or overflow`);
    await page.close();
  }
  const page = await browser.newPage();
  const loaded = [];
  page.on('request', request => { if (new URL(request.url()).pathname.endsWith('.js')) loaded.push(request.url()); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto(base + '/dice'); await page.waitForLoadState('networkidle');
  assert.ok(!loaded.some(url => /\/(2014|Builder|Sheet|Campaigns)-/.test(url)), 'dice route must not fetch unrelated page/2014 chunks');
  await page.goto(base + '/rules?edition=5e-2014&tab=species');
  await page.getByText('Hill Dwarf', { exact: true }).waitFor();
  assert.ok(loaded.some(url => /\/2014-/.test(url)), '2014 data loaded on demand');
  await page.close();
  const failed = await browser.newPage();
  await failed.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname !== '127.0.0.1' || /\/Sheet-.*\.js$/.test(url.pathname) ? route.abort() : route.continue();
  });
  await failed.goto(base + '/sheet/demo');
  await failed.getByRole('heading', { name: 'Seite konnte nicht geladen werden' }).waitFor();
  assert.ok(await failed.getByRole('button', { name: 'Neu laden', exact: true }).isVisible());
  assert.ok(await failed.locator('.topbar').isVisible());
  await failed.locator('.desk-nav').getByRole('link', { name: 'Würfel', exact: true }).click();
  await failed.getByRole('heading', { name: 'Würfel', exact: true }).waitFor();
  assert.equal(await failed.getByRole('heading', { name: 'Seite konnte nicht geladen werden' }).count(), 0);
  console.log('PASS lazy2014 data and recoverable failed route chunk');
} finally { await browser.close(); }
