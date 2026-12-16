// Import React hooks, Firebase DB operations, contexts, UI components, and rule extractor
import { useContext, useState, useEffect } from "react";
import { get, push, ref, set, update } from "firebase/database";
import { AuthContext } from "../context/AuthContext";
import { DataContext } from "../context/DataContext";
import PortalLayout from "../components/PortalLayout";
import LoadingCones from "../components/LoadingCones";
import PlannerNotesCard from "../components/PlannerNotesCard";
import { extractByRules } from "../utils/ruleExtractor";
import styles from "../styles/portal.module.scss"
import { db } from "../firebase";


// Site Manager portal: reviews conflicts/open questions, approves planner notes, issues final client report, and views audit log
const ManagerPage = () => {
    // Read shared internal data, loading/error state, refresh trigger, plannerNotes, and current Manager user
    const { data, loading, error, refreshData, plannerNotes } = useContext(DataContext);
    const { user } = useContext(AuthContext);
    // Compute deterministic site report whenever siteData is available
    let report = null;
    if (data) {
        report = extractByRules(data)
    }
    // State for safety sign-offs, audit trail entries, manager release form, and note approvals
    const [signoffs, setSignoffs] = useState({});
    const [auditEntries, setAuditEntries] = useState([]);
    const [managerNote, setManagerNote] = useState("");
    const [issuing, setIssuing] = useState(false);
    const [statusMsg, setStatusMsg] = useState("");
    const [approvingNoteId, setApprovingNoteId] = useState(null);
    

    // On initial mount, fetch Safety Officer sign-offs and historical auditLog entries from Firebase
    useEffect(() => {
        async function finalSignoff() {
            try {
                // Read reports/safetySignoffs to check whether all safety items are cleared
                const address = ref(db, "reports/safetySignoffs");
                const snap = await get(address);
                if (snap.exists()) {
                    setSignoffs(snap.val());
                }
                // Read auditLog and reverse order so most recent actions appear first
                const auditSnap = await get(ref(db, "auditLog"));
                if (auditSnap.exists()) {
                    setAuditEntries(Object.values(auditSnap.val()).reverse())
                }
            } catch {
                // Prevent crash if read fails or paths do not exist yet
            }
        }
        finalSignoff();
    }, []);

    // Safety gate (D-017): true ONLY if every safety item has a recorded sign-off
    const allSafetySigned = report
        ? report.safety.every((item) => Boolean(signoffs[item.id]))
        : false;
    // Advisory flag: checks if any conflicts or open questions remain so UI warns Manager to summarize them
    const hasUnresolved = report
        ? report.conflicts.length > 0 || report.openQuestions.length > 0
        : false;

    // Publishes the PII-redacted final report to reports/published (blocked until safety sign-offs & note) and logs to auditLog
    async function handleApproveAndIssue(e) {
        e.preventDefault();
        // Enforce mandatory safety sign-offs and non-empty manager summary note before publishing
        if (!report || !allSafetySigned || !managerNote.trim()) return;

        setIssuing(true);
        setStatusMsg("");
        const approvedAt = new Date().toISOString();

        // Build clean client-safe payload: uses redactedText for safety (never raw PII verbatim!) and only 2-step approved planner notes
        const publishedPayload = {
            reportDate: report.reportDate,
            approvedBy: user.email,
            approvedAt,
            managerNote: managerNote.trim(),
            progress: report.progress,
            planned: report.planned,
            labour: report.labour,
            delays: report.delays,
            materials: report.materials,
            safety: report.safety.map((s) => ({
                id: s.id,
                severity: s.severity,
                text: s.redactedText,
                acknowledgedBy: signoffs[s.id]?.acknowledgedBy || "Safety Officer",
            })),
            scheduleComparison: report.scheduleComparison,
            plannerNotes: plannerNotes.filter(
                (n) => n.supervisorApproved && n.managerApproved
            ),
        };

        try {
            // Write final report to reports/published (the only node ClientPage reads)
            await set(ref(db, "reports/published"), publishedPayload);

            // Create and store an append-only auditLog entry for this report release
            const auditEntry = {
                action: "report_approved_issued",
                actor: user.email,
                role: "manager",
                note: managerNote.trim(),
                timestamp: approvedAt,
            };
            await push(ref(db, "auditLog"), auditEntry);

            // Prepend new audit entry locally, clear form note, and show confirmation banner
            setAuditEntries((prev) => [auditEntry, ...prev]);
            setManagerNote("");
            setStatusMsg("Report approved and issued to Client Portal.");
        } catch (err) {
            setStatusMsg("Failed to issue report: " + err.message);
        } finally {
            setIssuing(false);
        }
    }

    // Approves a supervisor-verified planner note for Client viewing and updates published notes if already issued
    async function handleApproveNote(note) {
        // Guard: Manager cannot approve a note until Supervisor has already approved it (D-019)
        if (!note?.id || !note.supervisorApproved) return;
        setApprovingNoteId(note.id);
        const timestamp = new Date().toISOString();
        try {
            // Step 2 approval: mark managerApproved = true on reports/plannerNotes/{noteId}
            await update(ref(db, `reports/plannerNotes/${note.id}`), {
                managerApproved: true,
                managerBy: user.email,
            });

            // Log this Manager approval in auditLog and update local audit list
            const auditEntry = {
                action: "planner_note_manager_approved",
                actor: user.email,
                role: "manager",
                itemId: note.id,
                note: note.text,
                timestamp,
            };
            await push(ref(db, "auditLog"), auditEntry);
            setAuditEntries((prev) => [auditEntry, ...prev]);

            // Recompute the full list of notes approved by BOTH Supervisor and Manager
            const approvedNotes = plannerNotes
                .map((n) =>
                    n.id === note.id
                        ? { ...n, managerApproved: true, managerBy: user.email }
                        : n
                )
                .filter((n) => n.supervisorApproved && n.managerApproved);

            // If today's report was already published earlier, sync the updated plannerNotes directly to Client view
            const pubSnap = await get(ref(db, "reports/published"));
            if (pubSnap.exists()) {
                await set(ref(db, "reports/published/plannerNotes"), approvedNotes);
            }

            // Refresh DataContext so all UI state stays in sync
            refreshData();
        } finally {
            setApprovingNoteId(null);
        }
    }

    


    return (
        <PortalLayout title="Site Manager">
            {/* Loading and error states */}
            {loading &&
                <LoadingCones />}
            {error &&
                <p>{error}</p>}
            {!loading && !error && report && (
                <div className={styles.stack}>
                    {/* Card 1: Cross-source conflicts (e.g., Concrete 22 in message vs 19 at gate) */}
                    <section className={styles.card}>
                        <h3 className={styles.sectionTitle}>Conflicts</h3>
                        <ul className={styles.itemList}>
                            {report.conflicts.map((item) => (
                                <li key={item.id} className={styles.itemRow}>
                                    <div className={styles.meta}>
                                        <span className={styles.sourcePill}>{item.trade}</span>
                                        {item.sources.map((src) => (
                                            <span key={src} className={styles.sourcePill}>{src}</span>
                                        ))}
                                    </div>
                                    <strong>{item.note}</strong>
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* Card 2: Open follow-up questions generated from anomalies, silent gaps, and bad photos */}
                    <section className={styles.card}>
                        <h3 className={styles.sectionTitle}>Open Questions</h3>
                        <ul className={styles.itemList}>
                            {report.openQuestions.map((item, idx) => (
                                <li key={idx} className={styles.itemRow}>
                                    <div className={styles.meta}>
                                        {item.sources.map((src) => (
                                            <span key={src} className={styles.sourcePill}>{src}</span>
                                        ))}
                                    </div>
                                    <strong>{item.question}</strong>
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* Card 3: Planner Notes showing Supervisor status + Manager "Approve for Client" action */}
                    <PlannerNotesCard
                        notes={plannerNotes}
                        actionRole="manager"
                        onApproveNote={handleApproveNote}
                        approvingId={approvingNoteId}
                    />

                    {/* Card 4: Safety Sign-off checklist + final Approve & Issue form */}
                    <section className={styles.card}>
                        <h3 className={styles.sectionTitle}>Approve &amp; Issue Report</h3>
                        {/* Show sign-off status for each detected safety item */}
                        <ul className={styles.itemList}>
                            {report.safety.map((item) => (
                                <li key={item.id} className={styles.itemRow}>
                                    <div className={styles.meta}>
                                        <span className={styles.sourcePill}>{item.id}</span>
                                        <span>
                                            {signoffs[item.id]
                                                ? `Signed off by ${signoffs[item.id].acknowledgedBy}`
                                                : "Pending Safety Officer sign-off"}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {/* Blocking warning when any safety sign-off is missing */}
                        {!allSafetySigned && (
                            <p>Blocked: Safety Officer must acknowledge all safety items first.</p>
                        )}
                        {/* Reminder notice if safety is signed off but conflicts/questions still exist */}
                        {allSafetySigned && hasUnresolved && (
                            <p>Notice: Unresolved conflicts or open questions remain. Summarize status in your note before issuing.</p>
                        )}

                        {/* Final publication form (disabled until Safety Officer signs off all items) */}
                        <form className={styles.formRow} onSubmit={handleApproveAndIssue}>
                            <input
                                type="text"
                                value={managerNote}
                                onChange={(e) => setManagerNote(e.target.value)}
                                placeholder="Add manager summary note..."
                                required
                            />
                            <button
                                type="submit"
                                disabled={issuing || !allSafetySigned}
                            >
                                {issuing ? "Issuing..." : "Approve & Issue"}
                            </button>
                        </form>

                        {/* Success or error feedback after attempting to issue */}
                        {statusMsg && <p>{statusMsg}</p>}
                    </section>

                    {/* Card 5: Reverse-chronological append-only audit trail */}
                    <section className={styles.card}>
                        <h3 className={styles.sectionTitle}>Audit Log</h3>
                        {auditEntries.length === 0 ? (
                            <p>No audit entries yet.</p>
                        ) : (
                            <ul className={styles.itemList}>
                                {auditEntries.map((entry, idx) => (
                                    <li key={idx} className={styles.itemRow}>
                                        <div className={styles.meta}>
                                            <span className={styles.sourcePill}>{entry.action}</span>
                                            <span>{entry.actor} ({entry.role})</span>
                                            <span>{new Date(entry.timestamp).toLocaleString()}</span>
                                        </div>
                                        {(entry.note || entry.itemId) && (
                                            <strong>{entry.note || `Item: ${entry.itemId}`}</strong>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            )}
        </PortalLayout>
    )
}

export default ManagerPage