// Import Vitest helpers and the auditInputs quality-gate function
import { describe,it,expect } from "vitest";
import { auditInputs } from "./auditInputs";

// Unit tests for null guard, duplicate detection (M005), and outdated photo quarantine (P103)
describe("auditInputs", () => {
    // Test 1: Calling auditInputs(null) should safely return 4 empty arrays without crashing
    it("returns empty arrays when data is null", () => {
        const result = auditInputs(null);
        expect(result).toEqual({uniqueMessages : [], validPhotos : [], issues : [], silentGaps : []})
    })
    // Test 2: Two identical messages from the same sender -> keep 1st copy and flag 2nd as duplicate
    it("flags duplicate messages", () => {
        const sampleData = { 
            messages: [
                {msg_id: "M001", sender: "Concrete supv", text: "L3 done"},
                {msg_id: "M005", sender: "Concrete supv", text: "L3 done"}
            ]
        }
        const result = auditInputs(sampleData);
        expect(result.uniqueMessages.length).toBe(1)
        expect(result.issues[0].type).toBe("duplicate")
    })

    // Test 3: Photo with complete metadata but an earlier date_taken -> quarantine as outdated
    it("Quarantines Outdated Photos", () => {
        const sampleData = {
            photos: [
                {photo_id: "P103", caption: "Hello", location_tag: "gate", date_taken: "2026-12-08"},
            ]
        }
        const result = auditInputs(sampleData);
        expect(result.validPhotos.length).toBe(0);
        expect(result.issues[0].type).toBe("outdated");
        expect(result.issues[0].id).toBe("P103");
    })
})