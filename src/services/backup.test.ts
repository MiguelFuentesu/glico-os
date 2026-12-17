import { beforeEach, describe, expect, it } from 'vitest';
import { ensureDatabaseSeeded, GlicoDatabase } from '../db/database';
import { saveByokCredentials } from './credentials';
import { exportBackupJson, importBackupJson } from './backup';

describe('JSON Backup & Restore (Zero BYOK leakage + Zod)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('excludes BYOK credentials from exported JSON and restores cleanly into Dexie', async () => {
    saveByokCredentials({
      geminiApiKey: 'test-secret-gemini-fixture',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'test-secret-anon-fixture',
      telegramBotToken: 'test-secret-tg-fixture',
      telegramChatId: '987654321',
    });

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

    expect(jsonText).not.toContain('test-secret-gemini-fixture');
    expect(jsonText).not.toContain('test-secret-anon-fixture');
    expect(jsonText).not.toContain('test-secret-tg-fixture');
    expect(jsonText).not.toContain('example.supabase.co');

    const destDb = new GlicoDatabase(`GlicoBackupDest_${Date.now()}`);
    const importRes = await importBackupJson(jsonText, destDb);
    expect(importRes.ok).toBe(true);
    if (importRes.ok) {
      expect(importRes.counts.foods).toBe(22);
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
