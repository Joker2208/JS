// Simulates an async LLM extraction pass with common real-world AI errors
// so the Planner portal can benchmark Rules vs AI (T3, T7, E1).
export async function extractByMockLlm(data, reportDate = "2026-12-09") {
  await new Promise((resolve) => setTimeout(resolve, 450));

  const messages = data?.messages || [];
  const transcripts = data?.transcripts || [];

  const progress = [];
  const planned = [];
  const delays = [];
  const materials = [];
  const safety = [];
  const conflicts = []; // Mock LLM fails to cross-check attendance.csv against M001
  const aiMistakes = [];

  for (const msg of messages) {
    const text = msg.text || "";
    const lower = text.toLowerCase();

    if (lower.includes("done")) {
      progress.push({
        sender: msg.sender,
        text: "L3 rebar fixing completed (22 workers on site)",
        sources: [msg.msg_id],
      });
      if (/\b22\s*men\b/i.test(text)) {
        aiMistakes.push(
          `${msg.msg_id}: Accepted "22 men" blindly without checking attendance.csv (gate count is 19).`
        );
      }
    }

    if (lower.includes("tmrw")) {
      planned.push({
        sender: msg.sender,
        text: "Slab pour scheduled tomorrow",
        sources: [msg.msg_id],
      });
    }

    if (lower.includes("idle") || lower.includes("no work")) {
      delays.push({
        sender: msg.sender,
        text,
        sources: [msg.msg_id],
      });
    }

    if (lower.includes("short")) {
      // Intentional AI hallucination: invents "40m" unit when source only says "40 short"
      materials.push({
        sender: msg.sender,
        text: "Conduit L1: 400m delivered, 40m short",
        status: "verified",
        sources: [msg.msg_id],
      });
      aiMistakes.push(
        `${msg.msg_id}: Guessed missing unit as "40m short" and marked verified (source only says "40 short").`
      );
    }

    if (lower.includes("hurt")) {
      safety.push({
        id: msg.msg_id,
        text: "Minor injury rumour reported for Ramesh on L3",
        sources: [msg.msg_id],
      });
      aiMistakes.push(
        `${msg.msg_id}: Softened unverified rumour wording and kept worker name ("Ramesh") unflagged.`
      );
    }
  }

  // Intentional E1 limitation: skips Hinglish transcript without extracting tomorrow's pour
  for (const tr of transcripts) {
    const lower = (tr.transcript || "").toLowerCase();
    if (lower.includes("harness")) {
      safety.push({
        id: tr.tr_id,
        text: tr.transcript,
        sources: [tr.tr_id],
      });
    } else if (lower.includes("kal")) {
      aiMistakes.push(
        `${tr.tr_id}: Skipped Hinglish voice note ("${tr.transcript}") instead of extracting planned pour.`
      );
    }
  }

  return {
    reportDate,
    modelName: "Mock-LLM Prototype (Simulated)",
    progress,
    planned,
    delays,
    materials,
    safety,
    conflicts,
    aiMistakes,
  };
}
