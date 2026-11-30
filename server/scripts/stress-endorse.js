// Run from server/ while the API is running: npm run stress [-- <N>]
// Fires N concurrent PATCH /endorse requests at one reel and checks that no increment is lost.
import mongoose from 'mongoose';
import { requireEnv } from '../lib/env.js';
import { EvidenceReel } from '../models/EvidenceReel.js';

requireEnv(['MONGODB_URI']);

const n = Number.parseInt(process.argv[2] ?? '50', 10);
if (!Number.isInteger(n) || n < 1) {
  throw new Error('N must be a positive integer, e.g. npm run stress -- 50');
}
const baseUrl = `http://localhost:${process.env.PORT ?? 3000}`;

await mongoose.connect(process.env.MONGODB_URI);
try {
  const reel = await EvidenceReel.findOne().sort({ _id: 1 }).lean();
  if (!reel) throw new Error('No reels found: run npm run seed first');

  const start = reel.endorsements;
  const url = `${baseUrl}/api/v2/reels/${reel._id}/endorse`;
  // A network failure resolves to null so one refused connection does not hide the report.
  const responses = await Promise.all(
    Array.from({ length: n }, () => fetch(url, { method: 'PATCH' }).catch(() => null)),
  );
  if (responses.every((response) => response === null)) {
    throw new Error(`API not reachable at ${baseUrl}: start it first with npm run dev`);
  }
  const non200 = responses.filter((response) => response?.status !== 200).length;

  const { endorsements: final } = await EvidenceReel.findById(reel._id).lean();
  const expected = start + n;
  const passed = non200 === 0 && final === expected;
  const report = `${passed ? 'PASS' : 'FAIL'}: ${n} concurrent PATCH -> start=${start}, final=${final}, expected=${expected}, non-200=${non200}`;

  if (passed) {
    console.info(report);
  } else {
    console.error(report);
    process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}
