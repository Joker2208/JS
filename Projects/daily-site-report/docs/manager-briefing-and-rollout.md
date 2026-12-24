# Site Manager Briefing, Rollout Plan & Change Request (D9–D11)

## 1. One-Page Site Manager Briefing Note (D9)

- **Problem Solved:** Daily updates from Riverside Tower currently arrive as fragmented WhatsApp-style texts, mixed Hindi-English voice notes, partial photo logs, and separate gate attendance sheets. Manual compilation risks mixing planned work with completed work, hiding silent trades, or leaking unverified worker injury rumours to clients.
- **What the Prototype Delivers:**
  - **Source-Linked Drafts:** Every bullet links back to source IDs (`M001`, `P101`, `T001`, `attendance`), with duplicates (`M005`), blank photos (`P102`), and yesterday's photos (`P103`) quarantined in an audit list.
  - **Honest Conflict & Gap Flags:** Flags `M001` (`22 men`) vs gate log (`19`) without averaging, catches `Plumbing` (`A120`, 8 at gate, zero updates), and tags `"40 short"` (`M002`) as ambiguous instead of guessing units.
  - **Safety Escalation & Privacy Split:** Escalates `T001` and `M004` verbatim to `/safety`, blocks report issuance until Safety Officer signs off, and strips worker names (`"Ramesh"`) before publishing to `/client`.
  - **Rule vs AI Transparency (`E1`, `E3`):** Handles Hinglish planned pour (`T002`), compares progress vs `schedule.csv`, and lets the Planner benchmark Rules (`9/9`) against a simulated LLM (`2/9`).

---

## 2. One-Page Rollout Plan (D10)

| Phase | Goal | Key Actions & Success Check |
|---|---|---|
| **Week 1 — Pilot (1 Site, Parallel Run)** | Validate accuracy alongside current manual reporting on Riverside Tower | Onboard 1 Supervisor, 1 Safety Officer, 1 Planner, 1 Site Manager; verify 100% of safety items acknowledged before issue and compare daily draft vs manual report |
| **Week 2 — Feedback & Input Discipline** | Reduce silent gaps and photo metadata errors | Enforce mandatory photo caption/location tags (`P102` fix), standardize unit entry (`m` vs `pcs` for `M002`), and review Manager audit log timestamps |
| **Weeks 3–4 — Controlled Expansion** | Extend to 2–3 active sites with full RBAC & print workflow | Provision site-scoped Firebase accounts, train site teams on Hinglish/English voice note clarity, and review client PDF feedback |

---

## 3. Change-Request Response: Firebase Auth & Realtime Database (D11)

- **Change Requested:** Replace the initial offline `localStorage` login and static CSV fetch (`D-004`, `D-005`) with real **Firebase Authentication** (Email/Password) and **Firebase Realtime Database** for live persistence, role separation, and audit logging.
- **How It Was Integrated Cleanly:**
  - Kept `csvParser.js` and `loadAllData.js` as the clean seeding source (`siteData/` in Firebase) so original CSV datasets stay untouched (`D-015`).
  - Stored user roles under `users/{uid}/role` and enforced access in **both** the React `ProtectedRoute` (`Option B` Access Denied screen) and **Firebase Database Security Rules** (`client` cannot read `siteData`; only `manager` can write `reports/published`; `auditLog/$entryId` is strictly append-only).
  - Kept secrets out of Git using `.env` (with `.env.example` template) and configured `vercel.json` for SPA routing on Vercel.
