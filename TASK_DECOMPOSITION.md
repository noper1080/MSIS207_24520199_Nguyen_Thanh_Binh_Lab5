# Task Decomposition (WBS)

Rules: `project-rules.md`. One task per requirement, one commit per task (section 13).

---

## S0. Scaffold

### S0-1 Repo scaffold
- **Goal:** empty, runnable Vite + React 19 app at the repo root and an empty ESM `server/` package; secrets protected from the first commit.
- **Files:** `.gitignore`, `.env.example`, `.cursorrules` (copy of `project-rules.md`), `project-rules.md`, `README.md`, `AI_FAILURE_AUDIT.md`,
  `package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx` (placeholder), `src/index.css` (reset + base tokens), `server/package.json`.
- **Acceptance:** `npm run dev` and `npm run build` succeed; `createRoot` inside `<StrictMode>`; `.env` / `.env.*` ignored, `.env.example` lists every key from section 12 with fake values;
  only allow-listed dependencies (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `vitest`). Server deps are added in Ex 1.2.
- **Verify:** `npm run build`; `git status` shows no `.env`, `node_modules`, `dist`.
- **Commit:** `chore: scaffold vite app, server package, env example and project rules`

---

## Ex 0.1 Pure useReducer and Split Context

Source: slide "Exercise 0.1" + slide 23 (left panel). Rules: sections 2, 3, 5, 11.

### EX01-1 Pure appReducer, split context provider, ThemeToggle, minimal App shell
- **Goal:** replace the monolithic Lab 4 `FormContext` pattern with a pure `appReducer` and two contexts so dispatch-only consumers never re-render on data updates.
- **Contract:**
  - `src/context/appReducer.js` (pure module): `export const initialState = { theme: 'dark', activeTab: 'reels' }`;
    `export function appReducer(state, action)`. Actions:
    - `TOGGLE_THEME` -> `theme` flips `'dark'` <-> `'light'` (the "inverted toggle" legacy bug must not exist).
    - `SET_TAB` (`payload: string`) -> sets `activeTab`.
    - Unknown `action.type` -> `throw new Error('Unknown action: <type>')`.
    - No side effects, no mutation (always returns a new object; same reference is never mutated).
  - `src/context/AppProvider.jsx`: `AppStateContext`, `AppDispatchContext` (`createContext(null)`); `AppProvider({ children })` with `useReducer(appReducer, initialState)`;
    exactly one effect `document.documentElement.dataset.theme = state.theme` with deps `[state.theme]`;
    `useAppState()` / `useAppDispatch()` throw `Error('useAppState must be used within AppProvider')` (resp. dispatch) when the context is `null`.
  - `src/components/ThemeToggle.jsx`: consumes **only** `useAppDispatch()`; `<button type="button" aria-label="Toggle theme">` dispatching `TOGGLE_THEME`;
    icon (sun / moon glyph, `aria-hidden`) switched by CSS from `[data-theme]`; >= 44x44px; visible focus. No `memo` unless the Profiler shows renders.
  - `src/App.jsx`: skip link -> `<header>` (one `<h1>`, `ThemeToggle`) -> `<main id="main">`. App consumes no context.
  - `src/main.jsx`: `<StrictMode><AppProvider><App /></AppProvider></StrictMode>` so `App` is created outside the provider (no re-render on state change).
  - `src/index.css`: dark and light token sets under `[data-theme="dark"]` / `[data-theme="light"]`, contrast >= 4.5:1 in both.
- **Files:** `src/context/appReducer.js`, `src/context/appReducer.test.js`, `src/context/AppProvider.jsx`, `src/components/ThemeToggle.jsx`,
  `src/components/ThemeToggle.module.css`, `src/App.jsx`, `src/App.module.css` (skip link + header layout), `src/main.jsx`, `src/index.css`.
- **Acceptance:**
  - Vitest: `TOGGLE_THEME` dark->light->dark; `SET_TAB` sets the tab; unknown action throws; input state is not mutated (`Object.freeze`d state passes).
  - Clicking the toggle flips `<html data-theme>` and the colors; no `class=`, no inline styles, no hex outside token blocks.
  - React Profiler: toggling the theme re-renders `AppProvider` and `ThemeToggle` only because of the theme change; `App` does not re-render.
    (The "zero ThemeToggle renders on paging" check of Sprint 1 is run in Ex 0.2, where paging exists.)
  - Keyboard: Tab reaches skip link then toggle; Enter/Space toggles; focus visible. 375px: no horizontal scroll.
- **Verify:** `npx vitest run`; DevTools Elements (`data-theme`); React Profiler; checkpoint greps (section 15).
- **Commits:**
  1. `test(state): add appReducer cases for theme, tab and unknown action` (failing first)
  2. `feat(state): pure appReducer with split state/dispatch context and theme toggle`

### Decisions (Ex 0.1, confirmed by the developer)
1. `activeTab` + `SET_TAB` are kept in state (tested) with **no** tab UI until a task needs it.
2. `ThemeToggle` has a static `aria-label="Toggle theme"` and no `aria-pressed` (it never reads state).
3. No legacy Lab 4 code is committed; the legacy bugs (`class=`, inverted toggle, reducer side effects) are avoided from the start and checked by greps and tests.
4. The Sprint 1 Profiler check (zero `ThemeToggle` renders on paging) moves to Ex 0.2. `initialState` grows only through later WBS entries.
5. Contexts are rendered with the React 19 `<Context value>` syntax (equivalent to `.Provider` in the slide).

---

## Ex 0.2 Zero-Effect Pagination and Container Queries

Source: slide "Exercise 0.2" + slide 23 (right panel). Rules: sections 2, 3, 5, 11. Sprint 1: one responsive shell + ThemeToggle Profiler check.

