// Import React hooks, Firebase write helpers, shared UI components, contexts, and rule extractor
import { useContext, useState } from "react"
import { push, ref, update } from "firebase/database"
import { db } from "../firebase"
import PortalLayout from "../components/PortalLayout"
import LoadingCones from "../components/LoadingCones"
import PlannerNotesCard from "../components/PlannerNotesCard"
import { AuthContext } from "../context/AuthContext"
import { DataContext } from "../context/DataContext"
import { extractByRules } from "../utils/ruleExtractor"
import styles from "../styles/portal.module.scss"

// Site Supervisor portal: views daily progress/planned items, posts live updates, and approves planner notes
const SupervisorPage = () => {
    // Pull merged Firebase siteData, loading/error flags, refresh trigger, and plannerNotes
    const { data, loading, error, refreshData, plannerNotes } = useContext(DataContext);
    // Read current signed-in Supervisor's email for audit logging
    const { user } = useContext(AuthContext);
    // Form state for posting a new live field message
    const [sender, setSender] = useState("Plumbing supv");
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);
    // Tracks which planner note ID is currently waiting on an approval write
    const [approvingNoteId, setApprovingNoteId] = useState(null);

    // Run deterministic rule extraction whenever siteData is available
    let report = null
    if(data){
      report = extractByRules(data)
    }

    // Saves a new supervisor field message under reports/liveUpdates (D-015) and reloads data
    async function handleAddUpdate(e) {
      e.preventDefault();
      setSaving(true);
      try {
        // Append new field update with unique LIVE-* ID so DataContext merges it into messages
        await push(ref(db, "reports/liveUpdates"), {
          msg_id: "LIVE-" + Date.now(),
          date: "2026-12-09",
          sender,
          text,
        });
        // Reset message box and trigger DataContext re-fetch so progress/gaps update live
        setText("");
        refreshData();
      } finally {
        setSaving(false);
      }
    }

    // Marks a planner note as supervisor-approved and records the action in auditLog (D-019)
    async function handleApproveNote(note) {
      // Guard: skip if note object has no Firebase key
      if (!note?.id) return;
      setApprovingNoteId(note.id);
      try {
        // Step 1 approval: unlock Manager review on this planner note
        await update(ref(db, `reports/plannerNotes/${note.id}`), {
          supervisorApproved: true,
          supervisorBy: user.email,
        });
        // Write append-only audit trail entry for accountability
        await push(ref(db, "auditLog"), {
          action: "planner_note_supervisor_approved",
          actor: user.email,
          role: "supervisor",
          itemId: note.id,
          note: note.text,
          timestamp: new Date().toISOString(),
        });
        // Reload DataContext so UI reflects the approved badge immediately
        refreshData();
      } finally {
        setApprovingNoteId(null);
      }
    }

  return (
    <PortalLayout title="Site Supervisor">
       {/* Show animated cones while siteData loads */}
       {loading && 
       <LoadingCones /> }

       {/* Show Firebase fetch error if something went wrong */}
       {error &&
       <p>{error}</p>}

       {/* Render Supervisor cards once data is loaded and rule report is ready */}
       {!loading && !error && report &&
       <div className={styles.stack}>
        {/* Top summary counters across all 6 loaded CSV datasets */}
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

        {/* 2-column logbook row: Completed Progress today alongside Planned Tomorrow */}
        <div className={styles.twoCol}>
          {/* Completed tasks extracted today with linked source IDs (e.g., M001, P101) */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Progress Today</h3>
              <span className={styles.badgeSuccess}>{report.progress.length} recorded</span>
            </div>
            <ul className={styles.itemList}>
              {report.progress.map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <span className={styles.itemTitle}>{item.text}</span>
                  <div className={styles.meta}>
                    <span>{item.sender}</span>
                    {/* Render each supporting evidence ID as a monospace chip */}
                    {item.sources.map((src) => (
                      <span key={src} className={styles.sourcePill}>{src}</span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Next-day planned activities including translated Hinglish voice notes (E1) */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Planned Tomorrow</h3>
              <span className={styles.badgeNeutral}>{report.planned.length} scheduled</span>
            </div>
            <ul className={styles.itemList}>
              {report.planned.map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <span className={styles.itemTitle}>{item.text}</span>
                  <div className={styles.meta}>
                    <span>{item.sender}</span>
                    {item.sources.map((src) => (
                      <span key={src} className={styles.sourcePill}>{src}</span>
                    ))}
                  </div>
                  {/* If translated from Hinglish (T002), show the original transcript below */}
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

        {/* Shared Planner Notes card with Supervisor "Approve Note" button */}
        <PlannerNotesCard
          notes={plannerNotes}
          actionRole="supervisor"
          onApproveNote={handleApproveNote}
          approvingId={approvingNoteId}
        />
       </div>
       }

       {/* Form allowing Supervisor to post live site updates for any trade */}
       <section className={styles.card}>
         <div className={styles.cardHeader}>
           <h3 className={styles.sectionTitle}>Add Site Update</h3>
           <p className={styles.cardHint}>Saved live and merged into today&apos;s site messages</p>
         </div>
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