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
    const { data, loading, error, refreshData, plannerNotes } = useContext(DataContext);
    const { user } = useContext(AuthContext);
    let report = null;
    if (data) {
        report = extractByRules(data)
    }
    const [signoffs, setSignoffs] = useState({});
    const [auditEntries, setAuditEntries] = useState([]);
    const [managerNote, setManagerNote] = useState("");
    const [issuing, setIssuing] = useState(false);
    const [statusMsg, setStatusMsg] = useState("");
    const [approvingNoteId, setApprovingNoteId] = useState(null);
    

    useEffect(() => {
        async function finalSignoff() {
            try {
                const address = ref(db, "reports/safetySignoffs");
                const snap = await get(address);
                if (snap.exists()) {
                    setSignoffs(snap.val());
                }
                const auditSnap = await get(ref(db, "auditLog"));
                if (auditSnap.exists()) {
                    setAuditEntries(Object.values(auditSnap.val()).reverse())
                }
            } catch {
                //empty to avoid crash
            }
        }
        finalSignoff();
    }, []);

    const allSafetySigned = report
        ? report.safety.every((item) => Boolean(signoffs[item.id]))
        : false;
    const hasUnresolved = report
        ? report.conflicts.length > 0 || report.openQuestions.length > 0
        : false;

    // Publishes the PII-redacted final report to reports/published (blocked until safety sign-offs & note) and logs to auditLog
    async function handleApproveAndIssue(e) {
        e.preventDefault();
        if (!report || !allSafetySigned || !managerNote.trim()) return;

        setIssuing(true);
        setStatusMsg("");
        const approvedAt = new Date().toISOString();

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
            await set(ref(db, "reports/published"), publishedPayload);

            const auditEntry = {
                action: "report_approved_issued",
                actor: user.email,
                role: "manager",
                note: managerNote.trim(),
                timestamp: approvedAt,
            };
            await push(ref(db, "auditLog"), auditEntry);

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
        if (!note?.id || !note.supervisorApproved) return;
        setApprovingNoteId(note.id);
        const timestamp = new Date().toISOString();
        try {
            await update(ref(db, `reports/plannerNotes/${note.id}`), {
                managerApproved: true,
                managerBy: user.email,
            });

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

            const approvedNotes = plannerNotes
                .map((n) =>
                    n.id === note.id
                        ? { ...n, managerApproved: true, managerBy: user.email }
                        : n
                )
                .filter((n) => n.supervisorApproved && n.managerApproved);

            const pubSnap = await get(ref(db, "reports/published"));
            if (pubSnap.exists()) {
                await set(ref(db, "reports/published/plannerNotes"), approvedNotes);
            }

            refreshData();
        } finally {
            setApprovingNoteId(null);
        }
    }

    


    return (
        <PortalLayout title="Site Manager">
            {loading &&
                <LoadingCones />}
            {error &&
                <p>{error}</p>}
            {!loading && !error && report && (
                <div className={styles.stack}>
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

                    <PlannerNotesCard
                        notes={plannerNotes}
                        actionRole="manager"
                        onApproveNote={handleApproveNote}
                        approvingId={approvingNoteId}
                    />

                    <section className={styles.card}>
                        <h3 className={styles.sectionTitle}>Approve &amp; Issue Report</h3>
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

                        {!allSafetySigned && (
                            <p>Blocked: Safety Officer must acknowledge all safety items first.</p>
                        )}
                        {allSafetySigned && hasUnresolved && (
                            <p>Notice: Unresolved conflicts or open questions remain. Summarize status in your note before issuing.</p>
                        )}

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

                        {statusMsg && <p>{statusMsg}</p>}
                    </section>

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