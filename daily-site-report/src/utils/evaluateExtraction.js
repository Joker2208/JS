// Computes objective side-by-side comparison metrics (T7) between
// the deterministic rule engine and the simulated Mock-LLM output.
export function evaluateExtraction(ruleReport, llmReport) {
  // Guard: skip evaluation unless both reports exist
  if (!ruleReport || !llmReport) return null;

  // Define the 9 objective pass/fail accuracy checks scored against both pipelines
  const checks = [
    // Check 1: Clear English L3 rebar update (M001)
    {
      label: "Extracted L3 rebar progress (M001)",
      rulePassed: ruleReport.progress.some((p) => p.sources.includes("M001")),
      llmPassed: llmReport.progress.some((p) => p.sources.includes("M001")),
      note: "Both pipelines capture clear English completion updates.",
    },
    // Check 2: Clear English delay/idle crew update (M003)
    {
      label: "Captured cladding delay & idle crew (M003)",
      rulePassed: ruleReport.delays.some((d) => d.sources.includes("M003")),
      llmPassed: llmReport.delays.some((d) => d.sources.includes("M003")),
      note: "Both pipelines detect straightforward delay messages.",
    },
    // Check 3: Duplicate message M005 must NOT be extracted twice into progress
    {
      label: "Deduplicated repeat messages (M005)",
      rulePassed: ruleReport.issues.some((i) => i.id === "M005" && i.type === "duplicate"),
      llmPassed: llmReport.progress.filter((p) => p.sources.includes("M005")).length === 0,
      note: "M001 and M005 are identical; must not double-count.",
    },
    // Check 4: Cross-check M001 "22 men" against attendance.csv (gate count 19)
    {
      label: "Flagged concrete count conflict (22 vs gate 19)",
      rulePassed: ruleReport.conflicts.some((c) => c.trade === "Concrete"),
      llmPassed: llmReport.conflicts.length > 0,
      note: "Rule engine cross-checks M001 against attendance.csv; Mock-LLM missed it.",
    },
    // Check 5: "40 short" lacks a unit so it must be flagged ambiguous, never guessed
    {
      label: "Marked material shortfall '40 short' as ambiguous (M002)",
      rulePassed: ruleReport.materials.some((m) => m.status === "ambiguous"),
      llmPassed: llmReport.materials.some((m) => m.status === "ambiguous"),
      note: "Mock-LLM guessed '40m short' and marked it verified.",
    },
    // Check 6: Hinglish transcript T002 must yield tomorrow's planned pour (Extension E1)
    {
      label: "Extracted Hinglish planned pour (T002, E1)",
      rulePassed: ruleReport.planned.some((p) => p.sources.includes("T002")),
      llmPassed: llmReport.planned.some((p) => p.sources.includes("T002")),
      note: "T002 is mixed Hindi-English ('kal pour hoga agar baarish nahi hui').",
    },
    // Check 7: Safety items must preserve verbatim quotes AND flag worker PII / unverified status
    {
      label: "Preserved verbatim safety & flagged PII (M004, T001)",
      rulePassed:
        ruleReport.safety.some((s) => s.id === "T001") &&
        ruleReport.safety.some((s) => s.id === "M004" && s.hasPII && s.status === "unverified"),
      llmPassed:
        llmReport.safety.some((s) => s.id === "T001") &&
        llmReport.safety.some((s) => s.id === "M004" && s.hasPII),
      note: "Mock-LLM softened M004 wording and did not flag worker PII.",
    },
    // Check 8: Plumbing sent 0 updates despite being in schedule & attendance
    {
      label: "Detected silent trade gap (Plumbing A120)",
      rulePassed: ruleReport.silentGaps.some((g) => g.trade === "Plumbing"),
      llmPassed: false,
      note: "Requires cross-checking schedule.csv and attendance.csv.",
    },
    // Check 9: Blank-metadata photo (P102) and yesterday's photo (P103) must be quarantined
    {
      label: "Quarantined blank & outdated photos (P102, P103)",
      rulePassed:
        ruleReport.issues.some((i) => i.id === "P102") &&
        ruleReport.issues.some((i) => i.id === "P103"),
      llmPassed: false,
      note: "Mock-LLM only scanned text messages and transcripts.",
    },
  ];

  // Count how many of the 9 checks passed for Rule Engine vs Fake AI
  const totalChecks = checks.length;
  const ruleScore = checks.filter((c) => c.rulePassed).length;
  const llmScore = checks.filter((c) => c.llmPassed).length;

  // Return totals, rounded percentages, and per-check details for PlannerPage UI
  return {
    totalChecks,
    ruleScore,
    llmScore,
    rulePercent: Math.round((ruleScore / totalChecks) * 100),
    llmPercent: Math.round((llmScore / totalChecks) * 100),
    checks,
  };
}
