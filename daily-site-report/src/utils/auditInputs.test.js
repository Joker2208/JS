import { describe,it,expect } from "vitest";
import { auditInputs } from "./auditInputs";

// Unit tests for null input guard and duplicate message detection
describe("auditInputs", () => {
    it("returns empty arrays when data is null", () => {
        const result = auditInputs(null);
        expect(result).toEqual({uniqueMessages : [], validPhotos : [], issues : [], silentGaps : []})
    })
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
})