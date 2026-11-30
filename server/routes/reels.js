import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';

export const reelsRouter = Router();

// Express 5 forwards rejected promises to the error middleware: no try/catch + next(err).
reelsRouter.patch('/:id/endorse', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }

  // Single atomic update: no read-modify-write, so concurrent requests never lose increments.
  const updated = await EvidenceReel.findByIdAndUpdate(
    id,
    { $inc: { endorsements: 1 } },
    { new: true, runValidators: true },
  );
  if (!updated) {
    return res.status(404).json({ error: 'Reel not found' });
  }
  res.status(200).json(updated);
});
