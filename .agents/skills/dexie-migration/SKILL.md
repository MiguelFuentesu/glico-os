---
name: dexie-migration
description: >-
  Safely evolve the IndexedDB schema in Dexie.js by incrementing schemaVersion, writing an
  idempotent .upgrade() transaction, syncing Zod backup schemas, and testing v(n-1) to v(n)
  migration in Vitest. Do NOT use for localStorage BYOK settings or non-IndexedDB state.
---

# Dexie.js Schema Migration Procedure

Every change to IndexedDB tables, indexes, or required fields in `src/db/database.ts` must preserve existing user metabolic history offline.

## Steps

1. **Inspect Current Schema & `STATE.md`:**
   - Read `src/db/database.ts` and `src/types/core.ts` to identify the current `schemaVersion` (`n - 1`).
2. **Update TypeScript & Zod Schemas:**
   - Update interfaces in `src/types/core.ts` and backup import/export Zod schemas so `v(n)` exports validate cleanly and legacy `v(n-1)` imports remain backward-compatible or cleanly migrated.
3. **Add Sequential Version Block in `src/db/database.ts`:**
   - **Never edit an existing `this.version(k)` block** once released. Always append `this.version(n).stores({...}).upgrade(async (tx) => { ... })`.
   - Write the `.upgrade(tx => ...)` callback to be **idempotent** (check if fields already exist or use safe defaults before overwriting).
   - Never inject PII or mock history rows inside `.upgrade()`.
4. **Add Migration Unit Test (Vitest + `fake-indexeddb`):**
   - Seed a `v(n-1)` database instance with representative `UserProfile`, `FoodItem`, `MealEntry`, `DailyLog`, `PantryItem`, and `BodyMetric` records.
   - Open the database with `v(n)` schema, run queries, and assert 100% record preservation and expected field transformations.
   - Re-run migration logic to verify idempotency.
5. **Verify & Record:**
   - Run `npx tsc --noEmit` and `npm test`.
   - Log a new ADR in `STATE.md` documenting `schemaVersion` `n-1 -> n`.
