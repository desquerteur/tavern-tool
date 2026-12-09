import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planMigration } from '../ops/migrate-rulesets.mjs';
const doc = (name, fields = {}) => ({ name, fields, updateTime: '2026-12-09T12:00:00Z' });
test('only missing edition fields are tagged with narrow masks and update preconditions', () => {
  const campaigns = [doc('campaigns/a', { settings: { mapValue: { fields: { startLevel: { integerValue: '3' } } } } })];
  const characters = [doc('users/u/characters/a'), doc('users/u/characters/b', { ruleset: { stringValue: '5e-2014' } }),
    doc('users/u/characters/c', { ruleset: { nullValue: null } })];
  const before = JSON.stringify({ campaigns, characters });
  const writes = planMigration(campaigns, characters);
  assert.equal(writes.length, 2);
  assert.deepEqual(writes.map(w => w.updateMask.fieldPaths), [['settings.ruleset'], ['ruleset']]);
  assert.ok(writes.every(w => w.currentDocument.updateTime));
  assert.equal(writes[1].update.fields.ruleset.stringValue, '5e-2024');
  assert.equal(JSON.stringify({ campaigns, characters }), before);
});
test('idempotent for explicit editions and refuses unsafe snapshots', () => {
  assert.deepEqual(planMigration([], [doc('a', { ruleset: { stringValue: '5e-2024' } })]), []);
  assert.throws(() => planMigration([{ name: 'a' }], []), /updateTime/);
  assert.throws(() => planMigration([doc('a', { settings: { stringValue: 'broken' } })], []), /not a map/);
});
