import { getAdminAuth } from '../lib/firebaseAdmin.js';

/** Requires `Authorization: Bearer <Firebase ID token>`; sets `req.user` to the decoded token. */
export async function verifyFirebaseToken(req, res, next) {
  const header = req.get('Authorization') ?? '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }
  try {
    req.user = await getAdminAuth().verifyIdToken(header.slice('Bearer '.length));
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
