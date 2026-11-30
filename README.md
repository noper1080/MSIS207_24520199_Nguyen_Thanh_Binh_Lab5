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
3. Copy the server block of `.env.example` to `server/.env` and fill in `MONGODB_URI` (Pusher / Firebase keys are added in later exercises).
4. `npm run seed` inserts 8 sample reels; `npm run dev` starts the API.
5. With the API running, `npm run stress` fires 50 concurrent endorse requests and checks that no increment is lost.