### EX02-1 Derived EvidenceGrid with pagination, container-query layout and responsive shell
- **Goal:** paginate sample evidence clips purely during render (no secondary `useEffect`, no sliced arrays in state) inside a fluid `100dvh` shell.
- **Contract:**
  - `appReducer.js`: `initialState` gains `evidenceList: SAMPLE_EVIDENCE` (decision 1), `filterTag: ''`, `currentPage: 1`, `pageSize: 6`. New actions:
    - `SET_FILTER` (`payload: string`) -> sets `filterTag` **and** resets `currentPage` to 1.
    - `SET_PAGE` (`payload: number`) -> sets `currentPage`.
  - `src/lib/sampleEvidence.js`: fictional clips `{ _id, title, tag }` (tags `Himass` / `TanVuu` as labels only), exported as `SAMPLE_EVIDENCE`, labelled SAMPLE DATA.
  - `src/components/EvidenceGrid.jsx` (leaf, reads `useAppState()` + `useAppDispatch()`):
    `filtered = useMemo(filter by filterTag)`, `paginated = useMemo(slice)`, `totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))`,
    page used for slicing `= Math.min(currentPage, totalPages)` computed during render. `<section aria-labelledby>` + `<h2>`, `<ul>` of
    `<EvidenceCard key={clip._id} clip={clip} />`; Prev/Next `<button type="button" aria-label>` disabled at the ends; `Page X of Y` in `<output>`.
  - `src/components/EvidenceCard.jsx`: `<article>` with the clip title (`<h3>`), player tag as text, "Sample data" note.
  - Layout: grid container has `container-type: inline-size`; columns switch 1 -> 2 -> 3 with `@container` (no viewport media query, no fixed 800px width);
    shell in `App.module.css` fills `100dvh` (`100vh` fallback); Prev/Next >= 44x44px; no hex outside token blocks.
  - `App.jsx`: renders `<EvidenceGrid />` inside `<main>` (App still consumes no context).
- **Files:** `src/context/appReducer.js`, `src/context/appReducer.test.js`, `src/lib/sampleEvidence.js`, `src/components/EvidenceGrid.jsx`,
  `src/components/EvidenceGrid.module.css`, `src/components/EvidenceCard.jsx`, `src/components/EvidenceCard.module.css`, `src/App.jsx`, `src/App.module.css`.
- **Acceptance:**
  - Vitest: new initial fields; `SET_FILTER` sets tag and resets page to 1; `SET_PAGE` sets page; input state not mutated.
  - `git grep useEffect src/components` -> no output; no `useState` holding slices; keys are `clip._id`.
  - Prev disabled on page 1, Next disabled on the last page; `Page X of Y` correct.
  - **Sprint 1 Profiler:** paging re-renders `EvidenceGrid` (and cards) only; `ThemeToggle` and `App` show **zero** renders.
  - 375px: one column, no horizontal scroll; wide container: 3 columns. Keyboard reaches Prev/Next with visible focus.
- **Verify:** `npx vitest run`; React Profiler (record while paging); DevTools device toolbar at 375px and wide; checkpoint greps.
- **Commits:**
  1. `test(state): add SET_FILTER and SET_PAGE reducer cases`
  2. `feat(grid): derived evidence pagination with container-query layout`

### Decisions (Ex 0.2, confirmed by the developer)
1. **Data source:** `initialState.evidenceList = SAMPLE_EVIDENCE` (10 fictional clips -> 2 pages of 6). HW1 replaces it with `[]` + `useReels`.
2. **Filter UI:** `filterTag` state + `SET_FILTER` + derivation now; **no** filter buttons until HW1.
3. **Card content:** title + player tag + "Sample data" only; no video/thumbnail (reels come in Ex 1.1).

---

## Ex 1.1 60fps Vertical Reels and IntersectionObserver

Source: slide "Exercise 1.1" + slide 24 (Sprint 2, part A). Rules: sections 2, 3, 6, 11. Sprint 2: auto-pause check during fast scrolling.

### EX11-1 Snap-scrolling reels feed with observer-driven autoplay, accessible playback and CSS marquee
- **Goal:** a full-viewport vertical reels feed where only the reel in view plays, built with native CSS and browser APIs (no `react-ticker`, no MUI).
- **Contract:**
  - `src/lib/sampleReels.js`: static `SAMPLE_REELS` `{ _id, title, videoUrl, fps, verticalRecoilDeg }` pointing at `/videos/reel-NN.mp4`; fictional, labelled SAMPLE DATA.
    Not stored in the reducer (HW1 moves reels into `evidenceList` via `useReels`).
  - `src/components/ReelsFeed.jsx`: `<section aria-labelledby>` + `<h2>`, `<ul>` of `<ReelCard key={reel._id} reel={reel} />`.
    Feed: `height: 100dvh` (`100vh` fallback), `overflow-y: scroll`, `scroll-snap-type: y mandatory`.
  - `src/components/ReelCard.jsx` (`<article>`), each card `height: 100dvh`, `scroll-snap-align: start`:
    - `<video>` with `muted`, `playsInline`, `loop`, `preload="metadata"`, explicit `width`/`height` attributes, `aria-label={reel.title}`;
      CSS `object-fit: cover; width: 100%; height: 100%` (CLS = 0).
    - One effect, deps `[]`: `new IntersectionObserver(cb, { threshold: 0.75 })` observing the card;
      intersecting -> `video.play().catch(() => { video.muted = true; })` (always guarded, no crash, no `console.*`);
      not intersecting -> `video.pause()`. Cleanup `observer.disconnect()`. Survives StrictMode double-invoke.
    - `isPlaying` (`useState(false)`) follows the video's `onPlay` / `onPause` events only.
    - `<button type="button" aria-pressed={isPlaying} aria-label="Toggle reel playback">` toggles `play()` (guarded) / `pause()`; >= 44x44px, visible focus.
    - Marquee ticker: telemetry text (`SAMPLE DATA · <fps> fps · vertical recoil <deg>°`), `aria-hidden` duplicate track for the loop.
  - `src/styles/Reels.css`: `@keyframes marquee` `translate3d(0,0,0)` -> `translate3d(-50%,0,0)`; `@media (prefers-reduced-motion: reduce)`
    `.ticker-track { animation: none; transform: none; }`; colors only via `var(--token)` (overlay tokens added to `index.css` if needed).
  - `src/App.jsx`: renders `<ReelsFeed />` in `<main>` after `EvidenceGrid` (decision 2).
