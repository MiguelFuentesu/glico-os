import { Capacitor, registerPlugin } from '@capacitor/core';

interface NativeSpeechPluginInterface {
  startDictation(options: { lang?: string }): Promise<{ transcript: string }>;
}

const NativeSpeech = registerPlugin<NativeSpeechPluginInterface>('NativeSpeech');

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getWebSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isVoiceDictationAvailable(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return getWebSpeechCtor() !== null;
}

/**
 * Captures spoken Spanish food phrases using native Android RecognizerIntent
 * on Capacitor builds, falling back to Web Speech API in desktop/mobile browsers.
 */
export async function captureVoiceTranscript(
  lang: 'es-CL' | 'es-ES' = 'es-CL'
): Promise<{ ok: true; transcript: string } | { ok: false; error: string }> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await NativeSpeech.startDictation({ lang });
      const text = res.transcript?.trim() ?? '';
      if (!text) {
        return { ok: false, error: 'No se detectó audio legible. Intenta de nuevo.' };
      }
      return { ok: true, transcript: text };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar el dictado de voz en Android.',
      };
    }
  }

  const Ctor = getWebSpeechCtor();
  if (!Ctor) {
    return {
      ok: false,
      error:
        'El micrófono directo no está disponible en este navegador. Escribe o pega la frase abajo.',
    };
  }

  return new Promise((resolve) => {
    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      let resolved = false;

      rec.onresult = (event) => {
        if (resolved) return;
        resolved = true;
        const text = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        if (text) {
          resolve({ ok: true, transcript: text });
        } else {
          resolve({ ok: false, error: 'No se reconoció texto en el audio.' });
        }
      };

      rec.onerror = () => {
        if (resolved) return;
        resolved = true;
        resolve({
          ok: false,
          error: 'No se pudo capturar audio. Verifica permisos de micrófono o escribe la frase.',
        });
      };

      rec.onend = () => {
        if (!resolved) {
          resolved = true;
          resolve({ ok: false, error: 'Dictado finalizado sin resultado.' });
        }
      };

      rec.start();
    } catch {
      resolve({ ok: false, error: 'No se pudo iniciar el micrófono.' });
    }
  });
}
