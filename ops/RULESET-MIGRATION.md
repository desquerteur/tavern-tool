# Legacy edition tagging

Run from the repository root on lexivers with the existing Firebase CLI owner login:

```powershell
node --test tests/ruleset-migration.test.mjs
node ops/migrate-rulesets.mjs
```

The default is read-only. It paginates campaigns and the characters collection group,
then saves an ignored `ops/backup-rulesets-<timestamp>/snapshot.json` and `plan.json`.
Only absent edition fields are planned: character `ruleset` and campaign
`settings.ruleset`, both `5e-2024`. Explicit editions, including invalid/null values,
are not silently rewritten. Review those manually if found. This is tagging, not
conversion between editions.

After the edition release has passed build, rules tests and signed-in UI checks,
review the plan and run:

```powershell
node ops/migrate-rulesets.mjs --apply
node ops/migrate-rulesets.mjs
```

Apply rescans and creates a fresh backup. Each write masks only its edition field
and requires the scanned document updateTime. A concurrent edit aborts the entire
atomic commit; rerun the dry run and review again. More than400 candidates is
refused rather than applied in partial batches. No party refs, balances, membership,
inventory, abilities or other settings are changed. Never use attach-all as a
migration: characters deliberately removed from the party must stay removed.

Verify zero missing tags after apply and compare all non-edition fields against
the backup. In particular check Kekse and London1900 party refs. An existing
record without an explicit tag is interpreted as2024 by the engine before migration.
The9Dec dry run found2 campaigns and10 characters,12 missing tags; it wrote no
database changes. Backup JSON contains private user data and must never be pushed.

Rollback, if needed, should remove only the newly added field under a fresh
updateTime precondition. Do not overwrite whole documents from backup: that would
erase changes made by players since the snapshot. No automatic rollback is provided.