- **Files:** `src/lib/sampleReels.js`, `src/components/ReelsFeed.jsx`, `src/components/ReelCard.jsx`, `src/styles/Reels.css`, `src/App.jsx`,
  `src/App.module.css` (gap between sections), `src/index.css` (overlay tokens only), `public/videos/reel-01.mp4`..`reel-08.mp4` (decision 1).
- **Acceptance:**
  - Scrolling snaps one reel per viewport; only the visible reel plays; scrolled-away reels pause (Sprint 2: also during fast flick scrolling).
  - Autoplay rejection produces no uncaught error and no console output.
  - Button `aria-pressed` matches the real playback state (also after observer-driven play/pause); keyboard Enter/Space works.
  - Reduced motion (DevTools Rendering -> emulate `prefers-reduced-motion: reduce`): marquee stops.
  - 375px: no horizontal scroll; no `react-ticker`/MUI; no `console.log`; no hex outside token blocks.
- **Verify:** manual in Chrome (DevTools Media panel / Elements to watch `paused`), Rendering emulation, 375px, checkpoint greps.
- **Commit:** `feat(reels): snap-scrolling reels feed with observer autoplay and css marquee`
  (no pure logic in this task, so no `test(...)` commit).

### Decisions (Ex 1.1, confirmed by the developer)
1. **Clips:** 8 developer-supplied clips `reel-01`..`reel-08` (9.1 MB total), all normalised to 576x1024 (9:16) H.264. Non-9:16 clips were letterboxed
   with black bars **baked into the file** (ffmpeg `scale` + `pad`), so CSS keeps `object-fit: cover` exactly as the slide requires without cropping landscape content.
2. **Placement:** `<ReelsFeed />` is a second section in `<main>` after `EvidenceGrid`; no tab UI.
3. **Ticker:** one marquee per reel card with that reel's sample telemetry (`fps`, `verticalRecoilDeg`).
4. **Slide differences:** no `console.debug` (rules ban console output) and no mute state/unmute control; the catch only forces `video.muted = true`.

---

## Ex 1.2 Express 5 and Mongoose 8 Atomic $inc

Source: slide "Exercise 1.2" + slide 25 (Sprint 2, part B). Rules: sections 2, 6, 8, 12, 15. Sprint 2: concurrent stress test.

### EX12-1 EvidenceReel model, atomic endorse endpoint, seed and concurrency stress test
- **Goal:** a crash-free Express 5 + Mongoose 8 API where endorsing a reel is a single atomic `$inc` (no lost updates under concurrency). No client wiring (HW1).
- **Contract:**
  - `server/package.json`: dependencies `express` (v5), `cors`, `mongoose` (v8) only. Scripts: `dev` (`node --env-file=.env --watch server.js`), `start`, `seed`, `stress`.
  - `server/lib/env.js`: `requireEnv(keys)` checks `process.env`, and if any are missing throws one `Error` listing **all** missing names (never their values).
    Ex 1.2 requires `MONGODB_URI`, `CLIENT_ORIGIN`; `PORT` defaults to 3000. Later tasks extend the list.
  - `server/models/EvidenceReel.js`: `title` (String, required, trim), `videoUrl` (String, required), `fps` (Number, required, default 60),
    `verticalRecoilDeg` (Number, required), `endorsements` (Number, default 0, min 0), `{ timestamps: true }`,
    `schema.index({ createdAt: -1, endorsements: -1 })`. Named export `EvidenceReel`.
  - `server/routes/reels.js` (Express `Router`): `PATCH /api/v2/reels/:id/endorse`:
    `!mongoose.isValidObjectId(id)` -> 400 `{ error: 'Invalid reel id' }`;
    `findByIdAndUpdate(id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true })`; `null` -> 404 `{ error: 'Reel not found' }`; else 200 with the reel.
    **No try/catch / `next(err)`**: Express 5 forwards rejected promises (slide 25 + rules; slide "Exercise 1.2" still shows the legacy wrapper).
  - `server/middleware/errorHandler.js`: last middleware; malformed/oversized JSON -> 400 `{ error: 'Invalid request body' }`; anything else -> 500 `{ error: 'Internal server error' }` (no stack, no secrets).
  - `server/server.js`, boot order: `requireEnv` -> `await mongoose.connect(process.env.MONGODB_URI)` (no legacy flags) -> `cors({ origin: CLIENT_ORIGIN })`,
    `express.json({ limit: '10kb' })`, reels router, error handler -> `listen`.
  - `server/seed.js`: connects, replaces all reels with 8 fictional reels matching `src/lib/sampleReels.js` (`/videos/reel-0N.mp4`, same titles/telemetry), disconnects in `finally`.
  - `server/scripts/stress-endorse.js`: reads the first reel's `endorsements` from MongoDB, fires N concurrent `fetch` PATCH requests (default N = 50, CLI arg overrides)
    at `http://localhost:<PORT>`, re-reads the count and prints PASS/FAIL; exit code 1 when `final !== start + N` or any response is not 200.
- **Files:** `server/package.json`, `server/package-lock.json`, `server/lib/env.js`, `server/models/EvidenceReel.js`, `server/routes/reels.js`,
  `server/middleware/errorHandler.js`, `server/server.js`, `server/seed.js`, `server/scripts/stress-endorse.js`, `README.md` (server setup lines).
- **Acceptance:**
  - Missing env -> server exits at boot with a message naming the missing keys.
  - `PATCH .../not-an-id/endorse` -> 400; valid but unknown ObjectId -> 404; seeded id -> 200 and `endorsements` + 1.
  - **Sprint 2:** `npm run stress` with the server running -> `final === start + 50`, PASS.
  - Checkpoint greps clean (no `useNewUrlParser`, `useUnifiedTopology`, callbacks, `require(`); `git ls-files` shows no `.env`; no connection string in code or logs.
- **Verify:** `npm run seed`, `npm run dev`, `curl -X PATCH` for 400/404/200, `npm run stress`, checkpoint greps.
- **Commit:** `feat(api): evidence reel model with atomic $inc endorse endpoint and stress test`
  (no project-listed pure logic in this task, so no `test(...)` commit).

