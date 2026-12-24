import { FormEvent, useState } from "react";
import { useAppSelector } from "../../store/hooks";
import { ref, push, serverTimestamp } from "firebase/database";
import { db } from "../../firebase";
import { selectActiveSite, selectActiveSiteId } from "../../store/siteSlice";
import styles from "../../styles/portal.module.scss"

const SiteProgressCard = () => {
    const todayDate = new Date().toISOString().slice(0,10);
    const user = useAppSelector((state) => state.auth.user);
    const role = useAppSelector((state) => state.auth.role);
    const displayName = useAppSelector((state) => state.auth.displayName);
    const activeSiteId = useAppSelector(selectActiveSiteId);
    const activeSite = useAppSelector(selectActiveSite);
    const siteProgress = useAppSelector((state) => state.data.siteProgress);

    const [selectedDate, setSelectedDate] = useState(todayDate);
    const [trade, setTrade] = useState("General");
    const [ workersCount, setWorkersCount]= useState("");
    const [activity, setActivity] = useState("");
    const [percentComplete, setPercentComplete] = useState("");
    const [status, setStatus] = useState("On Track");
    const [saving, setSaving] = useState(false);

    async function handleAddProgress(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const cleanActivity = activity.trim();
        const canLogProgress = role === "supervisor" || role === "manager";
        if (!cleanActivity || !activeSiteId || !canLogProgress) {
            return;
        }
        setSaving(true);
        try {
            await push(ref(db, `siteContent/${activeSiteId}/progress`), {
                date: selectedDate,
                trade,
                workersCount: Number(workersCount) || 0,
                activity: cleanActivity,
                percentComplete: Math.min(100,Math.max(0, Number(percentComplete) || 0)),
                status,
                loggedBy: displayName || user?.email || "",
                createdAt: serverTimestamp(),
            })
            setWorkersCount("");
            setActivity("");
            setPercentComplete("");
        }
        finally {
            setSaving(false);
        }
    }

    if (!activeSiteId) {
        return null;
    }

    const dayEntries = siteProgress.filter((item) => (item.date || todayDate) === selectedDate);
    const totalWorkers = dayEntries.reduce((sum, item) => sum + (Number(item.workersCount) || 0), 0);
    const avgProgress =
        dayEntries.length > 0
            ? Math.round(dayEntries.reduce((sum, item) => sum + (Number(item.percentComplete) || 0), 0) / dayEntries.length)
            : 0;

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h3 className={styles.sectionTitle}>Daily Attendance &amp; Progress — {activeSite?.name}</h3>
                    <p className={styles.cardHint}>Real-time trade headcount and work progress by date</p>
                </div>
                <div className={styles.meta}>
                    <label className={styles.meta} style={{ gap: 6 }}>
                        <span>Date:</span>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            style={{
                                padding: "5px 8px",
                                borderRadius: "6px",
                                border: "1px solid var(--color-border-strong)",
                                background: "var(--color-bg-subtle)",
                                color: "var(--color-text)",
                                font: "inherit",
                            }}
                        />
                    </label>
                </div>
            </div>

            <ul className={styles.statsGrid} style={{ marginBottom: 14 }}>
                <li className={styles.statCard}>
                    <span className={styles.statLabel}>Workers ({selectedDate})</span>
                    <span className={styles.statValue}>{totalWorkers}</span>
                </li>
                <li className={styles.statCard}>
                    <span className={styles.statLabel}>Avg Completion</span>
                    <span className={styles.statValue}>{avgProgress}%</span>
                </li>
            </ul>

            {(role === "supervisor" || role === "manager") && (
                <form className={styles.formRow} onSubmit={handleAddProgress}>
                    <select value={trade} onChange={(e) => setTrade(e.target.value)}>
                        <option value="General">General</option>
                        <option value="Concrete">Concrete</option>
                        <option value="Plumbing">Plumbing</option>
                        <option value="Electrical">Electrical</option>
                        <option value="Safety">Safety</option>
                    </select>
                    <input
                        type="number"
                        min="0"
                        value={workersCount}
                        onChange={(e) => setWorkersCount(e.target.value)}
                        placeholder="Workers"
                    />
                    <input
                        type="text"
                        value={activity}
                        onChange={(e) => setActivity(e.target.value)}
                        placeholder="Work activity (e.g. Slab pour)"
                        required
                    />
                    <input
                        type="number"
                        min="0"
                        max="100"
                        value={percentComplete}
                        onChange={(e) => setPercentComplete(e.target.value)}
                        placeholder="% done"
                    />
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="On Track">On Track</option>
                        <option value="Delayed">Delayed</option>
                        <option value="Completed">Completed</option>
                    </select>
                    <button type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Log Progress"}
                    </button>
                </form>
            )}

            {dayEntries.length === 0 ? (
                <p className={styles.emptyState}>No attendance or progress logged for {selectedDate}.</p>
            ) : (
                <div className={styles.tableWrap} style={{ marginTop: 12 }}>
                    <table className={styles.dataTable}>
                        <thead>
                            <tr>
                                <th>Trade</th>
                                <th>Workers</th>
                                <th>Activity</th>
                                <th>Progress</th>
                                <th>Status</th>
                                <th>Logged By</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dayEntries.map((row) => (
                                <tr key={row.id}>
                                    <td><strong>{row.trade}</strong></td>
                                    <td className={styles.numCell}>{row.workersCount ?? 0}</td>
                                    <td>{row.activity}</td>
                                    <td className={styles.numCell}>{row.percentComplete ?? 0}%</td>
                                    <td>
                                        <span
                                            className={
                                                row.status === "Completed"
                                                    ? styles.badgeSuccess
                                                    : row.status === "Delayed"
                                                    ? styles.badgeDanger
                                                    : styles.badgeWarning
                                            }
                                        >
                                            {row.status}
                                        </span>
                                    </td>
                                    <td>{row.loggedBy || "Team"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

export default SiteProgressCard