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


// Keeps only the earliest (original) audit entry for each unique action, actor, role, and item/note
function keepOriginalAuditEntries(entries) {
    // Sort oldest-first so the first entry we encounter in the loop is always the original one
    const chronological = [...entries].sort(
        (a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0)
    );
    // Tracks unique event signatures we have already kept
    const seen = new Set();
    const originals = [];

    // Loop oldest-to-newest and skip repeated entries with the exact same action, actor, role, and target
    for (const entry of chronological) {
        const key = `${entry.action || ""}|${entry.actor || ""}|${entry.role || ""}|${entry.itemId || ""}|${(entry.note || "").trim().toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        originals.push(entry);
    }

    // Reverse at the end so the newest original entries stay at the top of the Audit Log card
    return originals.reverse();
}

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
                // Read auditLog from Firebase and keep only original (non-duplicate) entries newest-first
                const auditSnap = await get(ref(db, "auditLog"));
                if (auditSnap.exists()) {
                    setAuditEntries(keepOriginalAuditEntries(Object.values(auditSnap.val())));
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

            // Keep original entries deduplicated locally, clear form note, and show confirmation banner
            setAuditEntries((prev) => keepOriginalAuditEntries([...prev, auditEntry]));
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

            // Log this Manager approval in auditLog and keep local audit list deduplicated
            const auditEntry = {
                action: "planner_note_manager_approved",
                actor: user.email,
                role: "manager",
                itemId: note.id,
                note: note.text,
                timestamp,
            };
            await push(ref(db, "auditLog"), auditEntry);
            setAuditEntries((prev) => keepOriginalAuditEntries([...prev, auditEntry]));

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
                    {/* Top 2-column manager triage: Conflicts alongside Open Questions */}
                    <div className={styles.twoCol}>
                        {/* Card 1: Cross-source conflicts (e.g., Concrete 22 in message vs 19 at gate) */}
                        <section className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h3 className={styles.sectionTitle}>Conflicts</h3>
                                <span className={report.conflicts.length > 0 ? styles.badgeDanger : styles.badgeSuccess}>
                                    {report.conflicts.length} active
                                </span>
                            </div>
                            <ul className={styles.itemList}>
                                {report.conflicts.map((item) => (
                                    <li key={item.id} className={styles.itemRow}>
                                        <span className={styles.itemTitle}>{item.note}</span>
                                        <div className={styles.meta}>
                                            <span className={styles.badgeDanger}>{item.trade}</span>
                                            {item.sources.map((src) => (
                                                <span key={src} className={styles.sourcePill}>{src}</span>
                                            ))}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {/* Card 2: Open follow-up questions generated from anomalies, silent gaps, and bad photos */}
                        <section className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h3 className={styles.sectionTitle}>Open Questions</h3>
                                <span className={styles.badgeWarning}>{report.openQuestions.length} open</span>
                            </div>
                            <ul className={styles.itemList}>
                                {report.openQuestions.map((item, idx) => (
                                    <li key={idx} className={styles.itemRow}>
                                        <span className={styles.itemTitle}>{item.question}</span>
                                        <div className={styles.meta}>
                                            {item.sources.map((src) => (
                                                <span key={src} className={styles.sourcePill}>{src}</span>
                                            ))}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </div>

                    {/* Card 3: Planner Notes showing Supervisor status + Manager "Approve for Client" action */}
                    <PlannerNotesCard
                        notes={plannerNotes}
                        actionRole="manager"
                        onApproveNote={handleApproveNote}
                        approvingId={approvingNoteId}
                    />

                    {/* Card 4: Safety Sign-off checklist + final Approve & Issue form */}
                    <section className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3 className={styles.sectionTitle}>Approve &amp; Issue Report</h3>
                            <span className={allSafetySigned ? styles.badgeSuccess : styles.badgeDanger}>
                                {allSafetySigned ? "Ready to issue" : "Safety sign-off required"}
                            </span>
                        </div>

                        {/* Structured safety clearance checklist table */}
                        <div className={styles.tableWrap}>
                            <table className={styles.dataTable}>
                                <thead>
                                    <tr>
                                        <th>Safety Item</th>
                                        <th>Status</th>
                                        <th>Verified By</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {report.safety.map((item) => (
                                        <tr key={item.id}>
                                            <td className={styles.monoCell}>{item.id}</td>
                                            <td>
                                                <span className={signoffs[item.id] ? styles.badgeSuccess : styles.badgeWarning}>
                                                    {signoffs[item.id] ? "Signed Off" : "Pending"}
                                                </span>
                                            </td>
                                            <td>
                                                {signoffs[item.id]
                                                    ? signoffs[item.id].acknowledgedBy
                                                    : "Waiting for Safety Officer"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Blocking warning when any safety sign-off is missing */}
                        {!allSafetySigned && (
                            <p className={styles.calloutDanger}>
                                Blocked: Safety Officer must acknowledge all safety items first.
                            </p>
                        )}
                        {/* Reminder notice if safety is signed off but conflicts/questions still exist */}
                        {allSafetySigned && hasUnresolved && (
                            <p className={styles.calloutWarning}>
                                Notice: Unresolved conflicts or open questions remain. Summarize status in your note before issuing.
                            </p>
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
                        {statusMsg && (
                            <p className={statusMsg.startsWith("Failed") ? styles.calloutDanger : styles.calloutSuccess}>
                                {statusMsg}
                            </p>
                        )}
                    </section>

                    {/* Card 5: Reverse-chronological deduplicated audit log table */}
                    <section className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3 className={styles.sectionTitle}>Audit Log</h3>
                            <p className={styles.cardHint}>Unique original workflow actions</p>
                        </div>
                        {auditEntries.length === 0 ? (
                            <p className={styles.emptyState}>No audit entries yet.</p>
                        ) : (
                            <div className={styles.tableWrap}>
                                <table className={styles.dataTable}>
                                    <thead>
                                        <tr>
                                            <th>Action</th>
                                            <th>Actor</th>
                                            <th>Details</th>
                                            <th>Time</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {auditEntries.map((entry, idx) => (
                                            <tr key={idx}>
                                                <td>
                                                    <span className={styles.sourcePill}>{entry.action}</span>
                                                </td>
                                                <td>
                                                    {entry.actor} <span className={styles.meta}>({entry.role})</span>
                                                </td>
                                                <td>{entry.note || (entry.itemId ? `Item: ${entry.itemId}` : "—")}</td>
                                                <td className={styles.monoCell}>
                                                    {new Date(entry.timestamp).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </PortalLayout>
    )
}

export default ManagerPage