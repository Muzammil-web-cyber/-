export const ONESIGNAL_APP_ID =
  String(import.meta.env.VITE_ONESIGNAL_APP_ID ?? '').trim() ||
  'd527e57c-379e-433a-b708-d35520b27f6a';

interface OneSignalPushSubscription {
  id?: string | null;
  token?: string | null;
  optedIn?: boolean;
  optIn: () => Promise<void>;
  optOut?: () => Promise<void>;
}

interface OneSignalUser {
  externalId?: string | null;
  PushSubscription?: OneSignalPushSubscription;
}

interface OneSignalV16Instance {
  init: (options: {
    appId: string;
    serviceWorkerPath?: string;
    serviceWorkerParam?: { scope: string };
    allowLocalhostAsSecureOrigin?: boolean;
  }) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  User?: OneSignalUser;
  Notifications?: {
    permission?: boolean;
    requestPermission?: () => Promise<void>;
  };
}

declare global {
  interface Window {
    OneSignalDeferred?: Array<(oneSignal: OneSignalV16Instance) => void | Promise<void>>;
  }
}

export interface SubscribePushResult {
  ok: boolean;
  reason?: 'unsupported' | 'denied' | 'dismissed' | 'error';
}

export interface BroadcastPushResponse {
  ok?: boolean;
  id?: string;
  recipients?: number | null;
  total?: number;
  sent?: number;
  message?: string;
  error?: string;
  code?: string;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window
  );
}

let oneSignalReadyPromise: Promise<OneSignalV16Instance | null> | null = null;
let oneSignalInitialized = false;

export function initOneSignal(): Promise<OneSignalV16Instance | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (oneSignalReadyPromise) {
    return oneSignalReadyPromise;
  }

  oneSignalReadyPromise = new Promise<OneSignalV16Instance | null>((resolve) => {
    try {
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(async (OneSignal: OneSignalV16Instance) => {
        try {
          if (!oneSignalInitialized) {
            await OneSignal.init({
              appId: ONESIGNAL_APP_ID,
              serviceWorkerPath: 'sw.js',
              serviceWorkerParam: { scope: '/' },
              allowLocalhostAsSecureOrigin: true,
            });
            oneSignalInitialized = true;
          }
          resolve(OneSignal);
        } catch {
          // Do not break app or login if OneSignal origin check fails in preview/local dev
          resolve(null);
        }
      });
    } catch {
      resolve(null);
    }
  });

  return oneSignalReadyPromise;
}

async function getOneSignalWithTimeout(
  timeoutMs = 4500
): Promise<OneSignalV16Instance | null> {
  const ready = initOneSignal();
  return Promise.race([
    ready,
    new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), timeoutMs);
    }),
  ]);
}

export async function syncOneSignalUser(uid?: string | null): Promise<void> {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  if (!cleanUid || !isWebPushSupported()) return;

  try {
    const oneSignal = await getOneSignalWithTimeout(4000);
    if (!oneSignal || typeof oneSignal.login !== 'function') return;
    if (oneSignal.User?.externalId === cleanUid) return;
    await oneSignal.login(cleanUid);
  } catch {
    // Non-blocking external user sync; never interrupt Firebase login
  }
}

export async function optInOneSignalPush(
  uid?: string | null
): Promise<SubscribePushResult> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }

  try {
    const oneSignal = await getOneSignalWithTimeout(4500);

    if (oneSignal?.User?.PushSubscription?.optIn) {
      try {
        await oneSignal.User.PushSubscription.optIn();
      } catch {
        // Fall through to Notification.requestPermission if needed
      }
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }

    if (permission === 'denied') {
      return { ok: false, reason: 'denied' };
    }

    const isOptedIn =
      permission === 'granted' || Boolean(oneSignal?.User?.PushSubscription?.optedIn);

    if (!isOptedIn) {
      return { ok: false, reason: 'dismissed' };
    }

    if (uid) {
      void syncOneSignalUser(uid);
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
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
      url: params.url ?? 'https://maktab-e-sarf.vercel.app',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as BroadcastPushResponse;
  return {
    ok: res.ok && Boolean(data?.ok),
    status: res.status,
    data,
  };
}
