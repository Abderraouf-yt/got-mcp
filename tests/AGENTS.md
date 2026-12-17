# tests/ — node:test suite

## Purpose

Regression suite for the graph engine, evidence ingestion, perspectives, reporter and persistence layers.

## Ownership

- `tests/*.test.ts` — the suite that `npm test` runs.
- `tests/utils/schema_validator.ts` — shared helper.
- `tests/controller-loop.test.mjs`, `tests/live-test.js` — manual integration scripts that import `../dist/...` (run `npm run build` first); not part of `npm test`.

## Local Contracts

- Runner: `npm test` = `node --import tsx --test tests/*.test.ts`. Single file: `npx tsx --test tests/<name>.test.ts`.
- Only `tests/*.test.ts` files are picked up by the `npm test` glob.
- Use `node:test` + `node:assert/strict`; import source modules from `../src/...` with the `.js` extension.
- Tests that pass a persistence path write under `tests/tmp_sync/` (gitignored) and must not leave tracked files behind.
- Each test builds its own `ThoughtGraph`; never mutate the shared default session instance.

## Work Guidance

- Name new files `tests/<area>.test.ts` so the glob picks them up.
- The persistence watcher is `unref()`ed — a test file needs no teardown to let the process exit.

## Verification

- `npm test` — exit 0, zero failures.

## Child DOX Index

(none yet)
