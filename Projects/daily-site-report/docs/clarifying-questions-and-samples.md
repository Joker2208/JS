# Clarifying Questions (D8) & Sample Reports (D7)

## 1. Open Clarifying Questions for Site Team


1. **Concrete Headcount Conflict (`attendance`, `M001`):** Gate logged **19** Concrete workers while `M001` reported **22 men** — confirm actual headcount for payroll/progress records.
2. **Conduit Shortfall Ambiguity (`M002`):** MEP supervisor reported `"400m delivered but 40 short"` — clarify whether `40` means **40 meters** or **40 lengths/pieces**, and confirm the expected delivery date.
3. **Unverified Injury Rumour (`M004`):** Steel supervisor reported `"Ramesh got hurt?? someone said L3 edge, not sure"` — verify immediately whether any worker was injured and log incident status.
4. **Silent Trade Gap (`attendance`, `schedule` `A120`):** **8** Plumbing workers entered at the gate for `Riser installation L2`, with zero messages, transcripts, or photos — confirm what work was completed.
5. **Missing Photo Metadata (`P102`):** MEP supervisor uploaded photo `P102` with blank caption and blank location tag — provide location and description before linking to `A115`.
6. **Outdated Photo (`P103`):** Cladding photo `P103` is dated `2026-12-08` — confirm whether any current-day photo exists or if the area remained completely idle (`M003`).

---

## 2. Sample Reports (3 Workflow Stages)

### Sample A — Internal Draft (Pre-Approval, `ruleExtractor.js`)
- **Progress Today:** `L3 rebar fixing done` — `Concrete supv` `[M001, P101]`
- **Planned Tomorrow:**
  - `slab pour tmrw if rain ok` — `Concrete supv` `[M001]`
  - `Slab pour planned for tomorrow if no rain (crew ready)` *(Hinglish `T002`: "kal pour hoga agar baarish nahi hui, crew ready hai")* `[T002]`
- **Labour & Conflicts:** Concrete `19` (gate, primary) vs `22` (`M001`) — **Conflict flagged**; Steel `12`; Cladding `6` (matches `M003`); MEP `15`; Plumbing `8` (**Silent gap** `A120`)
- **Delays:** Cladding facade panels not delivered, no work today, `6` idle `[M003]`
- **Materials:** Conduit L1 `400m` delivered, `40 short` (`status: ambiguous`) `[M002]`
- **Safety (Verbatim Internal):**
  - `M004` (`unverified_injury`, `unverified`): `"Ramesh got hurt?? someone said L3 edge, not sure"`
  - `T001` (`near_miss`, `escalated`): `"harness on the L3 edge was not tied for one worker, I told him to fix it, nobody hurt"`

### Sample B — Safety Sign-Off + Manager Approval Gate (`/safety` → `/manager`)
- Safety Officer (`safety@site.demo`) acknowledges both `M004` and `T001` in `reports/safetySignoffs` (written to append-only `auditLog`).
- Site Manager (`manager@site.demo`) reviews conflicts (`22 vs 19`) and 6 open questions, enters Manager Summary Note (e.g., `"Concrete gate count 19 used; M002 unit follow-up and M004 check assigned; both safety items acknowledged."`), and clicks **Approve & Issue**.

### Sample C — Client-Facing Published Report (`/client`, `reports/published`)
- **Header:** Riverside Tower — `2026-12-09` | Approved by `manager@site.demo` | Print / Save PDF ready.
- **Progress / Planned / Labour / Delays / Materials / Schedule (E3):** Clean structured cards using gate headcounts (`Concrete: 19`) and schedule statuses (`A099 Completed`, `A110 Delayed`, `A115 Material shortfall`, `A120 No update`).
- **Safety Observations (PII-Redacted, Zero Worker Names):**
  - `"Unverified injury rumour reported near L3 edge (worker details withheld; under verification)"` — Acknowledged by `safety@site.demo`
  - `"Safety near-miss observed at L3 edge (fall protection harness); corrected on site, no injuries"` — Acknowledged by `safety@site.demo`

ok ok got it 