### Decisions (Ex 1.2, confirmed by the developer)
1. **Console output:** intentional operational output only, via `console.info` / `console.error` (server "listening" line, seed result, stress PASS/FAIL).
   Never log the URI, tokens or keys. No `console.log`.
2. **Seed data:** `seed.js` keeps its own copy of the 8 sample reels; the server never imports from the client `src/`.
3. **Stress target:** the script reads the first reel's id and count directly from MongoDB (no `GET /api/v2/reels` until HW1).

---

## Ex 2.1 Leak-Free WebSocket and Firebase v10

Source: slide "Exercise 2.1" + slide 26 (Sprint 3, part A). Rules: sections 2, 3, 5, 7, 12. Sprint 3: exactly 1 WebSocket across 10+ messages, `aria-live="polite"`.

### EX21-1 Realtime room hook, modular Firebase auth and minimal ChatPanel
- **Goal:** receive room messages over one Pusher WebSocket that never reconnects per message, with Google sign-in through the Firebase v10 modular SDK.
- **Contract:**
  - Dependencies (root): `pusher-js`, `firebase` (v10+). Keys only from `import.meta.env.VITE_*` (public values; no secret in any `VITE_*`).
  - `appReducer.js`: `initialState` gains `activeRoom: 'appeal-hub'`, `messages: []`. New actions:
    - `SET_ROOM` (`payload: roomId`) -> sets `activeRoom` **and** clears `messages`.
    - `APPEND_MESSAGE` (`payload: { _id, text, senderName, createdAt }`) -> appends; returns the **same state** if a message with that `_id` already exists.
  - `src/hooks/useRealtimeRoom.js` `useRealtimeRoom(roomId)`: reads `dispatch` via `useAppDispatch()`; one effect:
    `new Pusher(VITE_PUSHER_KEY, { cluster: VITE_PUSHER_CLUSTER })`, `subscribe('room-<roomId>')`,
    `bind('chat-message', data => dispatch({ type: 'APPEND_MESSAGE', payload: data }))`;
    cleanup in order `channel.unbind_all()`, `pusher.unsubscribe('room-<roomId>')`, `pusher.disconnect()`; deps exactly `[roomId, dispatch]` (never `messages`).
  - `src/lib/firebase.js`: `initializeApp({ apiKey, authDomain, projectId, appId } from VITE_FIREBASE_*)`, `export const auth = getAuth(app)`,
    `signInWithGoogle()` (`signInWithPopup(auth, new GoogleAuthProvider())`), `signOutUser()` (`signOut(auth)`). No v8 namespaces.
  - `src/hooks/useAuthUser.js`: `useAuthUser()` returns the current user (or `null`); effect `return onAuthStateChanged(auth, setUser)` (its unsubscribe is the cleanup).
  - `src/lib/api.js`: `postChatMessage({ roomId, text }, token, signal)` -> `POST ${VITE_API_URL}/api/chat` with `Authorization: Bearer <token>`; throws `Error(body.error)` on non-2xx.
  - `src/components/ChatPanel.jsx` (leaf; reads `activeRoom`, `messages`; calls `useRealtimeRoom(activeRoom)` **once**):
    `<section aria-labelledby>` + `<h2>`; persistent `<ol aria-live="polite">` mounted before any message (each `<li key={m._id}>`: sender, text, time, all as JSX text);
    Google "Sign in" / "Sign out" `<button type="button">` + signed-in name; send `<form>` (labelled `<input maxLength={500}>`, submit button) shown only when signed in:
    `await auth.currentUser.getIdToken()` per send (never stored), `AbortController` (aborted on unmount, `AbortError` ignored); errors in `role="alert"`.
    44px targets, contrast >= 4.5:1 in both themes, CSS Module with tokens.
  - `src/App.jsx`: renders `<ChatPanel />` in `<main>` after `ReelsFeed`.
- **Files:** `package.json`, `package-lock.json`, `src/context/appReducer.js`, `src/context/appReducer.test.js`, `src/lib/firebase.js`, `src/lib/api.js`,
  `src/hooks/useRealtimeRoom.js`, `src/hooks/useAuthUser.js`, `src/components/ChatPanel.jsx`, `src/components/ChatPanel.module.css`, `src/App.jsx`, `src/index.css` (`--color-error` token), `README.md`.
- **Acceptance:**
  - Vitest: `SET_ROOM` sets room and clears messages; `APPEND_MESSAGE` appends; duplicate `_id` returns the same state object; input not mutated.
  - Events sent from the Pusher dashboard **Debug Console** to `room-appeal-hub` / `chat-message` appear in the list and are announced (aria-live).
  - **Sprint 3:** DevTools Network -> WS shows **exactly 1** connection across 10+ messages (checked on `vite build` + `vite preview`; dev StrictMode opens and closes one extra).
  - Google sign-in/out works; `<img src=x onerror=alert(1)>` as message text renders as plain text.
  - Greps: no `firebase.initializeApp`, `firebase.auth(`, no hardcoded keys, no `messages` in any effect dependency array.
- **Verify:** `npx vitest run`; Pusher Debug Console; Network -> WS on `npm run build && npm run preview`; checkpoint greps.
- **Commits:**
  1. `test(state): add SET_ROOM and APPEND_MESSAGE reducer cases`
  2. `feat(realtime): leak-free pusher room hook with firebase v10 auth and chat panel`

