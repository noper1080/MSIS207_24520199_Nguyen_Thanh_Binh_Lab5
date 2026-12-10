// Run from server/ while the API is running: npm run stress [-- <N>]
// Endorse needs a Firebase ID token, so the script signs in temporary test users with
// custom tokens (deleted at the end) and checks two invariants on one reel:
//   A. one voter, N concurrent PATCH  -> exactly +1, the other N-1 answer 409 (idempotent)
//   B. 10 voters, concurrent PATCH    -> exactly +10 (atomic $inc, no lost update)
// Needs both env files: server/.env (Mongo, Firebase Admin) and ../.env (VITE_FIREBASE_API_KEY).
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import mongoose from 'mongoose';
import { requireEnv } from '../lib/env.js';
import { normalizePrivateKey } from '../lib/privateKey.js';
import { EvidenceReel } from '../models/EvidenceReel.js';

requireEnv(['MONGODB_URI', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'VITE_FIREBASE_API_KEY']);

const n = Number.parseInt(process.argv[2] ?? '50', 10);
if (!Number.isInteger(n) || n < 2) {
  throw new Error('N must be an integer >= 2, e.g. npm run stress -- 50');
}
const VOTERS = 10;
const baseUrl = `http://localhost:${process.env.PORT ?? 3000}`;

const adminAuth = getAuth(
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
    }),
  }),
);

/** Custom token -> Firebase ID token for a temporary test user. */
async function idTokenFor(uid) {
  const customToken = await adminAuth.createCustomToken(uid);
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${process.env.VITE_FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    },
  );
  const data = await response.json();
  if (!data.idToken) throw new Error(`Test sign-in failed: ${data.error?.message ?? response.status}`);
  return data.idToken;
}

/** Fires the requests concurrently; a refused connection counts as status 0. */
async function endorseAll(url, tokens) {
  const responses = await Promise.all(
    tokens.map((token) =>
      fetch(url, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
    ),
  );
  if (responses.every((response) => response === null)) {
    throw new Error(`API not reachable at ${baseUrl}: start it first with npm run dev`);
  }
  return responses.map((response) => response?.status ?? 0);
}

const count = (statuses, code) => statuses.filter((status) => status === code).length;

const uids = [];
let failed = false;
await mongoose.connect(process.env.MONGODB_URI);
try {
  const reel = await EvidenceReel.findOne().sort({ _id: 1 }).lean();
  if (!reel) throw new Error('No reels found: run npm run seed first');
  const url = `${baseUrl}/api/v2/reels/${reel._id}/endorse`;
  const read = async () => (await EvidenceReel.findById(reel._id).lean()).endorsements;
  const run = `stress-${Date.now()}`;

  // A. Same voter, N concurrent requests.
  uids.push(`${run}-solo`);
  const soloToken = await idTokenFor(uids[0]);
  const startA = await read();
  const statusesA = await endorseAll(url, Array(n).fill(soloToken));
  const finalA = await read();
  const passA = finalA === startA + 1 && count(statusesA, 200) === 1 && count(statusesA, 409) === n - 1;
  const reportA = `${passA ? 'PASS' : 'FAIL'} A: 1 voter x ${n} concurrent PATCH -> start=${startA}, final=${finalA}, expected=${startA + 1}, 200=${count(statusesA, 200)}, 409=${count(statusesA, 409)}`;

  // B. Distinct voters, concurrent requests.
  const voterUids = Array.from({ length: VOTERS }, (_, i) => `${run}-voter-${i}`);
  uids.push(...voterUids);
  const tokens = await Promise.all(voterUids.map(idTokenFor));
  const startB = await read();
  const statusesB = await endorseAll(url, tokens);
  const finalB = await read();
  const passB = finalB === startB + VOTERS && count(statusesB, 200) === VOTERS;
  const reportB = `${passB ? 'PASS' : 'FAIL'} B: ${VOTERS} voters concurrent PATCH -> start=${startB}, final=${finalB}, expected=${startB + VOTERS}, 200=${count(statusesB, 200)}`;

  for (const [pass, report] of [
    [passA, reportA],
    [passB, reportB],
  ]) {
    if (pass) console.info(report);
    else console.error(report);
  }
  failed = !(passA && passB);
} finally {
  await adminAuth.deleteUsers(uids).catch(() => {});
  await mongoose.disconnect();
}
if (failed) process.exitCode = 1;
