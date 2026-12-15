# PROJECT HANDOFF: Daily Site Report Generator (FDE Assessment)

**Last Updated:** 2026-12-11 09:42 (+05:30)

## 1. Learner Profile & Working Style (STRICT RULES)
- **Experience:** Intern; learned JavaScript + React in ~3.5 weeks. Knows React basics (Vite, components, props, `useState`, `useEffect`, controlled forms, React Router, CSS Modules, `fetch`).
- **Constraints:** Does NOT know backend, external APIs, or Tailwind yet. Has NO backend server, NO LLM API key, and NO separate backend database — only local CSV files in `public/data/`.
- **Strict Teaching & Collaboration Rules:**
  - **Learner writes all code themselves:** Do NOT write or scaffold multiple files ahead of the learner. Give clear requirements + exact file/location for **ONE small step at a time**, wait for them to write it, then review what they wrote.
  - **Language split:**
    - All **project deliverables** (`docs/decision-log.md`, code, comments, UI text) MUST be in **clean English**.
    - **Chat/coaching only** should be in **Hinglish** (Roman script) using simple **real-life comparisons**.
  - **Always explain BOTH "What" AND "Why":** Never just tell them what to write — explain *why* it is needed in the project so they understand the architecture and can modify anything if asked.
  - **Windows machine:** PowerShell / Windows line endings (`\r\n`). If creating a new Vite app, use `npm create vite@latest <name> -- --template react`.

## 2. Project Location & Current State
- **Folder:** `C:\Users\LWWP02\Desktop\Dipesh\Projects\daily-site-report` (Vite + React 19, clean starter state).
- **`package.json`:** Clean starter (`react`, `react-dom`, `vite`, `eslint`). **`sass` and `react-router-dom` are NOT installed yet** — learner will install them when starting coding.
- **`src/`:** Clean starter (`App.jsx`, `main.jsx`, `index.css`, `App.css`, `assets/`).
- **Data files (`public/data/` — verified):**
  - `messages.csv` (5 rows: `M001`–`M005`)
  - `transcripts.csv` (2 rows: `T001`–`T002`)
  - `photos.csv` (3 rows: `P101`–`P103`)
  - `attendance.csv` (5 trades: Concrete `19`, Steel `12`, Cladding `6`, MEP `15`, Plumbing `8`)
  - `schedule.csv` (5 planned activities: `A099`, `A110`, `A115`, `A120`)
  - `report_template.csv` (6 mandatory sections + 1 optional section)
- **Docs (`docs/`):**
  - `docs/decision-log.md`: Updated with **`D-001` through `D-005`** (timestamp `2026-12-11 09:27`, concise 9-column English Markdown table). Target is **minimum 18 entries** across all 7 mandatory areas, logged **progressively at the time each decision is made** (do not bulk-fake all 18 upfront).
  - `docs/decision-log.html`: Bordered dark-theme HTML table viewer that auto-fetches and parses `docs/decision-log.md` when opened via VS Code Live Server (`Go Live`), with an offline fallback. `decision-log.md` remains the single source of truth.

## 3. Agreed Scope & Architecture Decisions (`D-001` to `D-005` + User Additions)
- **Engagement:** Riverside Tower (14-storey mixed-use building), report date `2026-12-09`. Convert raw supervisor messages, voice-note transcripts, photo index, gate attendance, and daily schedule into a structured, evidence-linked Daily Site Report draft for human approval.
- **Styling Requirement (Added by Learner):** Use **proper SCSS (`sass`)** (variables, mixins, partials, `.module.scss`) and design a visually pleasing, polished UI — NOT plain CSS.
- **5 Authorization-Based Login Portals / RBAC (Added by Learner):**
  Client-side RBAC via `localStorage` session + React Router protected routes (logged in `D-005` as prototype UI/workflow boundary since there is no backend):
  1. **Site Supervisor (`/supervisor`)** — Field updates, photo/message inspection, follow-up replies.
  2. **Safety Officer (`/safety`)** — Unredacted safety escalations (`M004`, `T001`) & mandatory acknowledgement.
  3. **Project Planner (`/planner`)** — `schedule.csv` vs actual progress (E3), raw CSV audit, Rule vs Mock-LLM comparison, T7 metrics *(chosen specifically instead of QA/FDE Auditor)*.
  4. **Site Manager (`/manager`)** — Conflict resolution (`22 vs 19`), draft edits, final "Approve & Issue", runtime audit log.
  5. **Client Viewer (`/client`)** — Read-only access to the **Approved** and **PII-redacted** report (e.g., personal name `"Ramesh"` excluded per `D-003`).
