# Dependency security maintenance

## grpc-js override (2026-12-09)

Firebase13.4.0 / Firestore4.20.0 currently constrain `@grpc/grpc-js` to `~1.9.0`.
That resolves to1.9.16, affected by
[GHSA-m9gg-hp2v-232j](https://github.com/advisories/GHSA-m9gg-hp2v-232j)
and [GHSA-f596-whhp-79r4](https://github.com/advisories/GHSA-f596-whhp-79r4).
The root manifest overrides only this transitive dependency to1.14.7.
Do not use `npm audit fix --force`: its suggested Firebase downgrade is not the fix.

The production app is a browser client, not a gRPC server, and admin operational
scripts use REST. No application gRPC certificate-authentication endpoint was
identified. Nevertheless, patch the installed dependency rather than carrying a
known vulnerable Node transport into tests or future server integrations.

Verified in an isolated worktree with its own install:
- `npm ci --ignore-scripts --no-audit --no-fund`
- `npm ls @grpc/grpc-js`:1.14.7, overridden
- `npm run build`: pass
- Edition unit tests:11/11 pass
- Firestore emulator security tests:232/232 pass (isolated ports9197–9199)
- `npm audit --omit=dev --package-lock-only`: zero reported vulnerabilities

Review/remove the override when upstream Firebase adopts a patched compatible
transport. This audit result covers the production dependency lockfile at the
check time, not an assurance that every application behavior is secure.
