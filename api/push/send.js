import { verifyTeacherAuth } from '../_lib/gemini.js';
import { broadcastWebPushNotification } from '../_lib/push.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyTeacherAuth(req.headers?.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return;
    }
  }

  const result = await broadcastWebPushNotification(
    body && typeof body === 'object' ? body : {}
  );
  res.status(result.status).json(result.payload);
}
