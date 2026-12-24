import { useState, useEffect, FormEvent } from "react";
import { useAppSelector } from "../store/hooks";
import { get, push, ref, set } from "firebase/database";
import { selectActiveSite, selectActiveSiteId } from "../store/siteSlice";
import PortalLayout from "../components/layout/PortalLayout";
import SiteUpdatesCard from "../components/site/SiteUpdatesCard";
import SiteProgressCard from "../components/site/SiteProgressCard";
import SafetyOpsCard from "../components/site/SafetyOpsCard";
import SiteMediaCard from "../components/site/SiteMediaCard";
import SiteMapCard from "../components/site/SiteMapCard";
import styles from "../styles/portal.module.scss";
import { db } from "../firebase";
import type { AuditEntry } from "../types/models";

// Keeps only the earliest (original) audit entry for each unique action, actor, role, and item/note
function keepOriginalAuditEntries(entries: AuditEntry[]) {
    const chronological = [...entries].sort(
        (a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime()
    );
    const seen = new Set();
    const originals = [];

    for (const entry of chronological) {
        const key = `${entry.action || ""}|${entry.actor || ""}|${entry.role || ""}|${entry.itemId || ""}|${(entry.note || "").trim().toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        originals.push(entry);
    }

    return originals.reverse();
}

// Site Manager portal: reviews site updates/progress, approves safety requests & media, issues site report, and views audit log
const ManagerPage = () => {
    const siteUpdates = useAppSelector((state) => state.data.siteUpdates);
    const siteProgress = useAppSelector((state) => state.data.siteProgress);
    const safetyMeasures = useAppSelector((state) => state.data.safetyMeasures);
    const user = useAppSelector((state) => state.auth.user);
    const displayName = useAppSelector((state) => state.auth.displayName);
    const activeSiteId = useAppSelector(selectActiveSiteId);
    const activeSite = useAppSelector(selectActiveSite);

    const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
    const [managerNote, setManagerNote] = useState("");
    const [issuing, setIssuing] = useState(false);
    const [statusMsg, setStatusMsg] = useState("");

    useEffect(() => {
        async function loadAudit() {
            try {
                const auditSnap = await get(ref(db, "auditLog"));
                if (auditSnap.exists()) {
                    setAuditEntries(keepOriginalAuditEntries(Object.values(auditSnap.val()) as AuditEntry[]));
                }
            } catch {
                // Keep empty audit entries if initial read fails
            }
        }
        loadAudit();
    }, []);

    const pendingSafetyMeasures = safetyMeasures.filter((m) => !m.approved);
    const allSafetyApproved = pendingSafetyMeasures.length === 0;

    // Publishes real-time per-site report to siteContent/{activeSiteId}/published and logs to auditLog
    async function handleApproveAndIssue(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeSiteId || !allSafetyApproved || !managerNote.trim()) return;

        setIssuing(true);
        setStatusMsg("");
        const approvedAt = new Date().toISOString();
        const reportDate = approvedAt.slice(0, 10);
        const dayProgress = siteProgress.filter((p) => (p.date || reportDate) === reportDate);

        const publishedPayload = {
            reportDate,
            siteName: activeSite?.name || "Project Site",
            approvedBy: displayName || user?.email || "Site Manager",
            approvedAt,
            managerNote: managerNote.trim(),
            labourAndProgress: dayProgress.map((p) => ({
                trade: p.trade,
                workersCount: Number(p.workersCount) || 0,
                activity: p.activity,
                percentComplete: Number(p.percentComplete) || 0,
                status: p.status,
            })),
            publicUpdates: siteUpdates
                .filter((u) => !u.sensitive)
                .map((u) => ({
                    text: u.text,
                    authorName: u.authorName || u.authorEmail || "",
                    authorRole: u.authorRole || "",
                    createdAt: u.createdAt || null,
                })),
            safetySummary: safetyMeasures.map((m) => ({
                id: m.id,
                title: m.title,
                decision: m.decision || "",
                approvedBy: m.approvedBy || "Safety Officer",
            })),
        };

        try {
            await set(ref(db, `siteContent/${activeSiteId}/published`), publishedPayload);

            const auditEntry = {
                action: "report_approved_issued",
                actor: displayName || user?.email || "Site Manager",
                role: "manager",
                note: `${activeSite?.name || activeSiteId}: ${managerNote.trim()}`,
                timestamp: approvedAt,
            };
            await push(ref(db, "auditLog"), auditEntry);
            setAuditEntries((prev) => keepOriginalAuditEntries([...prev, auditEntry]));
            setManagerNote("");
            setStatusMsg(`Published daily report for ${activeSite?.name || "site"} to Client portal.`);
        } catch (err) {
            setStatusMsg("Failed to publish report: " + (err instanceof Error ? err.message : String(err)));
        } finally {
            setIssuing(false);
        }
    }

    return (
        <PortalLayout title="Site Manager">
            <div className={styles.stack}>
                {/* Real-time per-site updates, attendance/progress, safety ops, media, and map */}
                <SiteUpdatesCard />
                <SiteProgressCard />
                <SafetyOpsCard />
                <SiteMediaCard />
                <SiteMapCard />

                {/* Live Approve & Issue Report for active site */}
                {activeSiteId && (
                    <section className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h3 className={styles.sectionTitle}>Approve &amp; Issue Report — {activeSite?.name}</h3>
                            <span className={allSafetyApproved ? styles.badgeSuccess : styles.badgeDanger}>
                                {allSafetyApproved
                                    ? "Ready to issue"
                                    : `${pendingSafetyMeasures.length} safety measure(s) pending`}
                            </span>
                        </div>

                        {!allSafetyApproved && (
                            <p className={styles.calloutDanger}>
                                Blocked: Safety Officer must verify and approve all pending safety measures first.
                            </p>
                        )}

                        <form className={styles.formRow} onSubmit={handleApproveAndIssue}>
                            <input
                                type="text"
                                value={managerNote}
                                onChange={(e) => setManagerNote(e.target.value)}
                                placeholder="Add manager summary note for Client..."
                                required
                            />
                            <button type="submit" disabled={issuing || !allSafetyApproved}>
                                {issuing ? "Issuing..." : "Approve & Issue"}
                            </button>
                        </form>

                        {statusMsg && (
                            <p className={statusMsg.startsWith("Failed") ? styles.calloutDanger : styles.calloutSuccess}>
                                {statusMsg}
                            </p>
                        )}
                    </section>
                )}

                {/* Reverse-chronological deduplicated audit log table */}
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
        </PortalLayout>
    );
};

export default ManagerPage;
