# AI Usage Log (D5)

> Honest log of significant AI assistance across the Daily Site Report Generator project, what I verified myself, and real AI errors caught during the build.

| Date | Area / File | What AI helped with | What I wrote / verified myself | Review / Verification |
|---|---|---|---|---|
| 2026-12-11 | `src/utils/csvParser.js` | Provided initial CSV line-splitting logic (`inQuotes` handling) when I asked for code | Reviewed how quoted commas and `\r\n` splitting work; tested against `messages.csv` (5 rows) in browser console | Verified 5 parsed message objects |
| 2026-12-11 | `src/styles/_variables.scss`, `_mixins.scss`, `global.scss` | Drafted initial colour, spacing, mixin, and print-override SCSS files | Picked the construction grey + orange theme (`D-008`) and verified styles in browser | Verified via `vite build` |
| 2026-12-11 | Firebase Setup & `AuthContext.jsx` / `DataContext.jsx` | Guided Firebase Console setup, DB seeding, security rules, and caught ESLint `set-state-in-effect` placement | Created Firebase project & 5 role accounts myself; wrote `AuthContext.jsx` and `DataContext.jsx` step-by-step | Verified live login, role read, and `siteData` fetch |
| 2026-12-14 | `src/pages/LoginPage.module.scss`, `PortalLayout.module.scss`, `src/styles/portal.module.scss`, `LoadingCones.jsx` | Built CSS Modules, SVG construction cones, and hopping cone loader animation | Wrote `LoginPage.jsx`, `ProtectedRoute.jsx`, `PortalLayout.jsx` structure, and `SupervisorPage.jsx` base myself | Checked layout & responsive styling live in browser |
| 2026-12-14 | `src/App.jsx` & `src/context/DataContext.jsx` | Added `fallbackElement` (`if/else`) in `App.jsx` and `reports/liveUpdates` merge in `DataContext.jsx` | Wrote all 5 `<ProtectedRoute>` routes in `App.jsx` and `reloadKey` / `refreshData` in `DataContext.jsx` | Tested cross-role `"Access Denied"` and live updates |
| 2026-12-14 | `src/utils/auditInputs.js` | Completed duplicate-message, photo-quarantine, and silent-gap loops after I wrote the function signature and `!data` guard | Reviewed logic with `docs/code-guide.md` and verified output against all 6 CSVs | Tested via Node script (`M005`, `P102`, `P103`, `Plumbing`) |
| 2026-12-14 | `src/utils/ruleExtractor.js` | Completed Hinglish (`E1`), labour conflicts, delays/materials, safety redaction, open questions, and schedule comparison (`E3`) helpers | Wrote initial `progress` / `planned` loop myself and walked through all 6 helper blocks | Tested via Node script on real CSVs (`vite build` passed) |
| 2026-12-15 | `src/pages/SafetyPage.jsx`, `ClientPage.jsx`, `ManagerPage.jsx`, `PlannerPage.jsx` | Fixed JSX syntax bugs when asked and completed the `ClientPage`, `ManagerPage` approval payload, and `PlannerPage` comparison cards | Wrote `SafetyPage.jsx` (`useEffect` + `handleAcknowledge`), `PlannerPage.jsx` sections 1–3 + `handleRunComparison`, `ManagerPage.jsx` `useEffect`, and `ClientPage.jsx` `useEffect` | Tested full end-to-end flow: Supervisor → Safety → Manager → Client + Vercel deploy |
| 2026-12-15 | `src/utils/mockLlmExtractor.js`, `evaluateExtraction.js` | Built simulated async LLM extractor and 9-point comparison scorer (`Rule Engine: 9/9` vs `Fake AI: 2/9`) | Chose Option B (`D-018`) and tested `"Run AI Comparison"` in `/planner` | Verified dynamic scores & AI mistakes list |
| 2026-12-15 | `vercel.json`, `.env.example`, `jsconfig.json`, `docs/*.md` | Added Vercel SPA rewrite, env template, VS Code JS config, and helped draft documentation | Configured Vercel environment variables and Firebase authorized domains myself | Live Vercel build & login verified |

---

## Documented AI Errors Caught During Development

1. **Duplicate loop insertion inside early-return guard (`src/utils/auditInputs.js`, 2026-12-14):**
   - **What happened:** When editing `auditInputs.js` to add the photo quarantine loop (and again for the silent-gaps loop), the AI matched `return { uniqueMessages, validPhotos, issues, silentGaps };` without enough surrounding lines, so it accidentally inserted the loops *inside* `if (!data)` as well as at the bottom of the function.
   - **Impact if uncaught:** Passing `null` data would have crashed trying to read `data.photos` inside the guard meant to protect against `null`.
   - **How it was caught & fixed:** Reading the file right after the edit tool reported `"Made 2 replacements"`, then rewriting `auditInputs.js` cleanly with only one loop at the bottom and verifying with a Node test.

2. **Replacing all 3 empty `<section>` placeholders at once (`src/pages/PlannerPage.jsx`, 2026-12-15):**
   - **What happened:** When filling only Section 1 (`Data Quality Issues`) into `PlannerPage.jsx`, the AI targeted `<section className={styles.card}></section>`, which matched all 3 empty sections and pasted `Data Quality Issues` three times.
   - **How it was caught & fixed:** Spotted `"Made 3 replacements"` immediately, read `PlannerPage.jsx`, and reverted Sections 2 and 3 back to empty placeholders so I could write them properly.

3. **Missing `.js` extension in ESM import (`src/utils/ruleExtractor.js`, 2026-12-14):**
   - **What happened:** Importing `"./auditInputs"` without `.js` worked in Vite bundler but failed with `ERR_MODULE_NOT_FOUND` when running standalone Node ESM verification tests.
   - **How it was caught & fixed:** Caught during Node CLI testing of `extractByRules(data)` and fixed to `"./auditInputs.js"`.
