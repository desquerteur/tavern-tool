// Actual application transaction functions, isolated Firestore emulator and mocked emulator identities.
// Run with FIRESTORE_EMULATOR_HOST=127.0.0.1:9198, never against a real project.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:9198');
const projectId = 'demo-private-purse';
const env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4181', '--strictPort'], { stdio: 'ignore' });
let browser;
try {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'campaigns/c1'), { ownerId: 'dm', members: ['dm', 'p1'] });
    await setDoc(doc(context.firestore(), 'campaigns/c1/dm/inventory'), { items: [{ id: 'a', name: 'Secret', qty: 1, notes: '' }], coins: { gp: 10 }, coinLog: [] });
  });
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch('http://127.0.0.1:4181')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.ok(ready);
  browser = await chromium.launch({ channel: 'chrome' });
  async function client(uid) {
    const page = await browser.newPage();
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (!['127.0.0.1', 'localhost'].includes(url.hostname)) return route.abort();
      if (url.pathname === '/src/lib/firebase.ts') {
        const response = await route.fetch();
        const original = await response.text();
        const body = original.replace(/const useEmulator = [^\n]+;/, 'const useEmulator = true;')
          .replaceAll('demo-tavern', projectId).replaceAll('9099', '9189')
          .replace(/connectFirestoreEmulator\(db, "127.0.0.1", 8089\)/,
            `connectFirestoreEmulator(db, "127.0.0.1", 9198, {mockUserToken:{sub:"${uid}",user_id:"${uid}"}})`);
        assert.ok(body.includes('mockUserToken'), 'emulator identity patch applied');
        return route.fulfill({ response, body });
      }
      return route.continue();
    });
    await page.goto('http://127.0.0.1:4181/campaigns/demo');
    return page;
  }
  const dm = await client('dm');
  await dm.evaluate(async () => {
    const coins = await import('/src/lib/coins.ts');
    const campaign = await import('/src/lib/campaigns.ts');
    await Promise.all([
      coins.changeHiddenCoins('c1', { gp: 1 }, 'Private loot', { uid: 'dm' }),
      campaign.saveHiddenInventory('c1', { items: [{ id: 'b', name: 'Edited secret', qty: 1, notes: '' }], coins: { gp: 0 } }),
    ]);
  });
  const read = async () => (await getDoc(doc(env.authenticatedContext('dm').firestore(), 'campaigns/c1/dm/inventory'))).data();
  let data = await read();
  assert.equal(data.coins.gp, 11); assert.equal(data.items[0].id, 'b'); assert.equal(data.coinLog.length, 1);
  await dm.evaluate(async () => (await import('/src/lib/coins.ts')).changeHiddenCoins('c1', {}, undefined, { uid: 'dm' }, true));
  data = await read(); assert.equal(data.coins.gp, 10); assert.equal(data.coinLog.length, 0); assert.equal(data.items[0].id, 'b');
  assert.equal(await dm.evaluate(async () => { try { await (await import('/src/lib/coins.ts')).changeHiddenCoins('c1', { gp: -100 }); return false; } catch { return true; } }), true);
  const player = await client('p1');
  assert.equal(await player.evaluate(async () => { try { await (await import('/src/lib/coins.ts')).changeHiddenCoins('c1', { gp: 100 }); return false; } catch { return true; } }), true);
  assert.equal((await read()).coins.gp, 10);
  console.log('PASS actual hidden-purse transactions: add, concurrent item edit, undo, overdraft, player denial; no live writes.');
} finally {
  await browser?.close(); server.kill(); await env.cleanup();
}
