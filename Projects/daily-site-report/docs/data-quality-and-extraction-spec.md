# Data Quality Report (D2) & Extraction Spec (D3)

**Project:** Daily Site Report Generator — Riverside Tower (14-storey mixed-use building)  
**Report Date:** `2026-12-09`  
**Source Files:** `public/data/messages.csv`, `transcripts.csv`, `photos.csv`, `attendance.csv`, `schedule.csv`, `report_template.csv`

---

## 1. Input Audit Summary (T2)

Running `auditInputs(data, "2026-12-09")` against the 6 datasets flagged the following data quality issues before extraction:

| ID / Source | Dataset | Issue Found | Handling Rule (`D-007`, `D-013`, `D-014`) |
|---|---|---|---|
| `M005` | `messages.csv` | Exact duplicate of `M001` (`Concrete supv`: `"L3 rebar fixing done. slab pour tmrw if rain ok. 22 men today"`) | Deduplicate (`M005` excluded from extraction) and flag `"duplicate"` in Data Quality Audit |
| `M001` vs `attendance.csv` | `messages.csv` / `attendance.csv` | Message reports `22 men`, gate log records `Concrete: 19` | Use gate count (`19`) as primary (`D-002`), show both counts internally, flag conflict & raise follow-up question |
| `M002` | `messages.csv` | `"conduit L1 400m delivered but 40 short, called supplier"` — unit of `40` missing (40m vs 40 pieces unclear) | Do not guess unit; mark `"ambiguous"` and generate Open Question (`D-014`) |
| `M004` | `messages.csv` | `"Ramesh got hurt?? someone said L3 edge, not sure"` — unverified injury rumour containing worker PII | Escalate verbatim internally (`status: "unverified"`), require Safety sign-off, redact worker name for Client (`D-003`) |
| `T001` | `transcripts.csv` | `"harness on the L3 edge was not tied for one worker, I told him to fix it, nobody hurt"` | Escalate verbatim as `"near_miss"`, never soften wording, require named Safety Officer acknowledgement |
| `T002` | `transcripts.csv` | `"kal pour hoga agar baarish nahi hui, crew ready hai"` (mixed Hindi-English, **E1**) | Classify as `planned` tomorrow (weather-dependent), NOT completed today; preserve original Hinglish verbatim |
| `P102` | `photos.csv` | Blank `caption` and blank `location_tag` (`MEP supv`) | Keep unlinked from progress (`"missing_metadata"`), add follow-up question |
| `P103` | `photos.csv` | Dated `2026-12-08` (`Cladding supv`, `L2 facade area`) — yesterday's photo | Quarantine as `"outdated"` (`2026-12-08 !== 2026-12-09`); do not link to today's report |
| `Plumbing` / `A120` | `attendance.csv` / `schedule.csv` | `8` workers at gate and `Riser installation L2` scheduled, but zero messages/transcripts/photos | Flag in `silentGaps` and auto-generate follow-up question |

---

## 2. Extraction Specification & Schema (T3, T4)

### Pipeline Stages
1. **`auditInputs(data, reportDate)` (`src/utils/auditInputs.js`):**
   - Deduplicates exact `(sender, text)` matches.
   - Quarantines photos missing `caption` / `location_tag` or with `date_taken !== reportDate`.
   - Detects scheduled trades with zero updates (`silentGaps`).
2. **`extractByRules(data, reportDate)` (`src/utils/ruleExtractor.js`):**
   - **Progress vs Planned (`extractProgressAndPlanned`):** Splits sentences; `"done"`/`"completed"` → `progress` (linked to matching `validPhotos` by sender); `"tmrw"`/`"tomorrow"` and Hinglish `"kal ... pour/hoga"` (`E1`) → `planned`.
   - **Labour & Conflicts (`extractLabourAndConflicts`):** Matches `attendance` trades against `\b(\d+)\s*(men|guys|workers)\b` in clean messages; flags mismatches without averaging.
   - **Delays & Materials (`extractDelaysAndMaterials`):** Flags `"no work"`/`"idle"` as `delays` and `"short"` shortfalls as `"ambiguous"` materials.
   - **Safety (`extractSafetyItems`):** Matches safety keywords (`hurt`, `injury`, `harness`, `not tied`, `unsafe`, `accident`), keeps exact `verbatim` internally, and builds PII-redacted `redactedText` for Client publishing.
   - **Open Questions (`buildOpenQuestions`):** Generates actionable follow-ups for conflicts, ambiguous shortfalls, unverified safety rumours, silent gaps, and quarantined photos.
   - **Schedule Comparison (`compareSchedule`, `E3`):** Maps each `schedule.csv` activity to `Completed`, `Delayed`, `In progress (material shortfall)`, `No update (silent gap)`, or `Unverified`.
3. **Mock-LLM Benchmark (`src/utils/mockLlmExtractor.js` & `evaluateExtraction.js`):**
   - Simulates async LLM extraction to demonstrate typical failure modes (missing `22 vs 19` conflict, guessing `"40m short"`, softening `M004` + keeping PII, skipping `T002` Hinglish) and scores `9/9 (100%)` for Rules vs `2/9 (22%)` for Mock-LLM (`T7`).

### Ground Rules Enforced in Code
- Every extracted item retains `sources` IDs (`M001`, `P101`, `T001`, `attendance`, etc.).
- Planned work is strictly separated from completed work.
- No report can be written to `reports/published` until all `safety` items exist in `reports/safetySignoffs` and the Site Manager provides a summary note (`D-017`).
- Client output (`reports/published`) contains only `redactedText` for safety items — zero worker names.
