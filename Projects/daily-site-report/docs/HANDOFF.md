# PROJECT HANDOFF: Daily Site Report Generator (FDE Assessment)

**Last Updated:** 2026-12-15 13:38 (+05:30)  
**Status:** Feature-complete & Vercel-ready (`npm run build` passing)

---

## 1. Learner Profile & Coaching Rules (For Future Sessions)
- **Learner:** Dipesh (Intern; Python ~3 months, JS/React ~3.5 weeks).
- **Language Split:**
  - Chat & coaching: **Hinglish** (Roman script), plain real-life analogies, short messages.
  - All project files, code, comments, UI text, and docs: **clean English**.
- **Strict Teaching Rules:**
  1. **One tiny step at a time.** Never bundle multiple files or complex concepts in one message.
  2. **No code lines in hints** unless the learner explicitly asks (`"show an example"` / `"do it for me"`). Explain **what** to do and **why** it is needed conceptually.
  3. **Decisions belong to the learner:** Flag every decision point (`"Yahan decision lena hai"`), give options + comparisons, recommend only if asked, and update `docs/decision-log.md` in natural first-person English (`"I chose..."`).
  4. **Never assume or guess:** Always read current files before reviewing or editing.

---

## 2. Project Location, Stack & Deployment
- **Folder:** `C:\Users\LWWP02\Desktop\Dipesh\Projects\daily-site-report`
- **Stack:** Vite + React 19, `react-router-dom` v7, `sass` (SCSS Modules + partials), Firebase (`Auth` + `Realtime Database`), deployed via GitHub → Vercel.
- **Deployment Files:**
  - `vercel.json` — SPA rewrite (`/(.*) -> /index.html`) so portal refreshes do not 404.
  - `.env` (git-ignored) + `.env.example` — 7 `VITE_FIREBASE_*` keys configured in Vercel Project Environment Variables.
  - `jsconfig.json` — VS Code JSX auto-import indexing.
  - Live Vercel Domain: `daily-site-report-two.vercel.app` (added to Firebase Auth Authorized Domains).

---

## 3. Architecture & Implemented Files (`src/`)

### Firebase & Contexts
- `src/firebase.js` — Initializes Firebase app, exports `auth` and `db` from `VITE_FIREBASE_*` env vars.
- `src/context/AuthContext.jsx` — Listens to `onAuthStateChanged`, reads `users/{uid}/role` from Realtime DB, exposes `{ user, loading, login, logout, role }`.
- `src/context/DataContext.jsx` — Fetches `siteData` + merges `reports/liveUpdates` (for non-client roles per `D-015`), exposes `{ data, loading, error, refreshData }`.

### Routing, Layout & Styles
- `src/App.jsx` — Routes `/login` and 5 protected portals (`/supervisor`, `/safety`, `/planner`, `/manager`, `/client`) plus `fallbackElement`.
- `src/components/ProtectedRoute.jsx` — Exports `USER_ROUTES` and 3-stage guard (`!user` → `/login`, `!myRole` → `"No Role Assigned"`, `role !== allowedRole` → Option B `"Access Denied"` screen with `"Go To My Role."` link per `D-011` & `D-012`).
- `src/components/PortalLayout.jsx` + `PortalLayout.module.scss` — Construction-themed dark/orange top navbar (`Daily Site Report`, cone icon, user email, role badge, `Sign Out`, `@media print` hide rule).
- `src/components/LoadingCones.jsx` + `LoadingCones.module.scss` — Centered hopping 3-cone loader used during auth and data loading.
- `src/styles/_variables.scss`, `_mixins.scss`, `global.scss`, `portal.module.scss` — Construction grey + orange (`#f57c00`) theme and shared card/list/form styles (`D-008`).

### Core Extraction & Evaluation Pipeline (`src/utils/`)
- `csvParser.js` & `loadAllData.js` — Original CSV parser (`""` for empty cells per `D-007`) and 6-dataset loader used as the Firebase `siteData` seed source.
- `auditInputs.js` — Deduplicates repeat messages (`M005`), quarantines blank (`P102`) and outdated (`P103`) photos (`D-013`), and detects silent trade gaps (`Plumbing` `A120`).
- `ruleExtractor.js` — Official primary pipeline (`D-018`): extracts `progress`, `planned` (including **E1** Hinglish `T002`), `labour` & `conflicts` (`22` vs gate `19`, `D-002`), `delays` (`M003`), `materials` (`M002` `"40 short"` marked `"ambiguous"`, `D-014`), verbatim `safety` (`M004`, `T001`) + PII-redacted `redactedText` (`D-003`), auto-generated `openQuestions`, and **E3** `scheduleComparison`.
- `mockLlmExtractor.js` & `evaluateExtraction.js` — Simulated async LLM extractor + 9-check evaluator (`Rule Engine: 9/9 (100%)` vs `Fake AI: 2/9 (22%)`) for T3/T7 benchmarking.

