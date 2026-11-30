import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { requireEnv } from './lib/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { reelsRouter } from './routes/reels.js';

// Boot order: validate env -> connect -> middleware/routes -> listen.
requireEnv(['MONGODB_URI', 'CLIENT_ORIGIN']);
await mongoose.connect(process.env.MONGODB_URI);

const app = express();
const port = process.env.PORT ?? 3000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/v2/reels', reelsRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.info(`API listening on port ${port}`);
});
