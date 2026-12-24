import { FormEvent, useState } from "react";
import { useAppSelector } from "../../store/hooks";
import { push, ref, serverTimestamp, update } from "firebase/database";
import { db } from "../../firebase";
import { selectActiveSite, selectActiveSiteId } from "../../store/siteSlice";
import styles from "../../styles/portal.module.scss";

const SafetyOpsCard = () => {
    const user = useAppSelector((state) => state.auth.user);
    const role = useAppSelector((state) => state.auth.role);
    const displayName = useAppSelector((state) => state.auth.displayName);
    const activeSiteId = useAppSelector(selectActiveSiteId);
    const activeSite = useAppSelector(selectActiveSite);
    const safetyRequests = useAppSelector((state) => state.data.safetyRequests);
    const safetyMeasures = useAppSelector((state) => state.data.safetyMeasures);
    const [itemName, setItemName] = useState("");
    const [quantity, setQuantity] = useState("");
    const [priority, setPriority] = useState("Normal");
    const [measureTitle, setMeasureTitle] = useState("");
    const [measureDecision, setMeasureDecision] = useState("");
    const [saving, setSaving] = useState(false);

    async function handleRequestItem(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const cleanItem = itemName.trim();
        if (!cleanItem || !activeSiteId) {
            return;
        }
        setSaving(true);
        try {
            await push(ref(db, `siteContent/${activeSiteId}/safetyRequests`), {
                itemName: cleanItem,
                quantity: quantity.trim() || "1",
                priority,
                status: "requested",
                requestedBy: displayName || user?.email || "",
                createdAt: Date.now()
            });
            setItemName("");
            setQuantity("");
        } finally {
        setSaving(false)
        }
    }

    async function handleReviewRequest(id: string, nextStatus: string) {
        if (!activeSiteId || !id || role !== "manager") {
            return;
        }
        await update(ref(db, `siteContent/${activeSiteId}/safetyRequests/${id}`), {
            status: nextStatus,
            reviewedBy: displayName || user?.email || "",
            reviewedAt: serverTimestamp(),
        });
    }

    async function handleAddMeasure (e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const cleanTitle = measureTitle.trim();
        if(!cleanTitle || !activeSiteId){
            return;
        }
        setSaving(true);
        try {
            await push(ref(db,`siteContent/${activeSiteId}/safetyMeasures`), {
                title: cleanTitle,
                decision: measureDecision.trim(),
                approved: false,
                createdBy: displayName || user?.email || "",
                createdAt: Date.now()
            });
            setMeasureTitle("");
            setMeasureDecision("")
        }
        finally {
            setSaving(false);
        }
    }

    async function handleApproveMeasure(id: string) {
        if(!activeSiteId || !id){
            return;
        }
        await update(ref(db,`siteContent/${activeSiteId}/safetyMeasures/${id}`), {
            approved: true,
            approvedBy: displayName || user?.email || "",
            approvedAt: serverTimestamp()
        })
        await push(ref(db,"auditLog"), {
            action: "safety_measure_approved",
            actor: user?.email || "",
            role,
            itemId: id,
            note: activeSite?.name || activeSiteId,
            timestamp: new Date().toISOString()
        })
    }

    if (!activeSiteId) {
        return null;
    }

    return (
        <div className={styles.twoCol}>
            {/* Card 1: Safety Item Requests (Safety Officer requests; Manager approves or rejects) */}
            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <div>
                        <h3 className={styles.sectionTitle}>Safety Item Requests</h3>
                        <p className={styles.cardHint}>
                            {role === "manager"
                                ? `Approve or reject safety item requests for ${activeSite?.name}`
                                : `Request PPE or safety gear for ${activeSite?.name}`}
                        </p>
                    </div>
                    <span className={styles.badgeNeutral}>{safetyRequests.length} items</span>
                </div>

                {role === "safety" && (
                    <form className={styles.formRow} onSubmit={handleRequestItem}>
                        <input
                            type="text"
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            placeholder="Safety item (e.g. Harnesses)"
                            required
                        />
                        <input
                            type="text"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="Qty (e.g. 10)"
                        />
                        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                            <option value="Normal">Normal</option>
                            <option value="Urgent">Urgent</option>
                        </select>
                        <button type="submit" disabled={saving}>
                            {saving ? "Saving..." : "Request Item"}
                        </button>
                    </form>
                )}

                {safetyRequests.length === 0 ? (
                    <p className={styles.emptyState}>No safety items requested yet.</p>
                ) : (
                    <ul className={styles.itemList}>
                        {safetyRequests.map((req) => {
                            const isPending = req.status !== "approved" && req.status !== "rejected";
                            const badgeClass =
                                req.status === "approved"
                                    ? styles.badgeSuccess
                                    : req.status === "rejected"
                                    ? styles.badgeDanger
                                    : styles.badgeWarning;
                            const badgeLabel =
                                req.status === "approved"
                                    ? "Approved"
                                    : req.status === "rejected"
                                    ? "Rejected"
                                    : `${req.priority || "Normal"} · Pending Manager`;

                            return (
                                <li key={req.id} className={styles.itemRow}>
                                    <div className={styles.rowTop}>
                                        <span className={styles.itemTitle}>
                                            {req.itemName} (Qty: {req.quantity || "1"})
                                        </span>
                                        <span className={badgeClass}>{badgeLabel}</span>
                                    </div>
                                    <div className={styles.meta}>
                                        <span>By: {req.requestedBy || "Safety"}</span>
                                        {req.reviewedBy && <span>· Reviewed by: {req.reviewedBy}</span>}
                                    </div>
                                    {isPending && role === "manager" && (
                                        <div className={styles.formRow}>
                                            <button
                                                type="button"
                                                onClick={() => handleReviewRequest(req.id, "approved")}
                                            >
                                                Approve
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.secondaryBtn}
                                                onClick={() => handleReviewRequest(req.id, "rejected")}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            {/* Card 2: Safety Decisions & Approvals */}
            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <div>
                        <h3 className={styles.sectionTitle}>Safety Measures &amp; Approvals</h3>
                        <p className={styles.cardHint}>Log decisions and approve measures once safe to use</p>
                    </div>
                    <span className={styles.badgeNeutral}>{safetyMeasures.length} measures</span>
                </div>

                {role === "safety" && (
                    <form className={styles.formRow} onSubmit={handleAddMeasure}>
                        <input
                            type="text"
                            value={measureTitle}
                            onChange={(e) => setMeasureTitle(e.target.value)}
                            placeholder="Safety measure (e.g. Floor 4 guardrails)"
                            required
                        />
                        <input
                            type="text"
                            value={measureDecision}
                            onChange={(e) => setMeasureDecision(e.target.value)}
                            placeholder="Decision / notes"
                        />
                        <button type="submit" disabled={saving}>
                            {saving ? "Saving..." : "Log Measure"}
                        </button>
                    </form>
                )}

                {safetyMeasures.length === 0 ? (
                    <p className={styles.emptyState}>No safety measures logged yet.</p>
                ) : (
                    <ul className={styles.itemList}>
                        {safetyMeasures.map((m) => (
                            <li key={m.id} className={styles.itemRow}>
                                <div className={styles.rowTop}>
                                    <span className={styles.itemTitle}>{m.title}</span>
                                    <span className={m.approved ? styles.badgeSuccess : styles.badgeWarning}>
                                        {m.approved ? "Approved · Safe to Use" : "Pending Verification"}
                                    </span>
                                </div>
                                {m.decision && <div className={styles.verbatim}>{m.decision}</div>}
                                <div className={styles.meta}>
                                    <span>Logged by: {m.createdBy || "Safety"}</span>
                                    {m.approvedBy && <span>· Verified by: {m.approvedBy}</span>}
                                </div>
                                {!m.approved && role === "safety" && (
                                    <div className={styles.formRow}>
                                        <button type="button" onClick={() => handleApproveMeasure(m.id)}>
                                            Approve (Safe to Use)
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

export default SafetyOpsCard