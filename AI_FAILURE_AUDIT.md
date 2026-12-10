# AI Failure Audit

Format: `[EX/HW name] Failure #NN -> Prompt -> AI code -> Bug -> Root cause -> Detection (DevTools/diff proof) -> Fix + commit`.
Only verified, real defects are logged here: each one was reproduced (terminal output, DevTools, a failing test or a production request)
before it was fixed. Prompts are quoted as the developer wrote them (Vietnamese); the full prompt log is in
`2026-11-30-log-prompt-AI-for-Lab5-EX.md`.

| # | Task | Defect | Detected by | Fix commit |
|---|---|---|---|---|
| 01 | Ex 1.2 | Stress script crashed with an opaque stack trace when the API was down | Developer running `npm run stress` | `efeb385` |
| 02 | HW1-1 | Seeded reels came back in the wrong order from `GET /api/v2/reels` | curl smoke test | `08aa564` |
| 03 | HW1-3 | Missing favicon produced a console 404 (rules: zero console errors) | Lighthouse Best Practices | `0c5216c` |
| 04 | HW2-2 | WebMCP tool errors reached the agent as a generic "Tool execution failed" | Model Context Tool Inspector | `5625ea3`, `b570458` |
| 05 | HW3-1 | Bearer guard mis-handled an empty token and a lowercase `bearer` scheme | Tests written first | `5a73080`, `1c12549` |
| 06 | HW3-4 | Every valid token got 401 on Render; the middleware hid the reason | Production request with a real token | `72f8da0`, `db86d67` |

---

## [Ex 1.2] Failure #01: stress script crashed when the API was not running

- **Prompt:** "đồng ý hết, commit rồi code EX12-1 đi." (task EX12-1: concurrent endorse stress test)
- **AI code** (`server/scripts/stress-endorse.js`, first version):
  ```js
  const responses = await Promise.all(
    Array.from({ length: n }, () => fetch(url, { method: 'PATCH' })),
  );
  ```
- **Bug:** with the API stopped, one refused connection rejected the whole `Promise.all`. The script died with
  `TypeError: fetch failed` and a 30-line `AggregateError [ECONNREFUSED]` stack instead of a report.
- **Root cause:** network failures were not handled per request, and the "API not running" case was never considered.
  The AI had tested only with its own server already running.
- **Detection:** the developer ran `npm run stress` in a second terminal and sent the screenshot of the stack trace (`::1:3000` and `127.0.0.1:3000` refused).
- **Fix + commit:** every request now resolves to `null` on a network error (`fetch(...).catch(() => null)`). If all fail, the script throws one line:
  `API not reachable at http://localhost:3000: start it first with npm run dev`. Verified by running it with the API down.
  Commit `efeb385 feat(api): evidence reel model with atomic $inc endorse endpoint and stress test` (fixed before that commit was made).

## [HW1] Failure #02: seeded reels returned in the wrong order

- **Prompt:** HW1 slides + "làm theo ý bạn" (HW1-1: `GET /api/v2/reels` sorted by `createdAt` desc).
- **AI code:** `server/seed.js` used `EvidenceReel.insertMany(REELS)`. The route sorted with `.sort({ createdAt: -1, _id: 1 })`.
- **Bug:** the API listed `reel 02, 03, ..., 08, 01`: reel 01, the first sample, came last.
- **Root cause:** `insertMany` stamped almost the same `createdAt` on all documents. The first one was 1 ms older, the rest tied.
  The AI assumed insertion order would give distinct, increasing timestamps.
- **Detection:** curl smoke test against the local API printed the titles in that order.
- **Fix + commit:** the seed now sets an explicit `createdAt`, one second apart and newest first, so `createdAt desc` lists reel 01 first.
  Re-checked with curl (`01 .. 08`). Commit `08aa564 feat(reels): server-backed reels with telemetry hud and derived filters`.

## [HW1] Failure #03: console 404 for `/favicon.ico`

- **Prompt:** HW1-3 "a11y polish" (rules: Lighthouse Accessibility >= 95, zero console warnings).
- **AI code:** the Ex 0.1 scaffold `index.html` had no `<link rel="icon">` and `public/` had no icon.
- **Bug:** every page load logged `Failed to load resource: the server responded with a status of 404 (Not Found)`.
- **Root cause:** the scaffold was written by hand to avoid Vite boilerplate, and the favicon Vite normally provides was dropped with it.
- **Detection:** Lighthouse 12 on the production build. Accessibility was already 100, but Best Practices failed
  `errors-in-console`. `curl -H "Accept: image/*" /favicon.ico` then returned 404.