- **No Backend / No API Key Strategy (`D-004`):**
  - Build an offline-first **100% pure JS rule-based baseline** first (T3).
  - Build a **simulated async Mock-LLM adapter** for the T3 LLM comparison (practicing `async/await`, schema validation, and catching intentional AI errors for AI-Usage Log D5).
  - Persist workflow state, edits, approvals, and append-only audit log in `localStorage`, plus printable/exportable output.
- **Core Tasks (T1–T8) & Seeded Issues to Catch:**
  - `M001` vs `M005`: duplicate message
  - `M001` `"22 men"` vs `attendance.csv` Concrete `19`: headcount conflict (`D-002`)
  - `M001` `"slab pour tmrw"` = planned, NOT completed
  - `M002` `"400m delivered but 40 short"` = ambiguous quantity, ask follow-up
  - `M003` Cladding `"6 guys idle"` = delay with cause (facade panels missing)
  - `M004` `"Ramesh got hurt??"` = unverified injury rumour + personal name privacy (`D-003`)
  - `T001` L3 edge harness not tied = informal safety near-miss (escalate verbatim, never soften, mandatory Safety Officer sign-off)
  - `T002` `"kal pour hoga agar baarish nahi hui..."` = Hinglish planned weather-dependent pour (`E1`)
  - `P102` = photo with blank caption/location (leave unlinked)
  - `P103` = taken `2026-12-08` (outdated date, do not count for `2026-12-09`)
  - Plumbing = `8` in `attendance.csv` + scheduled `A120`, zero messages/transcripts (flag silent gap + follow-up)
  - Shorthand normalization (`tmrw`, `L3`, `guys`, `men`)
- **Extension Tasks (choose 2):** Recommended **`E1`** (Mixed Hindi-English handling, `T002`) + **`E3`** (Progress vs programme, `schedule.csv` — fits Project Planner portal), or **`E2`** (Photo-to-activity matching).

## 4. Exact Next Step to Resume
1. **Confirm `docs/decision-log.md` readiness (`D-001`–`D-005` + optional `D-006`):**
   - Verify the learner is happy with `D-001`–`D-005` and optionally help them decide & log `D-006` (which 2 Extension Tasks to implement, e.g., `E1` + `E3`) in `docs/decision-log.md`.
2. **Step 2 (First Coding Step — Learner writes code themselves!):**
   - Have learner install `sass` and `react-router-dom` (`npm install -D sass` and `npm install react-router-dom`).
   - Guide learner to write `src/utils/csvParser.js` (`parseCSVLine` with `inQuotes` state for quoted commas like `M002`, and `parseCSV` handling `/\r?\n/` and trailing blank columns like `P102`), explaining *What* & *Why* in Hinglish, then review their code.
3. **Step 3+ (Subsequent single steps, one at a time):**
   - SCSS design system (`_variables.scss`, `_mixins.scss`, `global.scss`) -> 6-CSV loader (`fetch` + `useEffect`) -> 5-role Auth Context & Login Portal -> Rule-based Extraction Engine -> Role-specific Portal workflows & Mock-LLM comparison -> T7 metrics & T8 approval/audit log -> Log new decisions `D-007`..`D-018+` in `docs/decision-log.md` as each rule is built.
