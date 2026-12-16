// Audits raw site datasets: removes duplicate messages, quarantines bad photos, and flags silent trades
export function auditInputs(data, reportDate = "2026-12-09") {
    const uniqueMessages = [];
    const validPhotos = [];
    const issues = [];
    const silentGaps = [];

    if (!data) {
        return { uniqueMessages, validPhotos, issues, silentGaps };
    }

    const seen = new Set();

    // Flag exact duplicate messages while keeping the first occurrence
    for (const msg of data.messages || []) {
        const key = `${(msg.sender || "").trim().toLowerCase()}|${(msg.text || "").trim().toLowerCase()}`;
        if (seen.has(key)) {
            issues.push({
                id: msg.msg_id,
                type: "duplicate",
                reason: `Duplicate message from ${msg.sender}`,
            });
        } else {
            seen.add(key);
            uniqueMessages.push(msg);
        }
    }

    // Quarantine photos that lack metadata or come from an earlier date
    for (const photo of data.photos || []) {
        const hasCaption = (photo.caption || "").trim() !== "";
        const hasLocation = (photo.location_tag || "").trim() !== "";

        if (!hasCaption || !hasLocation) {
            issues.push({
                id: photo.photo_id,
                type: "missing_metadata",
                reason: "Photo missing caption or location tag",
            });
        } else if (photo.date_taken !== reportDate) {
            issues.push({
                id: photo.photo_id,
                type: "outdated",
                reason: `Outdated photo from ${photo.date_taken}`,
            });
        } else {
            validPhotos.push(photo);
        }
    }

    // Detect trades scheduled or at gate that sent zero updates
    const senders = [
        ...uniqueMessages.map((m) => (m.sender || "").toLowerCase()),
        ...(data.transcripts || []).map((t) => (t.sender || "").toLowerCase()),
        ...validPhotos.map((p) => (p.sender || "").toLowerCase()),
    ];

    for (const item of data.schedule || []) {
        const trade = (item.trade || "").trim().toLowerCase();
        if (!trade) continue;

        const hasUpdate = senders.some((sender) => sender.includes(trade));
        if (!hasUpdate) {
            const attRow = (data.attendance || []).find(
                (a) => (a.trade || "").trim().toLowerCase() === trade
            );
            silentGaps.push({
                trade: item.trade,
                activity_id: item.activity_id,
                planned_activity: item.planned_activity,
                gate_count: attRow ? Number(attRow.gate_count) || 0 : 0,
            });
        }
    }

    return { uniqueMessages, validPhotos, issues, silentGaps };
}
