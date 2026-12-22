// Simulates an async LLM extraction pass with common real-world AI errors
// so the Planner portal can benchmark Rules vs AI (T3, T7, E1).
export async function extractByMockLlm(data, reportDate = "2026-12-09") {
  // Simulate a 450ms network/model latency delay like a real API call
  await new Promise((resolve) => setTimeout(resolve, 450));

  // Safely read messages and transcripts (default to empty arrays if data is missing)
  const messages = data?.messages || [];
  const transcripts = data?.transcripts || [];

  // Output buckets returned by the simulated LLM
  const progress = [];
  const planned = [];
  const delays = [];
  const materials = [];
  const safety = [];
  const conflicts = []; // Mock LLM fails to cross-check attendance.csv against M001
  // Tracks specific AI mistakes to surface in the Planner "AI Mistakes" comparison box
  const aiMistakes = [];

  // Loop 1: Process each message (intentionally without deduplication, unlike auditInputs)
  for (const msg of messages) {
    const text = msg.text || "";
    const lower = text.toLowerCase();

    // Condition 1: Any "done" message gets summarized as L3 rebar progress
    if (lower.includes("done")) {
      progress.push({
        sender: msg.sender,
        text: "L3 rebar fixing completed (22 workers on site)",
        sources: [msg.msg_id],
      });
      // Notice Mock-LLM blindly accepts "22 men" instead of checking gate attendance (19)
      if (/\b22\s*men\b/i.test(text)) {
        aiMistakes.push(
          `${msg.msg_id}: Accepted "22 men" blindly without checking attendance.csv (gate count is 19).`
        );
      }
    }

    // Condition 2: Captures English "tmrw" shorthand as tomorrow's planned work
    if (lower.includes("tmrw")) {
      planned.push({
        sender: msg.sender,
        text: "Slab pour scheduled tomorrow",
        sources: [msg.msg_id],
      });
    }

    // Condition 3: Captures work stoppages ("idle" or "no work") into delays
    if (lower.includes("idle") || lower.includes("no work")) {
      delays.push({
        sender: msg.sender,
        text,
        sources: [msg.msg_id],
      });
    }

    // Condition 4: Material shortfall — demonstrates hallucination when unit is missing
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

    // Condition 5: Safety rumour — demonstrates rewriting verbatim text and leaking worker PII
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

  // Loop 2: Scan voice transcripts — catches English safety item, skips Hinglish pour note (E1)
  for (const tr of transcripts) {
    const lower = (tr.transcript || "").toLowerCase();
    // Condition A: Detects English harness safety observation
    if (lower.includes("harness")) {
      safety.push({
        id: tr.tr_id,
        text: tr.transcript,
        sources: [tr.tr_id],
      });
    // Condition B: Misses Hinglish phrase ("kal...") and logs why AI failed here
    } else if (lower.includes("kal")) {
      aiMistakes.push(
        `${tr.tr_id}: Skipped Hinglish voice note ("${tr.transcript}") instead of extracting planned pour.`
      );
    }
  }

  // Return simulated AI report plus its self-documented mistake list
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
