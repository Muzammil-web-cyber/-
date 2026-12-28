import { savePushSubscription } from './firestoreService';

export interface SubscribePushResult {
  ok: boolean;
  reason?: 'unsupported' | 'denied' | 'dismissed' | 'not_configured' | 'error';
}

export interface BroadcastPushResponse {
  ok?: boolean;
  total?: number;
  sent?: number;
  removed?: number;
  failed?: number;
  message?: string;
  error?: string;
  code?: string;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function resolvePublicVapidKey(): Promise<string> {
  const envKey = String(import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim();
  if (envKey) return envKey;

  try {
    const res = await fetch('/api/push/config', { cache: 'no-store' });
    if (!res.ok) return '';
    const data = (await res.json()) as { publicKey?: string };
    return typeof data?.publicKey === 'string' ? data.publicKey.trim() : '';
  } catch {
    return '';
  }
}

async function ensureBrowserPushSubscription(publicKey: string): Promise<PushSubscription> {
  let reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) {
    reg = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
  }
  await navigator.serviceWorker.ready;

  const existing = await reg.pushManager.getSubscription();
  if (existing) {
    return existing;
  }

  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
}

async function persistSubscription(uid: string, sub: PushSubscription): Promise<boolean> {
  const json = sub.toJSON();
  const endpoint = typeof json.endpoint === 'string' ? json.endpoint : sub.endpoint;
  const p256dh = json.keys?.p256dh || '';
  const auth = json.keys?.auth || '';
  const expirationTime =
    typeof json.expirationTime === 'number' && json.expirationTime > 0
      ? Math.round(json.expirationTime)
      : 0;

  if (!endpoint || !p256dh || !auth) return false;

  await savePushSubscription({
    userId: uid,
    endpoint,
    p256dh,
    auth,
    expirationTime,
    enabled: true,
  });
  return true;
}

export async function subscribeAndSaveWebPush(uid: string): Promise<SubscribePushResult> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }

  try {
    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    if (permission === 'denied') {
      return { ok: false, reason: 'denied' };
    }
    if (permission !== 'granted') {
      return { ok: false, reason: 'dismissed' };
    }

    const publicKey = await resolvePublicVapidKey();
    if (!publicKey) {
      return { ok: false, reason: 'not_configured' };
    }

    const subscription = await ensureBrowserPushSubscription(publicKey);
    const saved = await persistSubscription(uid, subscription);
    return saved ? { ok: true } : { ok: false, reason: 'error' };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function syncExistingWebPushSubscription(uid: string): Promise<void> {
  if (!uid || !isWebPushSupported() || Notification.permission !== 'granted') {
    return;
  }
  try {
    const publicKey = await resolvePublicVapidKey();
    if (!publicKey) return;
    const subscription = await ensureBrowserPushSubscription(publicKey);
    await persistSubscription(uid, subscription);
  } catch {
    // Silent background sync only when permission is already granted
  }
}

export async function sendTeacherPushBroadcast(params: {
  idToken: string;
  title?: string;
  body?: string;
  url?: string;
}): Promise<{ ok: boolean; status: number; data: BroadcastPushResponse }> {
  const res = await fetch('/api/push/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      title: params.title,
      body: params.body,
      url: params.url ?? '/',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as BroadcastPushResponse;
  return {
    ok: res.ok && Boolean(data?.ok),
    status: res.status,
    data,
  };
}
