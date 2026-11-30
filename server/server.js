import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { startChangeStream } from './changeStream.js';
import { requireEnv } from './lib/env.js';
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
await mongoose.connect(process.env.MONGODB_URI);
startChangeStream();

const app = express();
const port = process.env.PORT ?? 3000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/v2/reels', reelsRouter);
app.use('/api/chat', chatRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.info(`API listening on port ${port}`);
});
