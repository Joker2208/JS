// ARCHIVED BACKUP — Original SafetyPage.jsx with commented-out legacy CSV code.
// Preserved for reference only; not imported or bundled by the app.

// Import React hooks, Firebase database helpers, UI layout/loader, contexts, and rule extractor
// import { useContext, useEffect, useState } from "react"
// import { get, ref,  set, push } from "firebase/database"
// import { db } from "../firebase"
import PortalLayout from "../components/PortalLayout"
// import LoadingCones from "../components/LoadingCones"
import SiteUpdatesCard from "../components/SiteUpdatesCard"
import SafetyOpsCard from "../components/SafetyOpsCard"
import SiteMediaCard from "../components/SiteMediaCard"
import SiteMapCard from "../components/SiteMapCard"
// import { DataContext } from "../context/DataContext"
// import { extractByRules } from "../utils/ruleExtractor"
import styles from "../styles/portal.module.scss"
// import { AuthContext } from "../context/AuthContext"

// Safety Officer portal: displays safety requests/approvals, live updates, media, and map
const SafetyPage = () => {
    /* Legacy CSV Safety Observations logic commented out (kept in case needed later)
    const { data, loading, error } = useContext(DataContext);
    const { user } = useContext(AuthContext);
    let report = null;
    if (data) {
        report = extractByRules(data)
    }

    const [signoffs, setSignoffs] = useState({});
    const [savingId, setSavingId] = useState(null);
    useEffect(() => {
        async function safetySignoff() {
            try {
                const address = ref(db, "reports/safetySignoffs");
                const snap = await get(address);
                if (snap.exists()) {
                    setSignoffs(snap.val());
                }
            } catch {
                // Keep empty signoffs map if initial read fails
            }
        }
        safetySignoff()
    }, [])

    async function handleAcknowledge(item) {
        setSavingId(item.id);

        const entry = {
            acknowledgedBy: user.email,
            acknowledgedAt: new Date().toISOString(),
            itemId: item.id,
        };

        try {
            await set(ref(db, "reports/safetySignoffs/" + item.id), entry);

            await push(ref(db, "auditLog"), {
                action: "safety_acknowledged",
                actor: user.email,
                role: "safety",
                itemId: item.id,
                timestamp: entry.acknowledgedAt,
            });

            setSignoffs((current) => ({ ...current, [item.id]: entry }));
        } catch {
            // Leave item pending if write fails
        } finally {
            setSavingId(null);
        }
    }
    */

    return (
        <PortalLayout title="Safety Officer">
            <div className={styles.stack}>
                {/* Real-time per-site updates, safety ops, media, and map */}
                <SiteUpdatesCard />
                <SafetyOpsCard />
                <SiteMediaCard />
                <SiteMapCard />
            </div>

            {/* Legacy CSV Safety Observations card commented out (kept in case needed later)
            {!loading && !error && report && (
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h3 className={styles.sectionTitle}>Safety Observations</h3>
                        <p className={styles.cardHint}>Preserved word-for-word internally · PII redacted before client release</p>
                    </div>
                    <ul className={styles.itemList}>
                        {report.safety.map((item) => (
                            <li key={item.id} className={styles.itemRow}>
                                <div className={styles.rowTop}>
                                    <div className={styles.meta}>
                                        <span className={item.status === "unverified" ? styles.badgeDanger : styles.badgeWarning}>
                                            {item.severity} · {item.status}
                                        </span>
                                        <span>{item.sender}</span>
                                        {item.sources.map((src) => (
                                            <span key={src} className={styles.sourcePill}>{src}</span>
                                        ))}
                                    </div>

                                    {signoffs[item.id] ? (
                                        <span className={styles.badgeSuccess}>
                                            Signed off by {signoffs[item.id].acknowledgedBy}
                                        </span>
                                    ) : (
                                        <span className={styles.badgeWarning}>Pending sign-off</span>
                                    )}
                                </div>

                                <div className={styles.verbatim}>{item.verbatim}</div>

                                {!signoffs[item.id] && (
                                    <div className={styles.formRow}>
                                        <button
                                            type="button"
                                            onClick={() => handleAcknowledge(item)}
                                            disabled={savingId === item.id}
                                        >
                                            {savingId === item.id ? "Saving..." : "Acknowledge & Sign Off"}
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            */}
        </PortalLayout>
    )
}

export default SafetyPage
