import { Router } from 'express';
import mongoose from 'mongoose';
import { voterHash } from '../lib/voterHash.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { AppealSignature } from '../models/AppealSignature.js';
import { EvidenceReel } from '../models/EvidenceReel.js';

export const reelsRouter = Router();

const DUPLICATE_KEY = 11000;

// Express 5 forwards rejected promises to the error middleware: no try/catch + next(err).
reelsRouter.get('/', async (req, res) => {
  // Newest first; _id only breaks ties between reels inserted in the same bulk seed.
  const reels = await EvidenceReel.find().sort({ createdAt: -1, _id: 1 }).lean();
  res.status(200).json(reels);
});

// Idempotent endorse: one signature per (reel, voter), then a single atomic $inc.
reelsRouter.patch('/:id/endorse', verifyFirebaseToken, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }
  if (!(await EvidenceReel.exists({ _id: id }))) {
    return res.status(404).json({ error: 'Reel not found' });
  }

  // 1. Insert attempt: the unique index rejects a second vote from the same voter.
  let signature;
  try {
    signature = await AppealSignature.create({ reelId: id, voterHash: voterHash(req.ip, req.user.uid) });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) {
      return res.status(409).json({ error: 'Already endorsed' });
    }
    throw err;
  }

  // 2. Atomic counter. If it fails or the reel vanished meanwhile, drop the signature so the vote can be retried.
  let updated;
  try {
    updated = await EvidenceReel.findByIdAndUpdate(
      id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true },
    );
  } catch (err) {
    await AppealSignature.deleteOne({ _id: signature._id });
    throw err;
  }
  if (!updated) {
    await AppealSignature.deleteOne({ _id: signature._id });
    return res.status(404).json({ error: 'Reel not found' });
  }
  res.status(200).json(updated);
});
