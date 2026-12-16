import { describe, it, expect } from "vitest";
import process from "node:process";
import   path  from "node:path";
import  fs  from "node:fs";
import { parseCSV } from "./csvParser";
import { extractByMockLlm } from "./mockLlmExtractor";
import { evaluateExtraction } from "./evaluateExtraction";
import { extractByRules } from "./ruleExtractor";

// Reads a CSV file from public/data during Node-based Vitest integration tests
function loadCSV(fileName) {
  const data = path.resolve(process.cwd(), "public/data", fileName);
  const text = fs.readFileSync(data, "utf8");
  return parseCSV(text);
}

describe("Full Pipeline Integration", () => {
  it("Process Real CSV files",async () => {
    const data = {
      messages: loadCSV("messages.csv"),
      transcripts: loadCSV("transcripts.csv"),
      photos: loadCSV("photos.csv"),
      attendance: loadCSV("attendance.csv"),
      schedule: loadCSV("schedule.csv")
    }
    const report = extractByRules(data);
    expect(report.progress.length).toBe(1);
    expect(report.conflicts.length).toBe(1);

    const llmReport = await extractByMockLlm(data);
    const evalResult = await evaluateExtraction(report,llmReport);

    expect(evalResult.rulePercent).toBe(100);
    expect(evalResult.llmScore).toBe(2);
  })
})