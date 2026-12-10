import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { startChangeStream } from './changeStream.js';
import { requireEnv } from './lib/env.js';
import { getAdminAuth } from './lib/firebaseAdmin.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { chatRouter } from './routes/chat.js';
import { reelsRouter } from './routes/reels.js';

// Boot order: validate env -> connect -> change stream -> middleware/routes -> listen.
// Long-running process (not serverless): the change stream must stay open.
requireEnv([
  'MONGODB_URI',
  'CLIENT_ORIGIN',
  'PUSHER_APP_ID',
  'PUSHER_KEY',
  'PUSHER_SECRET',
  'PUSHER_CLUSTER',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
]);
// Fail fast on a malformed Firebase service account (throws here, not as a 401 on every request).
getAdminAuth();
await mongoose.connect(process.env.MONGODB_URI);
startChangeStream();

const app = express();
const port = process.env.PORT ?? 3000;

// Behind Render's proxy: trust one hop so req.ip is the client IP (used by voterHash), not the proxy's.
app.set('trust proxy', 1);
// Browsers send the Origin without a trailing slash; tolerate one pasted into the dashboard.
app.use(cors({ origin: process.env.CLIENT_ORIGIN.replace(/\/+$/, '') }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/v2/reels', reelsRouter);
app.use('/api/chat', chatRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.info(`API listening on port ${port}`);
});
