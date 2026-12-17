import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearByokCredentials,
  grantAiConsent,
  hasAiConsent,
  loadByokCredentials,
  revokeAiConsent,
  saveByokCredentials,
} from './credentials';

describe('BYOK localStorage credentials & AI consent', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores and loads BYOK credentials exclusively in localStorage and trims values', () => {
    saveByokCredentials({
      geminiApiKey: '  test-gemini-key-fixture  ',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'test-anon-fixture',
      telegramBotToken: '',
      telegramChatId: '123456',
    });

    const loaded = loadByokCredentials();
    expect(loaded.geminiApiKey).toBe('test-gemini-key-fixture');
    expect(loaded.supabaseUrl).toBe('https://example.supabase.co');
    expect(loaded.telegramBotToken).toBe('');
    expect(loaded.telegramChatId).toBe('123456');

    clearByokCredentials();
    expect(loadByokCredentials().geminiApiKey).toBe('');
  });

  it('tracks explicit AI opt-in consent and revocation', () => {
    expect(hasAiConsent()).toBe(false);
    grantAiConsent('2026-12-17T14:00:00.000Z');
    expect(hasAiConsent()).toBe(true);
    revokeAiConsent();
    expect(hasAiConsent()).toBe(false);
  });
});
