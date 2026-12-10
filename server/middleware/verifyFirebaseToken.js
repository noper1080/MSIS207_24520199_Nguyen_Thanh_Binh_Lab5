import { getAdminAuth } from '../lib/firebaseAdmin.js';

// Scheme is case-insensitive (RFC 7235); the token must be non-empty.
const BEARER = /^Bearer\s+(\S+)\s*$/i;

/**
 * Requires `Authorization: Bearer <Firebase ID token>`; sets `req.user` to the decoded token.
 * Any 401 stops the pipeline before a route can write to MongoDB.
 */
export async function verifyFirebaseToken(req, res, next) {
  const match = BEARER.exec(req.get('Authorization') ?? '');
  if (!match) {
    return res.status(401).json({ error: 'Missing token' });
  }
  try {
    req.user = await getAdminAuth().verifyIdToken(match[1]);
  } catch (err) {
    // Log the reason code only (e.g. auth/id-token-expired), never the token itself.
    console.error(`Token rejected: ${err.code ?? err.name}`);
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
