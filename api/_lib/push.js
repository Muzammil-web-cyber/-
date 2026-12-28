import crypto from 'crypto';

const ONESIGNAL_API_URL = 'https://onesignal.com/api/v1/notifications';
const ONESIGNAL_SITE_URL = 'https://maktab-e-sarf.vercel.app';
const DEFAULT_TOPIC = 'maktab-daily';

export const DEFAULT_DAILY_PUSH_PAYLOAD = {
  title: 'آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں',
  titleEn: 'New questions today — Maktab-e-Sarf',
  body: 'آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں',
  bodyEn: 'New questions today',
  url: ONESIGNAL_SITE_URL,
  topic: DEFAULT_TOPIC,
};

export function getOneSignalServerConfig() {
  const appId = (process.env.ONESIGNAL_APP_ID || '').trim();
  const restApiKey = (process.env.ONESIGNAL_REST_API_KEY || '').trim();
  const clientAppId = (process.env.VITE_ONESIGNAL_APP_ID || '').trim();

  return {
    appId,
    restApiKey,
    publicAppId: appId || clientAppId,
    hasServerConfig: Boolean(appId && restApiKey),
  };
}

/**
 * Returns ONLY non-secret public configuration safe for browser clients.
 * ONESIGNAL_REST_API_KEY is NEVER included or logged.
 */
export function getPublicPushConfig() {
  const { publicAppId, hasServerConfig } = getOneSignalServerConfig();
  return {
    configured: Boolean(publicAppId),
    serverReady: hasServerConfig,
    provider: 'onesignal',
    appId: publicAppId,
  };
}

export function verifyCronAuth(authHeader) {
  const expected = (process.env.CRON_SECRET || '').trim();
  if (!expected) {
    return {
      ok: false,
      status: 503,
      code: 'CRON_SECRET_MISSING',
      message: 'CRON_SECRET سرور پر سیٹ نہیں ہے۔',
    };
  }

  const raw = typeof authHeader === 'string' ? authHeader.trim() : '';
  const match = raw.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'کرون تصدیق درکار ہے۔',
    };
  }

  const providedBuf = Buffer.from(match[1].trim(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      message: 'کرون ٹوکن درست نہیں ہے۔',
    };
  }

  return { ok: true };
}

function resolveNotificationUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return ONESIGNAL_SITE_URL;
  }
  const trimmed = rawUrl.trim().slice(0, 240);
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed === '/' ? ONESIGNAL_SITE_URL : `${ONESIGNAL_SITE_URL}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin === ONESIGNAL_SITE_URL) {
      return parsed.href;
    }
  } catch {
    // fallback to canonical site URL
  }
  return ONESIGNAL_SITE_URL;
}

export function sanitizeOneSignalPayload(input = {}) {
  const rawTitle = typeof input.title === 'string' ? input.title.trim().slice(0, 120) : '';
  const rawBody = typeof input.body === 'string' ? input.body.trim().slice(0, 300) : '';

  const titleUr = rawTitle || DEFAULT_DAILY_PUSH_PAYLOAD.title;
  const titleEn =
    !rawTitle || rawTitle === DEFAULT_DAILY_PUSH_PAYLOAD.title
      ? DEFAULT_DAILY_PUSH_PAYLOAD.titleEn
      : rawTitle;

  const bodyUr = rawBody || DEFAULT_DAILY_PUSH_PAYLOAD.body;
  const bodyEn =
    !rawBody || rawBody === DEFAULT_DAILY_PUSH_PAYLOAD.body
      ? DEFAULT_DAILY_PUSH_PAYLOAD.bodyEn
      : rawBody;

  const rawTopic = typeof input.topic === 'string' ? input.topic.trim() : '';
  const topic =
    /^[a-zA-Z0-9_-]{1,50}$/.test(rawTopic) ? rawTopic : DEFAULT_TOPIC;

  return {
    headings: { ur: titleUr, en: titleEn },
    contents: { ur: bodyUr, en: bodyEn },
    url: resolveNotificationUrl(input.url),
    web_push_topic: topic,
    data: { source: 'maktab-e-sarf', tag: topic },
  };
}

export async function sendOneSignalNotification(rawPayload = {}) {
  const { appId, restApiKey } = getOneSignalServerConfig();
  const missing = [];
  if (!appId) missing.push('ONESIGNAL_APP_ID');
  if (!restApiKey) missing.push('ONESIGNAL_REST_API_KEY');

  if (missing.length > 0) {
    return {
      status: 503,
      payload: {
        error: `OneSignal سرور ترتیبات نامکمل ہیں: ${missing.join('، ')} سیٹ نہیں ہیں۔`,
        code: 'ONESIGNAL_NOT_CONFIGURED',
        missing,
      },
    };
  }

  const normalized = sanitizeOneSignalPayload(rawPayload);
  const requestBody = {
    app_id: appId,
    included_segments: ['Subscribed Users'],
    headings: normalized.headings,
    contents: normalized.contents,
    url: normalized.url,
    web_push_topic: normalized.web_push_topic,
    data: normalized.data,
  };

  try {
    const response = await fetch(ONESIGNAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Accept: 'application/json',
        Authorization: `Key ${restApiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    const resData = await response.json().catch(() => ({}));
    const errorsList = Array.isArray(resData?.errors)
      ? resData.errors.map((e) => String(e))
      : [];

    if (!response.ok) {
      const errorText =
        errorsList.join(' · ') ||
        (typeof resData?.message === 'string' ? resData.message : '') ||
        `OneSignal API error (${response.status})`;
      return {
        status: response.status >= 400 && response.status < 600 ? response.status : 502,
        payload: {
          error: errorText,
          code: 'ONESIGNAL_API_ERROR',
        },
      };
    }

    if (
      errorsList.some((msg) =>
        msg.toLowerCase().includes('not subscribed')
      )
    ) {
      return {
        status: 200,
        payload: {
          ok: true,
          id: resData?.id || '',
          recipients: 0,
          sent: 0,
          message: 'اس وقت کسی طالب علم نے نوٹیفکیشن فعال نہیں کیا ہوا۔',
        },
      };
    }

    if (errorsList.length > 0 && !resData?.id) {
      return {
        status: 400,
        payload: {
          error: errorsList.join(' · '),
          code: 'ONESIGNAL_API_ERROR',
        },
      };
    }

    const recipients =
      typeof resData?.recipients === 'number' ? resData.recipients : 0;

    return {
      status: 200,
      payload: {
        ok: true,
        id: typeof resData?.id === 'string' ? resData.id : '',
        recipients,
        sent: recipients,
      },
    };
  } catch {
    return {
      status: 502,
      payload: {
        error: 'OneSignal سرور سے رابطہ قائم نہیں ہو سکا۔',
        code: 'ONESIGNAL_NETWORK_ERROR',
      },
    };
  }
}

// Backwards-compatible export alias for any existing callers
export const broadcastWebPushNotification = sendOneSignalNotification;
