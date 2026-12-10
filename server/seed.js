// Run from server/: npm run seed
// Replaces all reels (and their endorse signatures) with fictional SAMPLE DATA backed by the
// client's /public/videos clips. Player tags are labels only; no value describes a real event.
import mongoose from 'mongoose';
import { requireEnv } from './lib/env.js';
import { AppealSignature } from './models/AppealSignature.js';
import { EvidenceReel } from './models/EvidenceReel.js';

requireEnv(['MONGODB_URI']);

const REELS = [
  { title: 'Sample reel 01: spray control drill', videoUrl: '/videos/reel-01.mp4', fps: 60, verticalRecoilDeg: 1.2, syncOffsetMs: 0, tag: 'Himass', stage: 'Group Stage' },
  { title: 'Sample reel 02: long-range peek', videoUrl: '/videos/reel-02.mp4', fps: 59.8, verticalRecoilDeg: 0.9, syncOffsetMs: 4, tag: 'TanVuu', stage: 'Group Stage' },
  { title: 'Sample reel 03: vehicle rotation', videoUrl: '/videos/reel-03.mp4', fps: 57.4, verticalRecoilDeg: 1.6, syncOffsetMs: 18, tag: 'Himass', stage: 'Quarterfinal' },
  { title: 'Sample reel 04: compound hold', videoUrl: '/videos/reel-04.mp4', fps: 60, verticalRecoilDeg: 1.1, syncOffsetMs: 2, tag: 'TanVuu', stage: 'Quarterfinal' },
  { title: 'Sample reel 05: zone edge fight', videoUrl: '/videos/reel-05.mp4', fps: 54.2, verticalRecoilDeg: 2.3, syncOffsetMs: 41, tag: 'Himass', stage: 'Semifinal' },
  { title: 'Sample reel 06: scope swap timing', videoUrl: '/videos/reel-06.mp4', fps: 59.5, verticalRecoilDeg: 1.4, syncOffsetMs: 6, tag: 'TanVuu', stage: 'Semifinal' },
  { title: 'Sample reel 07: ridge line trade', videoUrl: '/videos/reel-07.mp4', fps: 60, verticalRecoilDeg: 0.8, syncOffsetMs: 1, tag: 'Himass', stage: 'Grand Final' },
  { title: 'Sample reel 08: final circle hold', videoUrl: '/videos/reel-08.mp4', fps: 56.1, verticalRecoilDeg: 1.9, syncOffsetMs: 27, tag: 'TanVuu', stage: 'Grand Final' },
];

await mongoose.connect(process.env.MONGODB_URI);
try {
  await AppealSignature.deleteMany({});
  await EvidenceReel.deleteMany({});
  // One second apart, newest first, so GET (createdAt desc) lists reel 01 first.
  const now = Date.now();
  const created = await EvidenceReel.insertMany(
    REELS.map((reel, index) => ({ ...reel, createdAt: new Date(now - index * 1000) })),
  );
  console.info(`Seeded ${created.length} reels`);
} finally {
  await mongoose.disconnect();
}
