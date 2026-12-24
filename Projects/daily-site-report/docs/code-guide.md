# Code Guide (Quick Reference)

A short plain-English guide to what the brain files do and which variables/keys they return, so you can read and use them easily in your React pages.

---

## 1. `src/utils/auditInputs.js`

**Purpose:** Cleans raw `data` (`messages`, `photos`, `transcripts`, `attendance`, `schedule`) before building any report, so duplicates and bad photos do not sneak into today's report.

**Inputs:**
- `data`: Object from `DataContext` containing the 6 datasets.
- `reportDate`: Report date string (defaults to `"2026-12-09"`).

**Output (4 arrays returned at line 75):**
- `uniqueMessages` — Clean messages with duplicates removed.
- `validPhotos` — Only today's photos that have both caption and location.
- `issues` — Flagged data problems (`{ id, type, reason }`).
- `silentGaps` — Scheduled trades that sent zero updates (`{ trade, activity_id, planned_activity, gate_count }`).

### Part-by-Part Breakdown

| Lines | What this part does | Key variables used |
|---|---|---|
| `1–9` | Creates the 4 empty output arrays (`uniqueMessages`, `validPhotos`, `issues`, `silentGaps`). If `data` is missing, returns them empty right away so nothing crashes. | `data`, `reportDate` |
| `11–26` | **Duplicate Messages Check:** Uses `seen` (a `Set`) to remember every `sender\|text` in lowercase. If `seen.has(key)` is true (`M005`), pushes `{ id, type: "duplicate", reason }` into `issues`. Otherwise adds `key` to `seen` and keeps `msg` in `uniqueMessages`. | `seen`, `msg`, `key` |
| `28–48` | **Photos Check:** Checks every `photo` in `data.photos`. If `hasCaption` or `hasLocation` is false (`P102`), pushes `"missing_metadata"` to `issues`. Else if `photo.date_taken !== reportDate` (`P103`), pushes `"outdated"` to `issues`. Only clean photos go into `validPhotos`. | `photo`, `hasCaption`, `hasLocation` |
| `50–73` | **Silent Gaps Check:** Collects all lowercase `sender` names from `uniqueMessages`, `transcripts`, and `validPhotos` into `senders`. Loops through `data.schedule`; if no sender includes a row's `trade` (`hasUpdate === false`, e.g. `Plumbing`), looks up `attRow` in `data.attendance` and pushes `{ trade, activity_id, planned_activity, gate_count }` into `silentGaps`. | `senders`, `item`, `trade`, `hasUpdate`, `attRow` |

---

## 2. `src/utils/ruleExtractor.js` — Output Keys Cheat Sheet

`extractByRules(data)` calls `auditInputs(data)` first and returns one `report` object with these keys:

| Key on `report` | What it holds | Fields inside each item |
|---|---|---|
| `progress` | Completed work today (`M001`) | `sender`, `text`, `status`, `sources` |
| `planned` | Planned for tomorrow (`M001`, Hinglish `T002`) | `sender`, `text`, `status`, `sources`, `verbatim?`, `language?` |
| `labour` | Headcount per trade (gate vs message) | `trade`, `gateCount`, `reportedCount`, `hasConflict`, `sources` |
| `conflicts` | Gate vs supervisor count mismatches (`22` vs `19`) | `id`, `type`, `trade`, `gateCount`, `reportedCount`, `sources`, `note` |
| `delays` | Work stoppages / idle crew (`M003`) | `sender`, `text`, `cause`, `sources` |
| `materials` | Deliveries & shortfalls (`M002` marked `"ambiguous"`) | `sender`, `text`, `status`, `note`, `sources` |
| `safety` | Verbatim hazards (`M004`, `T001`) + client-safe text | `id`, `sender`, `severity`, `status`, `verbatim`, `redactedText`, `hasPII`, `sources` |
| `openQuestions` | Auto-generated follow-up questions | `question`, `sources` |
| `scheduleComparison` | **E3:** Schedule vs actual status (5 rows) | `date`, `trade`, `planned_activity`, `activity_id`, `actualStatus`, `evidence` |
| `issues` | Passed through from `auditInputs` | `id`, `type`, `reason` |
| `silentGaps` | Passed through from `auditInputs` | `trade`, `activity_id`, `planned_activity`, `gate_count` |

---

## 3. `src/utils/mockLlmExtractor.js` & `src/utils/evaluateExtraction.js`

- **`extractByMockLlm(data)`** (async, ~450ms simulated delay): Mimics an LLM extractor and intentionally makes realistic AI mistakes (misses `22 vs 19` conflict, guesses `"40m short"`, softens `M004`, skips Hinglish `T002`) returned in `aiMistakes`.
- **`evaluateExtraction(ruleReport, llmReport)`**: Scores both pipelines across 7 ground-truth checks and returns `{ totalChecks, ruleScore, llmScore, rulePercent, llmPercent, checks }`.

