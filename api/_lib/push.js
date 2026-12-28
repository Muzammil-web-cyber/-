import crypto from 'crypto';
import fs from 'fs';
import { createRequire } from 'node:module';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const SEND_BATCH_SIZE = 15;

export const DEFAULT_DAILY_PUSH_PAYLOAD = {
  title: 'آج کے نئے سوال آ گئے ہیں',
  body: 'آج کا صرفی قاعدہ دیکھیں',
  url: '/',
  tag: 'maktab-daily',
};

let cachedFirebaseConfig = null;

function getFirebaseConfig() {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  try {
    const configPath = path.resolve(__dirname, '..', '..', 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      cachedFirebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      return cachedFirebaseConfig;
    }
  } catch {
    // ignore read failure
  }
  return null;
}

export function getVapidServerConfig() {
  const publicKey = (
    process.env.VAPID_PUBLIC_KEY ||
    process.env.VITE_VAPID_PUBLIC_KEY ||
    ''
  ).trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (
    process.env.VAPID_SUBJECT || 'mailto:hussainmuzamml5@gmail.com'
  ).trim();

  return {
    publicKey,
    privateKey,
    subject,
    hasPublicKey: Boolean(publicKey),
    hasKeys: Boolean(publicKey && privateKey),
  };
}

/**
 * Returns ONLY non-secret public configuration safe for browser clients.
 * Private VAPID keys are NEVER included.
 */
export function getPublicPushConfig() {
  const { publicKey, hasPublicKey, hasKeys } = getVapidServerConfig();
  return {
    configured: hasPublicKey,
    serverReady: hasKeys,
    publicKey,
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

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function parseServiceAccountFromEnv() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) return null;

  const candidates = [raw];
  if (!raw.startsWith('{')) {
    try {
      candidates.push(Buffer.from(raw, 'base64').toString('utf8'));
    } catch {
      // ignore base64 decode failure
    }
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (
        parsed &&
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string'
      ) {
        return {
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, '\n'),
          token_uri:
            typeof parsed.token_uri === 'string' && parsed.token_uri
              ? parsed.token_uri
              : DEFAULT_TOKEN_URI,
        };
      }
    } catch {
      // continue trying
    }
  }
  return null;
}

async function getFirestoreServerAccessToken() {
  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    throw Object.assign(
      new Error(
        'سرور سے طلباء کی نوٹیفکیشن فہرست پڑھنے کے لیے FIREBASE_SERVICE_ACCOUNT_JSON ماحول میں درکار ہے۔'
      ),
      { status: 503, code: 'MISSING_SERVICE_ACCOUNT' }
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      sub: sa.client_email,
      aud: sa.token_uri,
      scope: FIRESTORE_SCOPE,
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const signature = base64UrlEncode(signer.sign(sa.private_key));
  const assertion = `${unsigned}.${signature}`;

  const tokenRes = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw Object.assign(
      new Error(`Google OAuth access token failed (${tokenRes.status}): ${errText.slice(0, 180)}`),
      { status: 503, code: 'OAUTH_TOKEN_ERROR' }
    );
  }

  const tokenJson = await tokenRes.json();
  if (!tokenJson?.access_token) {
    throw Object.assign(new Error('OAuth token response missing access_token'), {
      status: 503,
      code: 'OAUTH_TOKEN_ERROR',
    });
  }
  return tokenJson.access_token;
}

function parseFirestorePushDoc(doc) {
  const fields = doc?.fields || {};
  const enabled = fields.enabled?.booleanValue !== false;
  if (!enabled) return null;

  const endpoint = fields.endpoint?.stringValue?.trim() || '';
  const keysFields = fields.keys?.mapValue?.fields || {};
  const p256dh = keysFields.p256dh?.stringValue?.trim() || '';
  const auth = keysFields.auth?.stringValue?.trim() || '';
  const rawExp = fields.expirationTime?.integerValue;
  const expirationTime =
    rawExp !== undefined && Number(rawExp) > 0 ? Number(rawExp) : null;

  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    return null;
  }

  return {
    docName: doc.name,
    subscription: {
      endpoint,
      expirationTime,
      keys: { p256dh, auth },
    },
  };
}

