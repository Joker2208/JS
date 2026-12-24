// Import Vitest helpers and Node file-system modules to read CSVs directly on disk
import { describe, it, expect } from "vitest";
import process from "node:process";
import   path  from "node:path";
import  fs  from "node:fs";
// Import the full pipeline modules being tested together end-to-end
import { parseCSV } from "./csvParser";
import { extractByMockLlm } from "./mockLlmExtractor";
import { evaluateExtraction } from "./evaluateExtraction";
import { extractByRules } from "./ruleExtractor";

// Reads and parses a CSV file from public/data/ during Node-based integration tests
function loadCSV(fileName) {
  // Build absolute path to public/data/<fileName>
  const data = path.resolve(process.cwd(), "public/data", fileName);
  // Read file synchronously as UTF-8 text
  const text = fs.readFileSync(data, "utf8");
  // Convert CSV text into row objects using csvParser
  return parseCSV(text);
}

// Integration test: verifies all 5 data files flow cleanly from csvParser -> ruleExtractor -> mockLlm -> evaluateExtraction
describe("Full Pipeline Integration", () => {
  it("Process Real CSV files",async () => {
    // Stage 1: Load and parse all 5 operational CSV datasets
    const data = {
      messages: loadCSV("messages.csv"),
      transcripts: loadCSV("transcripts.csv"),
      photos: loadCSV("photos.csv"),
      attendance: loadCSV("attendance.csv"),
      schedule: loadCSV("schedule.csv")
    }
    // Stage 2: Run deterministic rule engine and check extracted progress & conflict counts
    const report = extractByRules(data);
    expect(report.progress.length).toBe(1);
    expect(report.conflicts.length).toBe(1);

    // Stage 3: Run simulated AI extractor and benchmark Rules vs AI accuracy
    const llmReport = await extractByMockLlm(data);
    const evalResult = await evaluateExtraction(report,llmReport);

    // Verify Rule Engine hits 100% (9/9) while Fake AI scores only 2/9
    expect(evalResult.rulePercent).toBe(100);
    expect(evalResult.llmScore).toBe(2);
  })
})