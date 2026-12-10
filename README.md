# UIT S3T Lab 5: Pure Reducer, Reels, Real-time, Agentic Web

Student: Nguyen Thanh Binh (24520199). All data in this app is fictional SAMPLE DATA.

## Setup

**Client (repo root, Vite)**

1. `npm install`
2. Copy the client block of `.env.example` to `.env`: Pusher `key` + `cluster` (Channels -> App Keys) and the Firebase web app config
   (Project settings -> Your apps), with Google enabled under Authentication -> Sign-in method. `VITE_*` values are public: never put a secret there.
3. `npm run dev` starts the client; `npm test` runs the Vitest logic tests.

**API (`server/`, Express 5 + Mongoose 8, Node 20.6+)**

1. Create a MongoDB Atlas cluster (M0 is fine; it is a replica set), a database user, and allow your IP in Network Access.
2. `cd server && npm install`
3. Copy the server block of `.env.example` to `server/.env` and fill in `MONGODB_URI`, the Pusher app keys (`app_id`, `key`, `secret`, `cluster`)
   and the Firebase service account (`project_id`, `client_email`, `private_key` with `\n` escapes). Keep the service account JSON outside the repo.
4. `npm run seed` inserts 8 sample reels; `npm run dev` starts the API (`npm start` is the production command and reads env vars from the host).
5. With the API running, `npm run stress` checks endorse idempotency (1 voter x 50 concurrent requests -> +1) and atomicity (10 voters -> +10).

## Deploy

**Live:** client https://msis-207-24520199-nguyen-thanh-binh.vercel.app · API https://uits3t-lab5-api-9wu4.onrender.com/api/v2/reels

| Part | Host | Settings |
|---|---|---|
| API | Render Web Service (free, Singapore) | Root `server`, build `npm install`, start `npm start`; env vars = the server block of `.env.example` except `PORT` (Render sets it) |
| Client | Vercel (Vite preset) | Root `./`, build `npm run build`, output `dist`; env vars = the client block, `VITE_API_URL` = the Render URL |

After both are up: set `CLIENT_ORIGIN` on Render to the Vercel URL, add the Vercel domain to Firebase Authentication -> Authorized domains,
and allow the API in Atlas Network Access (Render free has no static IP, so `0.0.0.0/0`; the database user password still protects it).
Secrets live only in the host dashboards. Render free instances sleep after ~15 minutes idle: the first request can take ~1 minute.
Paste `FIREBASE_PRIVATE_KEY` as one line with `\n` escapes; surrounding quotes are tolerated. A malformed key now stops the API at boot.

The API is a long-running Node process (not serverless) because the MongoDB change stream stays open. Chat flow: `POST /api/chat`
(Firebase ID token) -> MongoDB insert -> change stream -> Pusher `room-<roomId>` / `chat-message` -> clients.
Pusher channels are public: the token guard protects writes, not reads.