### 5 Role Portals (`src/pages/`)
- `LoginPage.jsx` + `LoginPage.module.scss` — Controlled Firebase sign-in form with cone badge and safety stripe.
- `SupervisorPage.jsx` — Dataset counts, `Progress Today`, `Planned Tomorrow` (including Hinglish verbatim), and live `"Add Site Update"` form pushing to `reports/liveUpdates` (`D-015`).
- `SafetyPage.jsx` — Verbatim safety observations (`M004`, `T001`) + `"Acknowledge & Sign Off"` button saving to `reports/safetySignoffs/{id}` and append-only `auditLog`.
- `PlannerPage.jsx` — `Data Quality Issues`, `Silent Trade Gaps`, `Schedule vs Actual (E3)`, and `"Run AI Comparison"` (`Rule Engine vs Fake AI`, `AI Mistakes Caught`, 9-check breakdown).
- `ManagerPage.jsx` — `Conflicts`, `Open Questions`, Safety Sign-off gate + Manager Note + `"Approve & Issue"` (`D-017` Option B) saving PII-redacted snapshot to `reports/published` + `auditLog`, and live `Audit Log` list.
- `ClientPage.jsx` — Online-only Firebase read from `reports/published` (`D-016` Option A), `"Pending Report Approval"` state before issue, 7 client-safe cards (zero worker names), and `"Print / Save PDF"` (`window.print()`).

---

## 4. Firebase Structure, Accounts & Security Rules
- **Demo Accounts (`Authentication`):**
  - `supervisor@site.demo` (`supervisor`)
  - `safety@site.demo` (`safety`)
  - `planner@site.demo` (`planner`)
  - `manager@site.demo` (`manager`)
  - `client@site.demo` (`client`)
- **Database Nodes & Rules:**
  - `users/$uid`: read own uid or `manager`; `.write: false`.
  - `siteData`: read `supervisor|safety|planner|manager` (not `client`); `.write: false`.
  - `reports/published`: read any authenticated role (including `client`); `.write` only `manager`.
  - `reports/$other` (`liveUpdates`, `safetySignoffs`): read/write `supervisor|safety|planner|manager`.
  - `auditLog/$entryId`: read `supervisor|safety|planner|manager`; `.write` strictly append-only (`!data.exists() && newData.exists()`).

---

## 5. Documentation Deliverables (`docs/`)
- `docs/decision-log.md` — **18 entries (`D-001`–`D-018`)** across all 7 mandatory areas, written in natural first-person English.
- `docs/ai-usage-log.md` — Transparent log of AI assistance across all modules + **3 real AI errors caught and fixed**.
- `docs/data-quality-and-extraction-spec.md` — Input audit findings (D2) + extraction pipeline spec (D3).
- `docs/clarifying-questions-and-samples.md` — 6 open clarifying questions (D8) + 3 workflow sample reports (D7).
- `docs/manager-briefing-and-rollout.md` — 1-page Site Manager briefing (D9), 4-week rollout plan (D10), and Firebase change-request response (D11).
- `docs/code-guide.md` — Plain-English cheat sheet for `auditInputs.js`, `ruleExtractor.js`, `mockLlmExtractor.js`, and `evaluateExtraction.js`.

---

## 6. Optional Quick Tasks Before Final Submission
1. **Final GitHub Push:** Commit & push latest `PlannerPage.jsx` + `docs/*.md` + `HANDOFF.md` in VS Code Source Control so Vercel updates automatically.
2. **Optional Demo Reset:** In Firebase Console → Realtime Database → `reports/`, delete `liveUpdates`, `safetySignoffs`, and `published` (and optionally `auditLog`) if you want a clean slate before a live walkthrough.
3. **Optional `README.md`:** Replace the default Vite `README.md` with a brief project summary and link to `docs/`.
