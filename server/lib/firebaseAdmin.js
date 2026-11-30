import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let adminAuth = null;

/** Lazy singleton (modular firebase-admin) so `requireEnv` runs before the key is read. */
export function getAdminAuth() {
  if (!adminAuth) {
    const app = initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // .env stores the PEM on one line with escaped newlines.
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
    adminAuth = getAuth(app);
  }
  return adminAuth;
}
