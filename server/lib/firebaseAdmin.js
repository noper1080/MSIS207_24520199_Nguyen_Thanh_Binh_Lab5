import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { normalizePrivateKey } from './privateKey.js';

let adminAuth = null;

/**
 * Lazy singleton (modular firebase-admin) so `requireEnv` runs before the key is read.
 * server.js calls it once at boot, so a malformed service account fails fast instead of
 * turning every request into a silent 401.
 */
export function getAdminAuth() {
  if (!adminAuth) {
    const app = initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
      }),
    });
    adminAuth = getAuth(app);
  }
  return adminAuth;
}
