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
