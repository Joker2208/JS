import { useContext, useState } from "react"
import { push, ref } from "firebase/database"
import { db } from "../firebase"
import PortalLayout from "../components/PortalLayout"
import LoadingCones from "../components/LoadingCones"
import { DataContext } from "../context/DataContext"
import { extractByRules } from "../utils/ruleExtractor"
import styles from "../styles/portal.module.scss"

const SupervisorPage = () => {
    const { data, loading, error, refreshData } = useContext(DataContext);
    const [sender, setSender] = useState("Plumbing supv");
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);

    let report = null
    if(data){
      report = extractByRules(data)
    }

    async function handleAddUpdate(e) {
      e.preventDefault();
      setSaving(true);
      try {
        await push(ref(db, "reports/liveUpdates"), {
          msg_id: "LIVE-" + Date.now(),
          date: "2026-12-09",
          sender,
          text,
        });
        setText("");
        refreshData();
      } finally {
        setSaving(false);
      }
    }

  return (
    <PortalLayout title="Site Supervisor">
       {loading && 
       <LoadingCones /> }

       {error &&
       <p>{error}</p>}

       {!loading && !error && report &&
       <div className={styles.stack}>
        <ul className={styles.statsGrid}>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Messages</span>
            <span className={styles.statValue}>{data.messages?.length}</span>
          </li>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Transcripts</span>
            <span className={styles.statValue}>{data.transcripts?.length}</span>
          </li>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Photos</span>
            <span className={styles.statValue}>{data.photos?.length}</span>
          </li>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Attendance</span>
            <span className={styles.statValue}>{data.attendance?.length}</span>
          </li>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Schedule</span>
            <span className={styles.statValue}>{data.schedule?.length}</span>
          </li>
          <li className={styles.statCard}>
            <span className={styles.statLabel}>Template</span>
            <span className={styles.statValue}>{data.report_template?.length}</span>
          </li>
        </ul>

        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Progress Today</h3>
          <ul className={styles.itemList}>
            {report.progress.map((item, idx) => (
              <li key={idx} className={styles.itemRow}>
                <strong>{item.text}</strong>
                <div className={styles.meta}>
                  <span>{item.sender}</span>
                  {item.sources.map((src) => (
                    <span key={src} className={styles.sourcePill}>{src}</span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Planned Tomorrow</h3>
          <ul className={styles.itemList}>
            {report.planned.map((item, idx) => (
              <li key={idx} className={styles.itemRow}>
                <strong>{item.text}</strong>
                <div className={styles.meta}>
                  <span>{item.sender}</span>
                  {item.sources.map((src) => (
                    <span key={src} className={styles.sourcePill}>{src}</span>
                  ))}
                </div>
                {item.verbatim && (
                  <div className={styles.verbatim}>
                    Original ({item.language}): &ldquo;{item.verbatim}&rdquo;
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
       </div>
       }

       <section className={styles.card}>
         <h3 className={styles.sectionTitle}>Add Site Update</h3>
         <form className={styles.formRow} onSubmit={handleAddUpdate}>
           <select value={sender} onChange={(e) => setSender(e.target.value)}>
             <option>Concrete supv</option>
             <option>Steel supv</option>
             <option>Cladding supv</option>
             <option>MEP supv</option>
             <option>Plumbing supv</option>
           </select>
           <input
             type="text"
             value={text}
             onChange={(e) => setText(e.target.value)}
             placeholder="Write update..."
             required
           />
           <button type="submit" disabled={saving}>
             Post Update
           </button>
         </form>
       </section>
    </PortalLayout>
  )
}

export default SupervisorPage