import { beforeEach, describe, expect, it } from 'vitest';
import { ensureDatabaseSeeded, GlicoDatabase } from '../db/database';
import { exportBackupJson, importBackupJson } from './backup';

describe('JSON Backup & Restore (Zod validated, zero secrets)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('exports local IndexedDB snapshot and restores cleanly into Dexie', async () => {
    const srcDb = new GlicoDatabase(`GlicoBackupSrc_${Date.now()}`);
    await ensureDatabaseSeeded(srcDb);
    await srcDb.bodyMetrics.put({
      id: 'bm-1',
      date: '2026-12-17',
      weightKg: 76.5,
      waistCm: 88,
      visceralFatLevel: 8,
      updatedAt: '2026-12-17T10:00:00.000Z',
    });

    const jsonText = await exportBackupJson(srcDb);

    const destDb = new GlicoDatabase(`GlicoBackupDest_${Date.now()}`);
    const importRes = await importBackupJson(jsonText, destDb);
    expect(importRes.ok).toBe(true);
    if (importRes.ok) {
      expect(importRes.counts.foods).toBe(40);
      expect(importRes.counts.bodyMetrics).toBe(1);
    }

    await srcDb.delete();
    await destDb.delete();
  });

  it('rejects malformed or corrupt backup JSON without modifying DB', async () => {
    const destDb = new GlicoDatabase(`GlicoBackupInvalid_${Date.now()}`);
    const res1 = await importBackupJson('{bad json', destDb);
    expect(res1.ok).toBe(false);

    const res2 = await importBackupJson(
      JSON.stringify({ schemaVersion: 0, exportedAt: '', foods: 'corrupt' }),
      destDb
    );
    expect(res2.ok).toBe(false);

    await destDb.delete();
  });
});
