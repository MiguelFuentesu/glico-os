export async function sendLocalWebNotification(
  title: string,
  body: string
): Promise<{ ok: boolean; message: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      message: 'Web Notification API no disponible en este navegador/webview.',
    };
  }

  let permission = window.Notification.permission;
  if (permission === 'default') {
    permission = await window.Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      message: 'Permiso de notificaciones denegado por el usuario.',
    };
  }

  new window.Notification(title, {
    body,
    icon: './pwa-192x192.png',
  });

  return { ok: true, message: 'Notificación local enviada.' };
}

export async function sendTelegramAlert(params: {
  message: string;
  botToken: string;
  chatId: string;
  fetchImpl?: typeof fetch;
}): Promise<{ ok: boolean; message: string }> {
  const cleanToken = params.botToken.trim();
  const cleanChatId = params.chatId.trim();

  if (!cleanToken || !cleanChatId) {
    return {
      ok: false,
      message: 'Configura TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID en Ajustes BYOK.',
    };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const response = await fetchFn(
      `https://api.telegram.org/bot${cleanToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cleanChatId,
          text: params.message,
        }),
      }
    );

    if (!response.ok) {
      return {
        ok: false,
        message: `Telegram API respondió HTTP ${response.status}. Verifica bot token y chat_id.`,
      };
    }

    return { ok: true, message: 'Recordatorio enviado a tu chat de Telegram.' };
  } catch {
    return {
      ok: false,
      message: 'Error de red al conectar con api.telegram.org.',
    };
  }
}
