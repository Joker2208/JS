// Import React hooks, Firebase database helpers, UI layout/loader, contexts, and rule extractor
import { useContext, useEffect, useState } from "react"
import { get, ref,  set, push } from "firebase/database"
import { db } from "../firebase"
import PortalLayout from "../components/PortalLayout"
import LoadingCones from "../components/LoadingCones"
import { DataContext } from "../context/DataContext"
import { extractByRules } from "../utils/ruleExtractor"
import styles from "../styles/portal.module.scss"
import { AuthContext } from "../context/AuthContext"

// Safety Officer portal: displays verbatim safety hazards and records mandatory sign-offs
const SafetyPage = () => {
    // Read shared internal data, loading state, error state, and logged-in Safety Officer user
    const { data, loading, error } = useContext(DataContext);
    const { user } = useContext(AuthContext);
    // Extract safety items from siteData using deterministic rules
    let report = null;
    if (data) {
        report = extractByRules(data)
    }

    // Map of { itemId: signoffEntry } loaded from reports/safetySignoffs
    const [signoffs, setSignoffs] = useState({});
    // Tracks which safety item is currently being saved to Firebase
    const [savingId, setSavingId] = useState(null);
    // Load existing Safety Officer acknowledgements once when page opens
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

    // Saves named Safety Officer acknowledgement to reports/safetySignoffs and append-only auditLog
    async function handleAcknowledge(item) {
        setSavingId(item.id);

        // Record who signed off, when, and for which safety item ID
        const entry = {
            acknowledgedBy: user.email,
            acknowledgedAt: new Date().toISOString(),
            itemId: item.id,
        };

        try {
            // Save sign-off under reports/safetySignoffs/{itemId} (Manager checks this before issuing report)
            await set(ref(db, "reports/safetySignoffs/" + item.id), entry);

            // Append immutable log entry to auditLog
            await push(ref(db, "auditLog"), {
                action: "safety_acknowledged",
                actor: user.email,
                role: "safety",
                itemId: item.id,
                timestamp: entry.acknowledgedAt,
            });

            // Update local React state immediately so the button flips to "Acknowledged by..."
            setSignoffs((current) => ({ ...current, [item.id]: entry }));
        } catch {
            // Leave item pending if write fails
        } finally {
            setSavingId(null);
        }
    }

    return (
        <PortalLayout title="Safety Officer">
            {/* Show loading indicator while DataContext fetches siteData */}
            {loading &&
                <LoadingCones />}

            {/* Show error message if fetch failed */}
            {error &&
                <p>{error}</p>}

            {/* Display verbatim safety hazards once data is ready */}
            {!loading && !error && report &&
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h3 className={styles.sectionTitle}>Safety Observations (Verbatim)</h3>
                        <p className={styles.cardHint}>Preserved word-for-word internally · PII redacted before client release</p>
                    </div>
                    <ul className={styles.itemList}>
                        {/* Loop through every safety observation and unverified injury rumour */}
                        {report.safety.map((item) => (
                            <li key={item.id} className={styles.itemRow}>
                                {/* Top row: severity status badge + sender + source chips */}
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

                                {/* Verbatim quote shown unedited internally so no safety nuance is lost */}
                                <div className={styles.verbatim}>{item.verbatim}</div>

                                {/* Action button shown only until Safety Officer acknowledges this item */}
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
            }
        </PortalLayout>
    )
}

export default SafetyPage