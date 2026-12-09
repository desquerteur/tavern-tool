// Explicitly tag legacy records as 2024. Dry-run by default; no character conversion.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function planMigration(campaigns, characters) {
  return [...campaigns.map(doc => ({ doc, field: 'settings.ruleset', fields: doc.fields?.settings?.mapValue?.fields })),
    ...characters.map(doc => ({ doc, field: 'ruleset', fields: doc.fields }))]
    .filter(row => !Object.hasOwn(row.fields ?? {}, 'ruleset'))
    .map(({ doc, field }) => {
      if (!doc.name || !doc.updateTime) throw new Error('Migration requires document name and updateTime');
      // Do not replace malformed settings with a new map.
      if (field.includes('.') && doc.fields?.settings && !doc.fields.settings.mapValue)
        throw new Error('Campaign settings is not a map; review manually');
      return { update: { name: doc.name, fields: field.includes('.')
        ? { settings: { mapValue: { fields: { ruleset: { stringValue: '5e-2024' } } } } }
        : { ruleset: { stringValue: '5e-2024' } } },
        updateMask: { fieldPaths: [field] }, currentDocument: { updateTime: doc.updateTime } };
    });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--apply')) throw new Error('Usage: node ops/migrate-rulesets.mjs [--apply]');
  const require = createRequire(import.meta.url);
  const auth = require(join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
  const cfg = require(join(homedir(), '.config/configstore/firebase-tools.json'));
  const token = await auth.getAccessToken(cfg.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']);
  const base = 'https://firestore.googleapis.com/v1/projects/dnd-tavern-tool/databases/(default)/documents';
  const api = async (path, body) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new Error(`Firestore HTTP ${r.status}; no credentials or response payload logged`);
    return r.json();
  };
  const campaigns = []; let page = '';
  do {
    const r = await api('/campaigns?pageSize=100' + (page ? '&pageToken=' + encodeURIComponent(page) : ''));
    campaigns.push(...r.documents ?? []); page = r.nextPageToken ?? '';
  } while (page);
  const characters = []; let last;
  do {
    const rows = await api(':runQuery', { structuredQuery: {
      from: [{ collectionId: 'characters', allDescendants: true }],
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], limit: 500,
      ...(last ? { startAt: { values: [{ referenceValue: last }], before: false } } : {}) } });
    const docs = rows.flatMap(row => row.document ? [row.document] : []);
    characters.push(...docs);
    last = docs.length === 500 ? docs.at(-1).name : undefined;
  } while (last);
  const writes = planMigration(campaigns, characters);
  const dir = join(fileURLToPath(new URL('.', import.meta.url)), 'backup-rulesets-' + new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'snapshot.json'), JSON.stringify({ campaigns, characters }, null, 2));
  writeFileSync(join(dir, 'plan.json'), JSON.stringify(writes, null, 2));
  console.log(`Backup: ${dir}; scanned ${campaigns.length} campaigns, ${characters.length} characters; ${writes.length} missing edition tags.`);
  if (!args.includes('--apply')) { console.log('Dry run: no database writes. Review plan.json before --apply.'); return; }
  // One atomic commit, refusing oversized migrations rather than partly modifying the database.
  if (writes.length > 400) throw new Error('More than400 writes: split into reviewed transactions before applying');
  if (writes.length) await api(':commit', { writes });
  writeFileSync(join(dir, 'applied.json'), JSON.stringify({ at: new Date().toISOString(), writes: writes.length }));
  console.log(`Applied ${writes.length} edition tags atomically. No other fields changed.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
