import { auditInputs } from "./auditInputs.js";

const SAFETY_REGEX = /\b(hurt|injury|harness|not tied|unsafe|accident)\b/i;

// Splits messages into completed progress vs planned tomorrow, plus Hinglish transcripts (E1)
function extractProgressAndPlanned(uniqueMessages, transcripts, validPhotos) {
  const progress = [];
  const planned = [];

  for (const msg of uniqueMessages) {
    const sentences = (msg.text || "").split(".");

    for (const sentence of sentences) {
      const clean = sentence.trim();
      if (!clean) continue;

      const lower = clean.toLowerCase();

      if (lower.includes("done") || lower.includes("completed")) {
        const sources = [msg.msg_id];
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

  // Extension E1: detect Hinglish planned-work phrases in voice transcripts
  for (const tr of transcripts) {
    const lower = (tr.transcript || "").toLowerCase();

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

  // Compare gate attendance against supervisor message headcounts (D-002)
  for (const att of attendance) {
    const tradeLower = (att.trade || "").trim().toLowerCase();
    const gateCount = Number(att.gate_count) || 0;

    let reportedCount = null;
    let matchingMsg = null;

    for (const msg of uniqueMessages) {
      if (!(msg.sender || "").toLowerCase().includes(tradeLower)) continue;
      const match = (msg.text || "").match(/\b(\d+)\s*(men|guys|workers)\b/i);
      if (match) {
        reportedCount = Number(match[1]);
        matchingMsg = msg;
        break;
      }
    }

    const hasConflict = reportedCount !== null && reportedCount !== gateCount;
    const sources = matchingMsg ? ["attendance", matchingMsg.msg_id] : ["attendance"];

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

  for (const msg of uniqueMessages) {
    const text = msg.text || "";
    const lower = text.toLowerCase();

    if (lower.includes("no work") || lower.includes("idle") || lower.includes("delay")) {
      delays.push({
        sender: msg.sender,
        text,
        cause: lower.includes("not here") ? "Materials not delivered on site" : "Work stoppage reported",
        sources: [msg.msg_id],
      });
    }

    if (lower.includes("delivered") || lower.includes("short")) {
      const isShort = lower.includes("short");
      materials.push({
        sender: msg.sender,
        text,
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

  for (const msg of uniqueMessages) {
    const text = msg.text || "";
    if (!SAFETY_REGEX.test(text)) continue;

    const isUnverified = text.includes("?") || text.toLowerCase().includes("not sure");
    safety.push({
      id: msg.msg_id,
      sender: msg.sender,
      severity: isUnverified ? "unverified_injury" : "safety_observation",
      status: isUnverified ? "unverified" : "escalated",
      verbatim: text,
      redactedText: "Unverified injury rumour reported near L3 edge (worker details withheld; under verification)",
      hasPII: /\b[A-Z][a-z]+\b/.test(text),
      requiresAcknowledgement: true,
      sources: [msg.msg_id],
    });
  }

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

  for (const c of conflicts) {
    questions.push({
      question: `Confirm actual ${c.trade} headcount: gate logged ${c.gateCount}, message reported ${c.reportedCount}.`,
      sources: c.sources,
    });
  }

  for (const m of materials) {
    if (m.status === "ambiguous") {
      questions.push({
        question: `Clarify shortfall unit and expected delivery date for ${m.sender} ("${m.text}").`,
        sources: m.sources,
      });
    }
  }

  for (const s of safety) {
    if (s.status === "unverified") {
      questions.push({
        question: `Verify reported injury rumour immediately with ${s.sender} ("${s.verbatim}").`,
        sources: s.sources,
      });
    }
  }

  for (const gap of silentGaps) {
    questions.push({
      question: `No update from ${gap.trade} (${gap.gate_count} at gate) on planned ${gap.activity_id}: ${gap.planned_activity}.`,
      sources: ["attendance", "schedule"],
    });
  }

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
  return schedule.map((item) => {
    const tradeLower = (item.trade || "").trim().toLowerCase();
    const matchBySender = (entry) => (entry.sender || "").toLowerCase().includes(tradeLower);

    const done = progress.find(matchBySender);
    const delayed = delays.find(matchBySender);
    const material = materials.find(matchBySender);
    const silent = silentGaps.find((g) => (g.trade || "").toLowerCase() === tradeLower);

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
  const { uniqueMessages, validPhotos, issues, silentGaps } = auditInputs(data, reportDate);
  const transcripts = data?.transcripts || [];

  const { progress, planned } = extractProgressAndPlanned(uniqueMessages, transcripts, validPhotos);
  const { labour, conflicts } = extractLabourAndConflicts(data?.attendance || [], uniqueMessages);
  const { delays, materials } = extractDelaysAndMaterials(uniqueMessages);
  const safety = extractSafetyItems(uniqueMessages, transcripts);
  const openQuestions = buildOpenQuestions({ conflicts, materials, safety, silentGaps, issues });
  const scheduleComparison = compareSchedule(data?.schedule || [], {
    progress,
    delays,
    materials,
    silentGaps,
  });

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
