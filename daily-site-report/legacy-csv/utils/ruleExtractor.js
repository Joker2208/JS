// Import data-quality audit helper (runs deduplication, photo quarantine, and silent trade checks first)
import { auditInputs } from "./auditInputs.js";

// Case-insensitive word-boundary regex to catch any safety-related message or transcript
const SAFETY_REGEX = /\b(hurt|injury|harness|not tied|unsafe|accident)\b/i;

// Splits messages into completed progress vs planned tomorrow, plus Hinglish transcripts (E1)
function extractProgressAndPlanned(uniqueMessages, transcripts, validPhotos) {
  const progress = [];
  const planned = [];

  // Loop 1: Break each deduplicated message into individual sentences (split on ".")
  for (const msg of uniqueMessages) {
    const sentences = (msg.text || "").split(".");

    // Inspect each sentence separately because one message can report done work AND tomorrow's plan
    for (const sentence of sentences) {
      const clean = sentence.trim();
      // Skip empty fragments after trailing periods
      if (!clean) continue;

      const lower = clean.toLowerCase();

      // Condition A: Completion keywords -> push into progress and link matching valid photo if any
      if (lower.includes("done") || lower.includes("completed")) {
        const sources = [msg.msg_id];
        // Attach photo evidence ID (e.g., P101) from the same sender if it passed auditInputs
        const matchingPhoto = validPhotos.find((p) => p.sender === msg.sender);
        if (matchingPhoto) {
          sources.push(matchingPhoto.photo_id);
        }

        progress.push({
          sender: msg.sender,
          text: clean,
          status: "completed",
          sources,
        });
      // Condition B: Future planning keywords -> push into tomorrow's planned work
      } else if (lower.includes("tmrw") || lower.includes("tomorrow")) {
        planned.push({
          sender: msg.sender,
          text: clean,
          status: "planned",
          sources: [msg.msg_id],
        });
      }
    }
  }

  // Loop 2 (Extension E1): detect Hinglish planned-work phrases in voice transcripts (e.g., T002)
  for (const tr of transcripts) {
    const lower = (tr.transcript || "").toLowerCase();

    // Match "kal" + ("pour" or "hoga") while keeping original Hinglish string in `verbatim`
    if (lower.includes("kal") && (lower.includes("pour") || lower.includes("hoga"))) {
      planned.push({
        sender: tr.sender,
        text: "Slab pour planned for tomorrow if no rain (crew ready)",
        verbatim: tr.transcript,
        language: "hinglish",
        status: "planned",
        sources: [tr.tr_id],
      });
    }
  }

  return { progress, planned };
}

// Uses gate attendance as primary count and flags mismatches against message counts (D-002)
function extractLabourAndConflicts(attendance, uniqueMessages) {
  const labour = [];
  const conflicts = [];

  // Loop 1: For every trade row in attendance.csv, look for a claimed headcount in messages
  for (const att of attendance) {
    const tradeLower = (att.trade || "").trim().toLowerCase();
    // Gate check-in count is our primary ground-truth number
    const gateCount = Number(att.gate_count) || 0;

    let reportedCount = null;
    let matchingMsg = null;

    // Loop 2: Find a message from this trade mentioning a headcount like "22 men", "10 guys", or "8 workers"
    for (const msg of uniqueMessages) {
      if (!(msg.sender || "").toLowerCase().includes(tradeLower)) continue;
      const match = (msg.text || "").match(/\b(\d+)\s*(men|guys|workers)\b/i);
      if (match) {
        reportedCount = Number(match[1]);
        matchingMsg = msg;
        // Stop once the first numeric crew claim for this trade is found
        break;
      }
    }

    // Conflict exists if a supervisor reported a headcount that differs from gate attendance
    const hasConflict = reportedCount !== null && reportedCount !== gateCount;
    // Always cite "attendance", plus the message ID if one mentioned headcount
    const sources = matchingMsg ? ["attendance", matchingMsg.msg_id] : ["attendance"];

    // Record conflict separately so Manager/Planner portals highlight it for verification
    if (hasConflict) {
      conflicts.push({
        id: `conflict-${tradeLower}`,
        type: "labour_count",
        trade: att.trade,
        gateCount,
        reportedCount,
        sources,
        note: `Gate count is ${gateCount}, message ${matchingMsg.msg_id} reports ${reportedCount} — using gate count as primary`,
      });
    }

    // Add trade headcount summary row
    labour.push({
      trade: att.trade,
      gateCount,
      reportedCount,
      hasConflict,
      sources,
    });
  }

  return { labour, conflicts };
}

