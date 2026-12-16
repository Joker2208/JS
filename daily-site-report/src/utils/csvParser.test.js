import { describe, it, expect } from "vitest";
import { parseCSVLine, parseCSV } from "./csvParser";

// Unit tests for CSV line splitting and blank-cell handling (D-007)
describe("csvParser", () => {
    it("keeps commas inside quotes together", () => {
        const result = parseCSVLine('M002,MEP,"400m delivered, 40 short"');
        expect(result).toEqual(["M002", "MEP", "400m delivered, 40 short"]);
    });
    it("Turns blank CSV cells into empty strings", () => {
        const result = parseCSV("id,caption,location\nP102,,");
        expect(result).toEqual([{id : "P102",caption: "",location: ""}])
    })
})
