// Audits raw site datasets: removes duplicate messages, quarantines bad photos, and flags silent trades
export function auditInputs(data: any, reportDate = "2026-12-09") {
    // Clean, non-duplicate messages passed forward to extraction
    const uniqueMessages: any[] = [];
    // Photos that passed both metadata and report-date checks
    const validPhotos: any[] = [];
    // Data quality problems surfaced in Planner/Manager Data Quality cards
    const issues: any[] = [];
    // Trades scheduled on site (or at the gate) that sent zero updates
    const silentGaps: any[] = [];

    // Null/undefined guard: return empty arrays instead of throwing on missing data
    if (!data) {
        return { uniqueMessages, validPhotos, issues, silentGaps };
    }

    // Tracks "sender|text" signatures already processed so repeats (like M005) are caught
    const seen = new Set();

    // Loop 1: Scan all messages and filter out exact duplicates while keeping the first copy
    for (const msg of data.messages || []) {
        // Normalize sender and text to lowercase + trimmed so spacing/case differences still match
        const key = `${(msg.sender || "").trim().toLowerCase()}|${(msg.text || "").trim().toLowerCase()}`;
        if (seen.has(key)) {
            // Already seen this exact message from this sender -> record as duplicate issue
            issues.push({
                id: msg.msg_id,
                type: "duplicate",
                reason: `Duplicate message from ${msg.sender}`,
            });
        } else {
            // First time seeing this message -> remember key and keep it in uniqueMessages
            seen.add(key);
            uniqueMessages.push(msg);
        }
    }

    // Loop 2: Audit every uploaded photo for required metadata and matching report date
    for (const photo of data.photos || []) {
        // Check that both caption and location_tag are non-empty strings
        const hasCaption = (photo.caption || "").trim() !== "";
        const hasLocation = (photo.location_tag || "").trim() !== "";

        // Condition 1: Missing caption or location -> quarantine immediately (e.g., P102)
        if (!hasCaption || !hasLocation) {
            issues.push({
                id: photo.photo_id,
                type: "missing_metadata",
                reason: "Photo missing caption or location tag",
            });
        // Condition 2: Photo taken on a different date than today's reportDate -> quarantine as outdated (e.g., P103)
        } else if (photo.date_taken !== reportDate) {
            issues.push({
                id: photo.photo_id,
                type: "outdated",
                reason: `Outdated photo from ${photo.date_taken}`,
            });
        // Condition 3: Passed all checks -> include in validPhotos
        } else {
            validPhotos.push(photo);
        }
    }

    // Build a combined lowercase list of all senders who sent at least one valid update today
    const senders = [
        ...uniqueMessages.map((m) => (m.sender || "").toLowerCase()),
        ...(data.transcripts || []).map((t: any) => (t.sender || "").toLowerCase()),
        ...validPhotos.map((p) => (p.sender || "").toLowerCase()),
    ];

    // Loop 3: Check every scheduled trade to see if they submitted any update
    for (const item of data.schedule || []) {
        const trade = (item.trade || "").trim().toLowerCase();
        // Skip rows with no trade name
        if (!trade) continue;

        // Check whether any sender name contains this trade name (e.g. "Plumbing")
        const hasUpdate = senders.some((sender) => sender.includes(trade));
        // If zero updates came from this trade, look up their gate headcount and flag a silent gap
        if (!hasUpdate) {
            const attRow = (data.attendance || []).find(
                (a: any) => (a.trade || "").trim().toLowerCase() === trade
            );
            silentGaps.push({
                trade: item.trade,
                activity_id: item.activity_id,
                planned_activity: item.planned_activity,
                gate_count: attRow ? Number(attRow.gate_count) || 0 : 0,
            });
        }
    }

    // Return clean inputs plus audited quality issues and silent trade gaps
    return { uniqueMessages, validPhotos, issues, silentGaps };
}