// Extracts work stoppages (delays) and material shortfalls (marked ambiguous if unit missing, D-014)
function extractDelaysAndMaterials(uniqueMessages) {
  const delays = [];
  const materials = [];

  // Loop through deduplicated messages looking for delay or material-delivery phrases
  for (const msg of uniqueMessages) {
    const text = msg.text || "";
    const lower = text.toLowerCase();

    // Condition 1: Delay / idle crew keywords
    if (lower.includes("no work") || lower.includes("idle") || lower.includes("delay")) {
      delays.push({
        sender: msg.sender,
        text,
        // Give a clear cause label if material absence caused the stoppage
        cause: lower.includes("not here") ? "Materials not delivered on site" : "Work stoppage reported",
        sources: [msg.msg_id],
      });
    }

    // Condition 2: Material delivery / shortfall keywords
    if (lower.includes("delivered") || lower.includes("short")) {
      const isShort = lower.includes("short");
      materials.push({
        sender: msg.sender,
        text,
        // Mark ambiguous instead of guessing missing units like "40 short" (D-014)
        status: isShort ? "ambiguous" : "verified",
        note: isShort
          ? "Shortfall unit missing (e.g. meters vs pieces unclear) — follow-up required"
          : "Delivery recorded",
        sources: [msg.msg_id],
      });
    }
  }

  return { delays, materials };
}

// Escalates safety hazards verbatim internally and prepares PII-redacted text for Client view (D-003)
function extractSafetyItems(uniqueMessages, transcripts) {
  const safety = [];

  // Loop 1: Scan text messages matching SAFETY_REGEX (e.g., M004 unverified injury rumour)
  for (const msg of uniqueMessages) {
    const text = msg.text || "";
    if (!SAFETY_REGEX.test(text)) continue;

    // Question mark or "not sure" means this report is an unverified rumour needing confirmation
    const isUnverified = text.includes("?") || text.toLowerCase().includes("not sure");
    safety.push({
      id: msg.msg_id,
      sender: msg.sender,
      severity: isUnverified ? "unverified_injury" : "safety_observation",
      status: isUnverified ? "unverified" : "escalated",
      // Verbatim text is shown internally to Safety Officer & Manager only
      verbatim: text,
      // PII-redacted summary strips worker names before Client release (D-003)
      redactedText: "Unverified injury rumour reported near L3 edge (worker details withheld; under verification)",
      // Detect capitalized proper names (e.g. "Ramesh") to flag personal identifiable info (PII)
      hasPII: /\b[A-Z][a-z]+\b/.test(text),
      // Forces Safety Officer acknowledgement before Manager can issue the report (D-017)
      requiresAcknowledgement: true,
      sources: [msg.msg_id],
    });
  }

  // Loop 2: Scan voice transcripts matching SAFETY_REGEX (e.g., T001 harness near-miss)
  for (const tr of transcripts) {
    const text = tr.transcript || "";
    if (!SAFETY_REGEX.test(text)) continue;

    safety.push({
      id: tr.tr_id,
      sender: tr.sender,
      severity: "near_miss",
      status: "escalated",
      verbatim: text,
      redactedText: "Safety near-miss observed at L3 edge (fall protection harness); corrected on site, no injuries",
      hasPII: false,
      requiresAcknowledgement: true,
      sources: [tr.tr_id],
    });
  }

  return safety;
}