- **Fix + commit:** added `public/favicon.svg` + `<link rel="icon" type="image/svg+xml">`. Re-run: Accessibility 100, Best Practices 100.
  Commit `0c5216c fix(shell): add favicon to remove console 404 found by lighthouse`.

## [HW2] Failure #04: tool errors hidden from the agent

- **Prompt:** "làm tiếp HW2-2 đi" (consent-gated `draftCommunityAppeal`); originally the Ex 3.1 adapter, commit `b3883ae`.
- **AI code** (`src/agent/webmcp.js`):
  ```js
  execute: async (input, client) => toToolResult(await tool.execute(input ?? {}, client)),
  ```
- **Bug:** when a tool rejected input ("verifiedData does not match…") or the user clicked Deny ("Action canceled by user"),
  the error escaped to the runtime. The agent only saw `"Tool execution failed."` and could not correct its call.
- **Root cause:** the adapter followed "tools throw on invalid input" (rules) but never translated the throw into the MCP result shape.
  MCP reports tool failures as `{ isError: true, content: [...] }`.
- **Detection:** the developer ran `draftCommunityAppeal` in the Model Context Tool Inspector with the prefilled example arguments
  and got only `"Tool execution failed."` (screenshot).
- **Fix + commit:** a failing test first (`5625ea3 test(mcp): expect tool errors as isError content`). Then `runTool()` wraps every tool
  and returns `{ isError: true, content: [{ type: 'text', text: err.message }] }`
  (`b570458 fix(mcp): return tool errors as isError content instead of throwing`). Re-checked in the Inspector:
  the rejection now shows `Invalid input: verifiedData does not match the reel telemetry…`, and Deny shows `Action canceled by user`.

## [HW3] Failure #05: Bearer guard edge cases

- **Prompt:** "làm tiếp HW3-1 đi" (auth guard); the guard was first written in Ex 2.2, commit `22d8195`.
- **AI code** (`server/middleware/verifyFirebaseToken.js`, Ex 2.2):
  ```js
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  req.user = await getAdminAuth().verifyIdToken(header.slice('Bearer '.length));
  ```
- **Bug:**
  1. `Authorization: Bearer ` with an empty token was sent to Firebase and answered `Unauthorized` instead of `Missing token`.
  2. `bearer abc` was refused, although the scheme is case-insensitive (RFC 7235).
- **Root cause:** string prefix matching instead of parsing the header. Slide 32's `split('Bearer ')[1]` has the same flaw.
- **Detection:** tests written before touching the code (`5a73080 test(auth): …`). 3 of 11 guard cases failed:
  `"Bearer "`, `"Bearer    "` and the lowercase scheme.
- **Fix + commit:** one regex `^Bearer\s+(\S+)\s*$` (flag `i`). Live check with 5 headers on `POST /api/chat`: all 401s carry the right message.
  Commit `1c12549 feat(auth): harden bearer guard and show sign-in-again on expired sessions`.

## [HW3] Failure #06: every token rejected on Render, reason swallowed

- **Prompt:** "xong 5a và 5b rồi, kiểm tra đi" (HW3-4 deploy verification).
- **AI code:**
  ```js
  // server/lib/firebaseAdmin.js
  privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  // server/middleware/verifyFirebaseToken.js
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  ```
- **Bug:** a valid Firebase ID token was accepted locally (201) but rejected on Render (`401 {"error":"Unauthorized"}`).
  Signed-in users could not chat or endorse on the live site, and Render's logs showed nothing.
- **Root cause:**
  1. `node --env-file` strips the quotes around `FIREBASE_PRIVATE_KEY`, but Render's "Add from .env" kept them, so the PEM was invalid.
     The AI assumed every env source behaves like `--env-file`.
  2. The middleware swallowed the error, and Firebase Admin was only initialized lazily on the first request,
     so a configuration error looked like an authentication failure.
- **Detection:** a production request with a real ID token (custom-token sign-in, test user deleted afterwards).
  It returned 401 against Render and 201 against the same code running locally.
- **Fix + commit:** failing tests first (`72f8da0 test(deploy): add firebase private key normalization cases`). Then (`db86d67 fix(deploy): …`):
  - `normalizePrivateKey()` unwraps surrounding quotes and expands `\n`.
  - `getAdminAuth()` is called at boot, so a bad key stops the API with a clear error.
  - The middleware logs the rejection code (never the token).

  Re-checked after the Render redeploy: the same request returned 201, and the change stream delivered exactly one Pusher event.
