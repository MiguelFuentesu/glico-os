export interface ByokCredentials {
  geminiApiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  telegramBotToken: string;
  telegramChatId: string;
}

const KEYS = {
  geminiApiKey: 'glico_byok_v1_gemini_api_key',
  supabaseUrl: 'glico_byok_v1_supabase_url',
  supabaseAnonKey: 'glico_byok_v1_supabase_anon_key',
  telegramBotToken: 'glico_byok_v1_telegram_bot_token',
  telegramChatId: 'glico_byok_v1_telegram_chat_id',
  aiConsentAt: 'glico_consent_v1_gemini_accepted_at',
} as const;

function readStorage(key: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = value.trim();
  if (trimmed === '') {
    window.localStorage.removeItem(key);
  } else {
    window.localStorage.setItem(key, trimmed);
  }
}

export function loadByokCredentials(): ByokCredentials {
  return {
    geminiApiKey: readStorage(KEYS.geminiApiKey),
    supabaseUrl: readStorage(KEYS.supabaseUrl),
    supabaseAnonKey: readStorage(KEYS.supabaseAnonKey),
    telegramBotToken: readStorage(KEYS.telegramBotToken),
    telegramChatId: readStorage(KEYS.telegramChatId),
  };
}

export function saveByokCredentials(creds: ByokCredentials): void {
  writeStorage(KEYS.geminiApiKey, creds.geminiApiKey);
  writeStorage(KEYS.supabaseUrl, creds.supabaseUrl);
  writeStorage(KEYS.supabaseAnonKey, creds.supabaseAnonKey);
  writeStorage(KEYS.telegramBotToken, creds.telegramBotToken);
  writeStorage(KEYS.telegramChatId, creds.telegramChatId);
}

export function clearByokCredentials(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEYS.geminiApiKey);
  window.localStorage.removeItem(KEYS.supabaseUrl);
  window.localStorage.removeItem(KEYS.supabaseAnonKey);
  window.localStorage.removeItem(KEYS.telegramBotToken);
  window.localStorage.removeItem(KEYS.telegramChatId);
}

export function getAiConsentTimestamp(): string | null {
  const val = readStorage(KEYS.aiConsentAt);
  return val === '' ? null : val;
}

export function hasAiConsent(): boolean {
  return getAiConsentTimestamp() !== null;
}

export function grantAiConsent(timestamp: string = new Date().toISOString()): void {
  writeStorage(KEYS.aiConsentAt, timestamp);
}

export function revokeAiConsent(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEYS.aiConsentAt);
}