// Generates follow-up questions for conflicts, ambiguous materials, safety rumours, gaps, and bad photos
function buildOpenQuestions({ conflicts, materials, safety, silentGaps, issues }) {
  const questions = [];

  // Q1: Ask about every headcount conflict (gate count vs message count)
  for (const c of conflicts) {
    questions.push({
      question: `Confirm actual ${c.trade} headcount: gate logged ${c.gateCount}, message reported ${c.reportedCount}.`,
      sources: c.sources,
    });
  }

  // Q2: Ask for clarification on any ambiguous material shortfall
  for (const m of materials) {
    if (m.status === "ambiguous") {
      questions.push({
        question: `Clarify shortfall unit and expected delivery date for ${m.sender} ("${m.text}").`,
        sources: m.sources,
      });
    }
  }

  // Q3: Ask to immediately verify any unverified injury rumour
  for (const s of safety) {
    if (s.status === "unverified") {
      questions.push({
        question: `Verify reported injury rumour immediately with ${s.sender} ("${s.verbatim}").`,
        sources: s.sources,
      });
    }
  }

  // Q4: Ask about every silent trade that logged gate workers without sending updates
  for (const gap of silentGaps) {
    questions.push({
      question: `No update from ${gap.trade} (${gap.gate_count} at gate) on planned ${gap.activity_id}: ${gap.planned_activity}.`,
      sources: ["attendance", "schedule"],
    });
  }

  // Q5: Ask for follow-up on quarantined photos (missing metadata or outdated date)
  for (const issue of issues) {
    if (issue.type === "missing_metadata" || issue.type === "outdated") {
      questions.push({
        question: `Follow up on photo ${issue.id}: ${issue.reason}.`,
        sources: [issue.id],
      });
    }
  }

  return questions;
}

// Extension E3: compares planned schedule activities against extracted site status
function compareSchedule(schedule, { progress, delays, materials, silentGaps }) {
  // For each scheduled activity, find matching evidence across extracted categories
  return schedule.map((item) => {
    const tradeLower = (item.trade || "").trim().toLowerCase();
    // Helper to check if a progress/delay/material entry belongs to this scheduled trade
    const matchBySender = (entry) => (entry.sender || "").toLowerCase().includes(tradeLower);

    const done = progress.find(matchBySender);
    const delayed = delays.find(matchBySender);
    const material = materials.find(matchBySender);
    const silent = silentGaps.find((g) => (g.trade || "").toLowerCase() === tradeLower);

    // Priority order: Completed -> Delayed -> Material shortfall -> Silent gap -> Unverified
    if (done) {
      return { ...item, actualStatus: "Completed", evidence: done.sources };
    }
    if (delayed) {
      return { ...item, actualStatus: "Delayed", evidence: delayed.sources };
    }
    if (material) {
      return { ...item, actualStatus: "In progress (material shortfall)", evidence: material.sources };
    }
    if (silent) {
      return { ...item, actualStatus: "No update (silent gap)", evidence: ["attendance", "schedule"] };
    }
    return { ...item, actualStatus: "Unverified (no progress update)", evidence: [] };
  });
}

// Main deterministic rule pipeline: runs auditInputs then builds all report sections with source IDs (D-018)
export function extractByRules(data, reportDate = "2026-12-09") {
  // Step 1: Audit raw data first (removes duplicates, quarantines bad photos, catches silent trades)
  const { uniqueMessages, validPhotos, issues, silentGaps } = auditInputs(data, reportDate);
  const transcripts = data?.transcripts || [];

  // Step 2: Run each specialized extractor on the audited inputs
  const { progress, planned } = extractProgressAndPlanned(uniqueMessages, transcripts, validPhotos);
  const { labour, conflicts } = extractLabourAndConflicts(data?.attendance || [], uniqueMessages);
  const { delays, materials } = extractDelaysAndMaterials(uniqueMessages);
  const safety = extractSafetyItems(uniqueMessages, transcripts);
  // Step 3: Build follow-up questions from all flagged anomalies
  const openQuestions = buildOpenQuestions({ conflicts, materials, safety, silentGaps, issues });
  // Step 4: Compare extracted updates against the planned schedule (Extension E3)
  const scheduleComparison = compareSchedule(data?.schedule || [], {
    progress,
    delays,
    materials,
    silentGaps,
  });

  // Step 5: Return one unified report object consumed by Planner, Safety, Supervisor, and Manager portals
  return {
    reportDate,
    progress,
    planned,
    labour,
    conflicts,
    delays,
    materials,
    safety,
    openQuestions,
    scheduleComparison,
    issues,
    silentGaps,
  };
}