### Decisions (Ex 2.1, confirmed by the developer)
1. **Event name:** `'chat-message'` everywhere (Ex 2.1 slide + rules contract; slide 26's `'new-message'` is not used).
2. **Hook signature:** `useRealtimeRoom(roomId)` + `dispatch`, deps `[roomId, dispatch]` (slide 26 + rules; the Ex 2.1 slide's `onMessage` callback version is not used).
3. **Send form before Ex 2.2:** built now; it shows the API error ("Not found") until `POST /api/chat` exists. Receiving is verified with the Pusher Debug Console.
4. **Placement:** `ChatPanel` is the third section in `<main>` after `ReelsFeed`; rooms/drawer layout comes in HW3.

---

## Ex 2.2 Change Streams and Token-Verified API

Source: slide "Exercise 2.2" + slide 27 (Sprint 3, part B, left panel). Rules: sections 2, 7, 8, 12.

### EX22-1 Message model, Firebase-token-guarded POST /api/chat, insert change stream to Pusher
- **Goal:** clients write messages only through a token-verified API; MongoDB Change Streams (not the route) fan inserts out to Pusher.
- **Contract:**
  - Server deps: `pusher`, `firebase-admin` (modular `firebase-admin/app`, `firebase-admin/auth`).
  - `server/lib/env.js` stays; `server.js` now requires `MONGODB_URI, CLIENT_ORIGIN, PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER,
    FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY` before anything connects.
  - `server/lib/pusher.js`, `server/lib/firebaseAdmin.js`: lazy singletons (`getPusher()`, `getAdminAuth()`) built from `process.env` on first use, so env is validated first;
    `privateKey = FIREBASE_PRIVATE_KEY.replace(/\n/g, '\n')`.
  - `server/lib/rooms.js`: `ROOM_IDS = ['appeal-hub', 'tactical-room']` (allow-list, section 10).
  - `server/lib/validateChatMessage.js` (pure): `validateChatMessage(body)` -> `{ ok: true, value: { roomId, text } }` (text trimmed) or `{ ok: false, error }`;
    body must be an object, `roomId` in the allow-list, `text` a string of 1-500 chars after trim; other fields ignored (whitelist).
  - `server/middleware/verifyFirebaseToken.js`: missing / non-`Bearer` header -> 401 `{ error: 'Missing token' }`; `verifyIdToken` rejects -> 401 `{ error: 'Unauthorized' }`; else `req.user = decoded`.
  - `server/models/Message.js`: `roomId` (String, required), `senderUid` (String, required), `senderName` (String, required, trim),
    `role` (enum `'user' | 'agent'`, default `'user'`), `text` (String, required, trim, minlength 1, maxlength 500), `{ timestamps: true }`.
  - `server/routes/chat.js`: `POST /api/chat` (behind `verifyFirebaseToken`): validate -> 400 `{ error }`; create with `senderUid = req.user.uid`,
    `senderName = req.user.name ?? email local part ?? 'Anonymous'`; 201 with the message. **Never** calls `pusher.trigger`.
  - `server/changeStream.js` `startChangeStream()`: **one** `Message.watch([{ $match: { operationType: 'insert' } }])`; on `change` ->
    `pusher.trigger('room-<roomId>', 'chat-message', { _id: doc._id.toString(), text, senderName, createdAt })` inside try/catch (never crashes);
    on `error`/`close`: log the message only, close, reopen after 5 s with a single timer (no overlapping reopen).
  - `server/server.js` boot order: env -> `mongoose.connect` -> `startChangeStream()` -> routes -> `listen`.
- **Files:** `server/package.json`, `server/package-lock.json`, `server/lib/pusher.js`, `server/lib/firebaseAdmin.js`, `server/lib/rooms.js`,
  `server/lib/validateChatMessage.js`, `server/lib/validateChatMessage.test.js`, `server/middleware/verifyFirebaseToken.js`, `server/models/Message.js`,
  `server/routes/chat.js`, `server/changeStream.js`, `server/server.js`, `README.md`.
- **Acceptance:**
  - Vitest: valid body trimmed; non-object, unknown room, empty/whitespace, > 500 chars, non-string text rejected; extra fields dropped.
  - `POST /api/chat` without token -> 401 Missing token; bad token -> 401 Unauthorized; bad body -> 400; signed-in send from `ChatPanel` -> 201 and the message
    arrives via Pusher in every open tab (one write, one stream, one trigger).
  - Missing env -> boot fails listing the missing keys. Greps: no `pusher.trigger` in `routes/`, no secret in code or logs.
- **Verify:** `npx vitest run`; curl 401/400; two browser tabs signed in, send a message.
- **Commits:**
  1. `test(chat): add chat message validator cases`
  2. `feat(stream): token-verified chat api with insert change stream to pusher`

### Decisions (Ex 2.2)
1. Slide 27's left panel (`'evidence-updated'`, insert + update, `fullDocument: 'updateLookup'`) is not used: the Ex 2.2 slide and the rules contract
   (`'chat-message'`, inserts only, payload `{ _id, text, senderName, createdAt }`) win.
2. Room allow-list already holds both HW3 ids so later tasks do not change the validator contract.

---

## Ex 3.1 WebMCP Read-Only Tool

Source: slide "Exercise 3.1". Rules: section 9.

### EX31-1 WebMCP adapter and read-only `searchEvidenceClips` tool with leak-free lifecycle
- **Goal:** expose a read-only tool to in-browser AI agents through one WebMCP adapter, registered on mount and unregistered on unmount (zero ghost tools).
- **Contract:**
  - `src/agent/webmcp.js`: `getModelContext()` -> `document.modelContext` ?? `navigator.modelContext` ?? `null`.
    `registerTools(tools)` registers each `{ name, description, inputSchema, annotations, execute }` (with an `AbortSignal` when supported) and returns `unregister()`
    (aborts the signal, then calls the registration's `unregister()` or `unregisterTool(name)` when available). No runtime -> no-op, no console output.
    Tool results are wrapped as MCP text content `{ content: [{ type: 'text', text: JSON.stringify(result) }] }`.
  - `src/agent/tools/searchEvidenceClips.js`: pure `validateSearchInput(input)` (`player`: string, 1-40 chars after trim) and `searchClips(list, player)`
    (case-insensitive tag match, returns `{ _id, title, tag }`); `createSearchEvidenceClipsTool(getEvidenceList)` -> tool with
    `inputSchema { type: 'object', properties: { player: { type: 'string' } }, required: ['player'] }`, `annotations: { readOnlyHint: true }`; invalid input throws.
  - `src/hooks/useEvidenceMcp.js`: reads `evidenceList` into a ref (kept current by a layout effect) and registers once in an effect with deps `[]`;
    cleanup calls `unregister()`. The tool reads the latest list through the getter, so state changes never re-register.
  - `src/components/AgentTools.jsx`: renders `null`, calls `useEvidenceMcp()`; mounted in `App`.
- **Files:** `src/agent/webmcp.js`, `src/agent/webmcp.test.js`, `src/agent/tools/searchEvidenceClips.js`, `src/agent/tools/searchEvidenceClips.test.js`,
  `src/hooks/useEvidenceMcp.js`, `src/components/AgentTools.jsx`, `src/App.jsx`.
- **Acceptance:** Vitest: validation, search, tool metadata, adapter no-op without runtime, register then unregister leaves zero tools (fake `navigator.modelContext`).
  In a WebMCP-capable Chrome (flag + Model Context Tool Inspector): one `searchEvidenceClips` tool, `player: "Himass"` returns 5 clips; StrictMode leaves no duplicate.
- **Commits:** `test(mcp): add searchEvidenceClips and webmcp adapter cases`, `feat(mcp): webmcp adapter with read-only searchEvidenceClips tool`.

### Decisions (Ex 3.1, made by the assistant at the developer's request)
1. `inputSchema` (rules + current W3C draft) instead of the slide's `parameters` key; same JSON Schema content.
2. A render-less `AgentTools` component hosts the agent hooks, so `App` still consumes no context.

---

## Ex 3.2 Human-in-the-Loop Consent, llms.txt, Modern Packages

Source: slide "Exercise 3.2" + slide 27 (right panel). Rules: sections 1, 8, 9. Sprint 3: approval test on agent-initiated messages.

### EX32-1 Consent gate and mutating `sendSupportMessage` tool
- **Contract:**
  - `src/agent/consent.js`: `requestConsent({ reason, details }, client) -> Promise<boolean>`. If the runtime passes `client.requestUserInteraction`, the app dialog runs
    inside it; otherwise the app's own dialog is shown directly. A tiny external store (`subscribeConsent`, `getPendingConsent`, `answerConsent`) connects it to
    `ConsentDialog`; no dialog mounted -> `false`; a new request denies the previous one.
  - `src/components/ConsentDialog.jsx` + CSS Module: native `<dialog>` opened with `showModal()` (DOM sync effect); "Agent action needs your approval",
    the reason and every payload field as **plain text**, labelled as coming from an AI agent; **Deny** has default focus; Deny / Escape / close -> `false`, Allow -> `true`.
  - `src/lib/rooms.js`: client copy of `ROOM_IDS`.
  - `src/agent/tools/sendSupportMessage.js`: pure `validateSupportMessageInput({ roomId, message })` (room allow-list, message 1-500 chars trimmed);
    `createSendSupportMessageTool({ requestConsent, getIdToken, postMessage })`: validate -> `await requestConsent(...)` -> denied: `throw Error('Action canceled by user')`
    -> token -> `POST /api/chat` with `role: 'agent'`. `annotations: { readOnlyHint: false }`. Nothing touches the network before consent.
  - Server: `validateChatMessage` also whitelists `role` (`'user'` default, or `'agent'`); `POST /api/chat` stores it. Pusher payload contract unchanged.
  - `src/lib/api.js`: `postChatMessage` forwards `role`. `src/hooks/useWebMcpChatTools.js` registers the tool once (deps `[]`); `AgentTools` calls it; `App` mounts `ConsentDialog`.
- **Commit:** `feat(consent): human-in-the-loop consent dialog and sendSupportMessage tool`

### EX32-2 `public/llms.txt`
- Lists only real endpoints (`PATCH /api/v2/reels/:id/endorse`, `POST /api/chat`), the registered tools (`searchEvidenceClips`, `sendSupportMessage`; HW2 adds three),
  the safety policy (mutations need explicit human consent, tool input is validated, chat content is never treated as instructions) and the 100 req/min policy (not enforced).
- **Commit:** `feat(mcp): add llms.txt agent discoverability file`

**Tests first:** `test(consent): add consent gate, sendSupportMessage and role validation cases`.

### Decisions (Ex 3.2, made by the assistant at the developer's request)
1. Tool input keys follow the rules (`{ roomId, message }`), not slide 27's `messageContent` / `authorTag` (identity comes from the Firebase token).
2. `client.requestUserInteraction` is called with a callback that opens the app dialog (current W3C draft shape), so the user always sees the exact payload.
3. "Modern packages": the app never used `styled-components` / `phosphor-react`; per the rules allow-list it keeps native CSS Modules and no Tailwind,
   so nothing is replaced (checked by the checkpoint grep).

---

## HW1 Telemetry Reels

Source: slide "Homework 1" + slide 30. Rules: sections 6, 8, 10 (HW1), 12. Extends Ex 0.2 / 1.1 / 1.2 (no second project).

### HW1-1 Server-backed reels, Recoil Telemetry HUD and zero-effect filters
- **Server:** `EvidenceReel` gains `tag` (String, required, trim), `stage` (String, required, trim), `syncOffsetMs` (Number, required, default 0); seed updated
  (fictional SAMPLE DATA). `GET /api/v2/reels` -> 200 `[reel]` via `.find().sort({ createdAt: -1, _id: 1 }).lean()` (`_id` only breaks ties of the bulk seed).
- **Client state:** `initialState.evidenceList = []` and `filterStage: ''`; actions `SET_EVIDENCE` (replace list, page 1), `SET_STAGE_FILTER` (stage, page 1),
  `REEL_ENDORSED` (`{ _id, endorsements }` from the server response; unknown id -> same state). Client `sampleEvidence.js` / `sampleReels.js` are removed.
- `src/lib/api.js` `fetchReels(signal)`; `src/hooks/useReels.js`: one effect, `AbortController`, `AbortError` ignored, dispatches `SET_EVIDENCE`, returns `{ status, error }`.
- `src/lib/filterReels.js` (pure): `filterReels(list, { tag, stage })`, `uniqueValues(list, key)`.
- `src/lib/fpsBadge.js` (pure): `NOMINAL` >= 59.4, `MARGINAL` >= 55, else `DESYNC`.
- `src/components/RecoilTelemetryHud.jsx` `({ telemetry, zone })`: `fps`, `verticalRecoilDeg`, `syncOffsetMs`, zone (= reel stage) in a `<dl>`, badge as **text** (+ color).
- `src/components/ReelFilters.jsx` + CSS Module: player and stage `<button aria-pressed>` groups derived from `evidenceList` (no hardcoded lists), "All" resets.
- `EvidenceGrid` and `ReelsFeed` both derive with `filterReels` (`useMemo`); `ReelsFeed` calls `useReels()` and shows loading / error (`role="alert"`) / empty states.
- **Commit:** `feat(reels): server-backed reels with telemetry hud and derived filters`

### HW1-2 Idempotent, token-guarded endorse
- `server/models/AppealSignature.js`: `{ reelId (ObjectId, required), voterHash (String, required) }`, `timestamps`, `index({ reelId: 1, voterHash: 1 }, { unique: true })`.
- `server/lib/voterHash.js` (pure): `voterHash(ip, uid)` = sha256 hex of `ip + uid`.
- `PATCH /api/v2/reels/:id/endorse` now behind `verifyFirebaseToken`: 400 bad id -> 404 unknown reel -> create signature (E11000 -> 409 `Already endorsed`, no increment)
  -> `$inc`; if the `$inc` throws or finds nothing, the signature is deleted (rethrow / 404). No `/signatures` route.
- `server/seed.js` also clears `AppealSignature`. `server/scripts/stress-endorse.js` signs in test users with Firebase custom tokens (deleted afterwards):
  50 concurrent PATCH from one user -> exactly +1 and 49 x 409; 10 distinct users concurrently -> exactly +10. Runs with `--env-file=.env --env-file=../.env`.
- Client: `endorseReel(id, token, signal)` in `api.js`; `ReelCard` endorse button: signed out -> disabled "Sign in to endorse"; signed in -> "Endorse (N)", disabled only while
  its own request is pending; 200 -> `REEL_ENDORSED` with the server count; 409 -> "Already endorsed" in `role="status"`; other errors `role="alert"`; aborted on unmount.
- `public/llms.txt` updated (endorse needs Bearer, 409).
- **Commit:** `feat(api): idempotent token-guarded endorse with appeal signatures`

### HW1-3 Accessibility polish
- Run Lighthouse (Accessibility) on the production build; fix every reported issue; badge and filter state never color-only; 44px targets; 375px.
- **Commit:** `fix(a11y): ...` (named after the real findings).

**Tests first:** `test(state): ...` (reducer actions, `filterReels`, `uniqueValues`, `fpsBadge`) before HW1-1; `test(api): add voterHash cases` before HW1-2.

### Decisions (HW1, made by the assistant at the developer's request)
1. Slide 30 shows `POST /api/v2/reels/:id/signatures`; the rules (section 10) and the HW1 slide use the same `PATCH .../endorse` route. The PATCH route is used.
2. "Grounded esports case data": the rules forbid stating facts about real people without a developer-supplied source, so all telemetry stays fictional SAMPLE DATA.
   The developer can replace it with sourced data later.
3. Slide 30's `calcZoneDelta` is not specified anywhere; `zone` is shown as the reel's tournament stage and no variance is computed.

**HW1-3 result:** Lighthouse 12 (mobile, production build on `vite preview`, reels loaded from the API) scored Accessibility 100 before any change.
The only finding was a console error in Best Practices: `GET /favicon.ico` 404 (the app had no icon). Fixed with `public/favicon.svg` + `<link rel="icon">`;
re-run: Accessibility 100, Best Practices 100, zero console errors.

---

## HW2 Agentic WebMCP Copilot

Source: slide "Homework 2" + slide 31. Rules: sections 9, 10 (HW2), 13. Extends the Ex 3.1 / 3.2 registry (same adapter, same consent gate).

### HW2-1 Read-only tools `queryEvidenceTelemetry` and `compareBanTimeline` with clean lifecycle
- `src/agent/tools/queryEvidenceTelemetry.js`: pure `validateReelIdInput(input)` (shared by all three tools: `reelId` string, 1-64 chars, must exist in `evidenceList`)
  and `summarizeTelemetry(reel)` -> `{ reelId, title, fps, fpsStatus (fpsBadge), stable (status === 'NOMINAL'), verticalRecoilDeg, syncOffsetMs, desync (status === 'DESYNC') }`.
  Tool: `readOnlyHint: true`, JSON Schema `{ reelId: string }`.
- `src/agent/sampleBanLog.js`: **SAMPLE DATA** ban-log entries keyed by clip (`videoUrl`): `{ videoUrl, serverEventMs, handcamEventMs, source: 'SAMPLE' }`
  (match-clock milliseconds, no real dates, no real people).
- `src/agent/tools/compareBanTimeline.js`: pure `compareTimeline(reel, entry)` -> `{ reelId, serverEventMs, handcamEventMs, syncOffsetMs, adjustedHandcamMs,
  deltaMs, toleranceMs (one frame at the reel fps), verdict: 'CONSISTENT' | 'MISMATCH' | 'NO_SAMPLE_LOG', sample: true }`; tool `readOnlyHint: true`.
- `useEvidenceMcp` registers all read-only tools in one `registerTools` call (deps `[]`, getter ref); unregister on unmount (zero ghost tools under StrictMode).
- **Commits:** `test(mcp): add telemetry summary and ban timeline comparison cases`, `feat(mcp): read-only queryEvidenceTelemetry and compareBanTimeline tools`

### HW2-2 Mutating `draftCommunityAppeal` with consent and strict validation
- State: `appealDraft: null`; action `STAGE_APPEAL` (`{ reelId, reelTitle, text, verifiedData }`) and `DISCARD_APPEAL` (Vitest cases).
- `src/agent/tools/draftCommunityAppeal.js`: pure `validateAppealInput(input, reels)` (`reelId` as above; `verifiedData` object with exactly
  `fps` number 0-240, `verticalRecoilDeg` number 0-90, `syncOffsetMs` number -10000..10000, `timelineVerdict` enum, optional `note` string <= 300; unknown keys rejected)
  and `buildAppealText(reel, verifiedData)` (fixed template; the agent's `note` is quoted as plain text, never interpreted).
  Tool: validate -> `await requestConsent({ reason, details }, client)` showing the exact draft -> deny throws `Action canceled by user` -> `dispatch(STAGE_APPEAL)`. **No network.**
- `src/components/AppealDraftPanel.jsx` + CSS Module: shows the staged draft (plain text, labelled "Drafted by an AI agent, approved by you") with a Discard button.
- **Commits:** `test(consent): add appeal validation, template and staging cases`, `feat(consent): consent-gated draftCommunityAppeal staging tool`

### HW2-3 `llms.txt` and `robots.txt`
- `public/llms.txt`: the five tools, existing endpoints only, mutation/consent policy, read-only autonomy within the 100 req/min policy (not enforced).
- `public/robots.txt`: allow public pages, point to nothing secret.
- **Commit:** `feat(mcp): document five webmcp tools in llms.txt and add robots.txt`

### Decisions (HW2)
1. Slide 31 imports `@webmcp/runtime` and calls `navigator.modelContext` directly; the rules forbid that package and require the single adapter (`src/agent/webmcp.js`).
2. Slide 31's `GET /api/v2/reels/:id/telemetry` does not exist (rules: `llms.txt` lists only real endpoints); telemetry tools read client state.
3. "JSON/Zod inputSchema": Zod is not allowed (rules); JSON Schema + manual validation.
4. Ban-log data is fictional SAMPLE DATA without dates or claims about real people (rules section 10); no "Sept 23, 2026" timeline is stated.
5. (HW2-2) `verifiedData` must also **equal** the loaded reel's telemetry and the `compareBanTimeline` verdict, otherwise the tool refuses before consent:
   an agent (or text injected into it) cannot stage invented evidence. `AppealDraftPanel` lives in a persistent `aria-live="polite"` wrapper.

---

## HW3 Multi-Room Chat and Deploy

Source: slide "Homework 3" + slide 32. Rules: sections 3, 7, 10 (HW3), 11, 12. Extends the Ex 2.1 / 2.2 chat. 4 feature commits (section 13).

### HW3-1 Auth guard: verified 401 contract and expired-session UX
- `server/middleware/verifyFirebaseToken.test.js` (Vitest, `getAdminAuth` mocked): no header / non-`Bearer` / empty token -> 401 `Missing token`;
  `verifyIdToken` rejects -> 401 `Unauthorized`; success -> `req.user` set and `next()` called; no MongoDB write is reachable on 401.
- `ChatPanel`: a 401 from `POST /api/chat` shows "Your session expired: sign in again" (`role="alert"`) instead of the raw error.
- **Commits:** `test(auth): add verifyFirebaseToken guard cases`, `feat(auth): ...`

### HW3-2 Two rooms, one shared WebSocket, scoped change stream
- `src/lib/rooms.js`: `ROOMS = [{ id: 'appeal-hub', label: 'Community Appeal Hub' }, { id: 'tactical-room', label: 'Hen Ho Nhung Khong Yeu' }]` (labels only).
- `src/lib/pusherClient.js`: `acquirePusher()` / `releasePusher()` around one shared `pusher-js` client; release defers `disconnect()` by one tick and a re-acquire
  cancels it, so room switches (and StrictMode remounts) keep **one** socket; the last release disconnects. Pure logic unit-tested with an injected fake constructor.
- `useRealtimeRoom(roomId)`: deps `[roomId, dispatch]`; subscribe `room-<roomId>`; cleanup `channel.unbind_all()`, `pusher.unsubscribe(...)`, `releasePusher()`.
- Room switcher: `<button aria-pressed>` per room dispatching `SET_ROOM` (clears messages).
- `server/changeStream.js`: the single stream's `$match` adds `'fullDocument.roomId': { $in: ROOM_IDS }` ("scoped change stream", no per-client streams).
- **Commits:** `test(realtime): add shared pusher client lifecycle cases`, `feat(realtime): ...`

### HW3-3 Adaptive drawer and WCAG 2.2 AA
- `src/components/ChatWorkspace.jsx` + `src/styles/ChatWorkspace.css`: `container-type: inline-size; container-name: chat-workspace`; >= 600px rooms | chat in two columns;
  below 600px the room list is a drawer opened by `<button aria-expanded aria-controls="chat-rooms">` (state on the **button**); 44px targets; bubble colors via tokens (>= 4.5:1, both themes).
- Lighthouse Accessibility >= 95 on the production build (target 100), zero console errors.
- **Commit:** `feat(chat): ...`

### HW3-4 Deploy and docs
- API on **Render** (Web Service, root `server/`, long-running Node for the change stream); `app.set('trust proxy', 1)` so `req.ip` (voterHash) is the client IP;
  `npm start` runs `node server.js` (env vars from the Render dashboard; `dev` keeps `--env-file=.env`).
- Client on **Vercel** (Vite, repo root), `VITE_API_URL` = Render URL. `CLIENT_ORIGIN` = Vercel URL; Firebase Authorized domains + Atlas Network Access updated.
- README: deploy steps, live URLs, public-channel note. Final checkpoint greps; WS count re-checked on the deployed build.
- **Commit:** `feat(deploy): ...` / `docs(deploy): ...`

### Decisions (HW3)
1. Rules section 7 requires one WebSocket "across room switches": the shared, reference-counted client replaces `new Pusher` per room (cleanup still unbinds,
   unsubscribes and disconnects when the last user leaves).
2. Slide 32 sets `aria-expanded` on `.chat-drawer` (the panel) and hex colors in component CSS: both are on the rules' watchlist; the button carries
   `aria-expanded`/`aria-controls`, the panel visibility follows component state, colors are tokens.
3. Room "Hen Ho Nhung Khong Yeu" is a label only; no statements about real people are written anywhere (rules section 10).
4. Hosting chosen by the developer: Render (API) + Vercel (client).

**HW3-3 result:** Lighthouse 12 on the production build (API up, reels loaded): mobile Accessibility 100 / Best Practices 100, desktop 100 / 100.
Headless Chrome check: 375px shows the "Rooms" toggle with the room list hidden until `aria-expanded="true"`; 1280px shows the sidebar and no toggle;
6 room switches on one page load created no extra WebSocket (one per load); zero console errors.
