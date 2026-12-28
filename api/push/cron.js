import {
  DEFAULT_DAILY_PUSH_PAYLOAD,
  sendOneSignalNotification,
  verifyCronAuth,
} from '../_lib/push.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const cronCheck = verifyCronAuth(req.headers?.authorization);
  if (!cronCheck.ok) {
    res
      .status(cronCheck.status ?? 403)
      .json({ error: cronCheck.message, code: cronCheck.code });
    return;
  }

  const result = await sendOneSignalNotification(DEFAULT_DAILY_PUSH_PAYLOAD);
  res.status(result.status).json(result.payload);
}
