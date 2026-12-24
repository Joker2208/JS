// ARCHIVED BACKUP — Original SupervisorPage.jsx with commented-out legacy CSV code.
// Preserved for reference only; not imported or bundled by the app.

// Import React hooks, Firebase write helpers, shared UI components, contexts, and rule extractor
// import { useContext, useState } from "react"
// import { push, ref, update } from "firebase/database"
// import { db } from "../firebase"
import PortalLayout from "../components/PortalLayout"
// import LoadingCones from "../components/LoadingCones"
// import PlannerNotesCard from "../components/PlannerNotesCard"
import SiteUpdatesCard from "../components/SiteUpdatesCard"
import SiteProgressCard from "../components/SiteProgressCard"
import SiteMediaCard from "../components/SiteMediaCard"
import SiteMapCard from "../components/SiteMapCard"
// import { AuthContext } from "../context/AuthContext"
// import { DataContext } from "../context/DataContext"
// import { extractByRules } from "../utils/ruleExtractor"
import styles from "../styles/portal.module.scss"

// Site Supervisor portal: live per-site updates, media uploads, and site map
const SupervisorPage = () => {
    /* Legacy CSV & single-site logic commented out (preserved if needed later)
    const { data, loading, error, refreshData, plannerNotes } = useContext(DataContext);
    const { user } = useContext(AuthContext);
    const [sender, setSender] = useState("Plumbing supv");
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);
    const [approvingNoteId, setApprovingNoteId] = useState(null);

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

    async function handleApproveNote(note) {
      if (!note?.id) return;
      setApprovingNoteId(note.id);
      try {
        await update(ref(db, `reports/plannerNotes/${note.id}`), {
          supervisorApproved: true,
          supervisorBy: user.email,
        });
        await push(ref(db, "auditLog"), {
          action: "planner_note_supervisor_approved",
          actor: user.email,
          role: "supervisor",
          itemId: note.id,
          note: note.text,
          timestamp: new Date().toISOString(),
        });
        refreshData();
      } finally {
        setApprovingNoteId(null);
      }
    }
    */

  return (
    <PortalLayout title="Site Supervisor">
       <div className={styles.stack}>
         {/* Real-time per-site updates, media uploads, and map */}
         <SiteUpdatesCard />
         <SiteProgressCard />
         <SiteMediaCard />
         <SiteMapCard />
       </div>

       {/* Legacy CSV stats/cards commented out (preserved in git history if needed later) */}
    </PortalLayout>
  )
}

export default SupervisorPage
