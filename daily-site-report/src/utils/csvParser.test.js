// Import Vitest test helpers and the CSV parser functions to test
import { describe, it, expect } from "vitest";
import { parseCSVLine, parseCSV } from "./csvParser";

// Unit tests for CSV line splitting and blank-cell handling (D-007)
describe("csvParser", () => {
    // Test 1: Comma inside "..." should NOT split one description into two columns
    it("keeps commas inside quotes together", () => {
        const result = parseCSVLine('M002,MEP,"400m delivered, 40 short"');
        expect(result).toEqual(["M002", "MEP", "400m delivered, 40 short"]);
    });
    // Test 2: Empty CSV cells (like missing photo caption/location) must become "" instead of undefined
    it("Turns blank CSV cells into empty strings", () => {
        const result = parseCSV("id,caption,location\nP102,,");
        expect(result).toEqual([{id : "P102",caption: "",location: ""}])
    })
})
