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
                // empty if read fails
            }
        }
        safetySignoff()
    }, [])

    // Saves named Safety Officer acknowledgement to reports/safetySignoffs and append-only auditLog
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
            // empty if acknowledgement fails
        } finally {
            setSavingId(null);
        }
    }

    return (
        <PortalLayout title="Safety Officer">
            {loading &&
                <LoadingCones />}

            {error &&
                <p>{error}</p>}

            {!loading && !error && report &&
                <section className={styles.card}>
                    <h3 className={styles.sectionTitle}>Safety Observations (Verbatim)</h3>
                    <ul className={styles.itemList}>
                        {report.safety.map((item) => (
                            <li key={item.id} className={styles.itemRow}>
                                <div className={styles.meta}>
                                    <span>{item.severity}</span>
                                    <span>{item.status}</span>
                                    <span>{item.sender}</span>
                                    {item.sources.map((src) => (
                                        <span key={src} className={styles.sourcePill}>{src}</span>
                                    ))}
                                </div>

                                <div className={styles.verbatim}>{item.verbatim}</div>

                                <div>
                                    {signoffs[item.id]
                                        ? "Acknowledged by " + signoffs[item.id].acknowledgedBy
                                        : "Pending Safety Officer acknowledgement"}
                                    {!signoffs[item.id] && (
                                        <button
                                            type="button"
                                            onClick={() => handleAcknowledge(item)}
                                            disabled={savingId === item.id}
                                        >
                                            {savingId === item.id ? "Saving..." : "Acknowledge & Sign Off"}
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            }
        </PortalLayout>
    )
}

export default SafetyPage