import { Router } from 'express';
import { validateChatMessage } from '../lib/validateChatMessage.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { Message } from '../models/Message.js';

export const chatRouter = Router();

// Writes to MongoDB only; the change stream (not this route) broadcasts to Pusher.
chatRouter.post('/', verifyFirebaseToken, async (req, res) => {
  const result = validateChatMessage(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }

  // Identity comes from the verified token, never from the request body.
  const { uid, name, email } = req.user;
  const message = await Message.create({
    ...result.value,
    senderUid: uid,
    senderName: name ?? email?.split('@')[0] ?? 'Anonymous',
  });
  res.status(201).json(message);
});