async function listEnabledPushSubscriptions(accessToken) {
  const fb = getFirebaseConfig();
  if (!fb?.projectId || !fb?.firestoreDatabaseId) {
    throw Object.assign(new Error('Firebase config missing on server.'), {
      status: 500,
      code: 'MISSING_FIREBASE_CONFIG',
    });
  }

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    fb.projectId
  )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/pushSubscriptions`;

  const items = [];
  let pageToken = '';

  do {
    const url = new URL(baseUrl);
    url.searchParams.set('pageSize', '200');
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw Object.assign(
        new Error(
          `Firestore subscriptions read failed (${res.status}): ${errText.slice(0, 180)}`
        ),
        {
          status: res.status === 403 ? 503 : res.status,
          code: res.status === 403 ? 'FIRESTORE_IAM_REQUIRED' : 'FIRESTORE_READ_ERROR',
        }
      );
    }

    const data = await res.json();
    const docs = Array.isArray(data?.documents) ? data.documents : [];
    for (const d of docs) {
      const parsed = parseFirestorePushDoc(d);
      if (parsed) items.push(parsed);
    }
    pageToken = typeof data?.nextPageToken === 'string' ? data.nextPageToken : '';
  } while (pageToken);

  return items;
}

async function deleteSubscriptionDoc(docName, accessToken) {
  if (!docName) return;
  try {
    await fetch(`https://firestore.googleapis.com/v1/${docName}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    // ignore cleanup failure
  }
}

export function sanitizePushPayload(input = {}) {
  const title =
    typeof input.title === 'string' && input.title.trim()
      ? input.title.trim().slice(0, 120)
      : DEFAULT_DAILY_PUSH_PAYLOAD.title;
  const body =
    typeof input.body === 'string' && input.body.trim()
      ? input.body.trim().slice(0, 300)
      : DEFAULT_DAILY_PUSH_PAYLOAD.body;
  let url = DEFAULT_DAILY_PUSH_PAYLOAD.url;
  if (typeof input.url === 'string' && input.url.trim()) {
    const raw = input.url.trim().slice(0, 200);
    if (raw.startsWith('/') && !raw.startsWith('//')) {
      url = raw;
    }
  }
  const tag =
    typeof input.tag === 'string' && input.tag.trim()
      ? input.tag.trim().slice(0, 60)
      : DEFAULT_DAILY_PUSH_PAYLOAD.tag;

  return { title, body, url, tag };
}

export async function broadcastWebPushNotification(rawPayload = {}) {
  const vapid = getVapidServerConfig();
  if (!vapid.hasKeys) {
    return {
      status: 503,
      payload: {
        error:
          'VAPID_PUBLIC_KEY اور VAPID_PRIVATE_KEY سرور پر سیٹ نہیں ہیں۔ براہ کرم Vercel ماحول میں کنجیاں شامل کریں۔',
        code: 'VAPID_NOT_CONFIGURED',
      },
    };
  }

  let accessToken;
  let subscribers;
  try {
    accessToken = await getFirestoreServerAccessToken();
    subscribers = await listEnabledPushSubscriptions(accessToken);
  } catch (err) {
    const status = typeof err?.status === 'number' ? err.status : 500;
    const code = typeof err?.code === 'string' ? err.code : 'SERVER_PUSH_ERROR';
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'نوٹیفکیشن سروس تیار نہیں ہے۔';
    return {
      status,
      payload: { error: message, code },
    };
  }

  if (subscribers.length === 0) {
    return {
      status: 200,
      payload: {
        ok: true,
        total: 0,
        sent: 0,
        removed: 0,
        failed: 0,
        message: 'اس وقت کسی طالب علم کی نوٹیفکیشن سبسکرپشن محفوظ نہیں ہے۔',
      },
    };
  }

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const messageJson = JSON.stringify(sanitizePushPayload(rawPayload));

  let sent = 0;
  let removed = 0;
  let failed = 0;

  for (let i = 0; i < subscribers.length; i += SEND_BATCH_SIZE) {
    const batch = subscribers.slice(i, i + SEND_BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((item) =>
        webpush.sendNotification(item.subscription, messageJson, { TTL: 86400 })
      )
    );

    const cleanupTasks = [];
    results.forEach((res, idx) => {
      if (res.status === 'fulfilled') {
        sent += 1;
      } else {
        const statusCode = res.reason?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          removed += 1;
          cleanupTasks.push(deleteSubscriptionDoc(batch[idx].docName, accessToken));
        } else {
          failed += 1;
        }
      }
    });

    if (cleanupTasks.length > 0) {
      await Promise.allSettled(cleanupTasks);
    }
  }

  return {
    status: 200,
    payload: {
      ok: true,
      total: subscribers.length,
      sent,
      removed,
      failed,
    },
  };
}
