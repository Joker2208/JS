// ARCHIVED BACKUP — Original PlannerPage.jsx with commented-out legacy CSV code.
// Preserved for reference only; not imported or bundled by the app.

// Import React hooks, Firebase live listener/push helpers, UI components, contexts, and pipeline tools
// import { useContext, useState, useEffect } from "react";
// import { ref, push, onValue } from "firebase/database";
// import { db } from "../firebase";
import PortalLayout from "../components/PortalLayout";
// import LoadingCones from "../components/LoadingCones";
// import PlannerNotesCard from "../components/PlannerNotesCard";
import SiteUpdatesCard from "../components/SiteUpdatesCard";
import SiteProgressCard from "../components/SiteProgressCard";
import SiteMediaCard from "../components/SiteMediaCard";
import SiteMapCard from "../components/SiteMapCard";
// import { DataContext } from "../context/DataContext";
// import { AuthContext } from "../context/AuthContext";
// import { extractByRules } from "../utils/ruleExtractor";
import styles from "../styles/portal.module.scss";
// import { extractByMockLlm } from "../utils/mockLlmExtractor";
// import { evaluateExtraction } from "../utils/evaluateExtraction";

// Project Planner portal: real-time per-site updates, media, and site map
const PlannerPage = () => {
  /* Legacy CSV audit/schedule/plannerNotes logic commented out (preserved if needed later)
  const { data, loading, error } = useContext(DataContext);
  const { user } = useContext(AuthContext);

  const [notes, setNotes] = useState([]);
  const [saving, setSaving] = useState(false);

  let report = null;
  if (data) {
    report = extractByRules(data);
  }

  useEffect(() => {
    const notesRef = ref(db, "reports/plannerNotes");
    const unsubscribe = onValue(notesRef, (snapshot) => {
      const value = snapshot.val();
      if (!value) {
        setNotes([]);
        return;
      }
      const list = Object.entries(value).map(([id, note]) => ({ id, ...note }));
      list.sort((a, b) => b.createdAt - a.createdAt);
      setNotes(list);
    });
    return () => unsubscribe();
  }, []);

  async function handleAddNote(text) {
    setSaving(true);
    try {
      const createdAt = Date.now();
      await push(ref(db, "reports/plannerNotes"), {
        text,
        author: user.email,
        createdAt,
        supervisorApproved: false,
        supervisorBy: null,
        managerApproved: false,
        managerBy: null,
      });
      await push(ref(db, "auditLog"), {
        action: "planner_note_added",
        actor: user.email,
        role: "planner",
        note: text,
        timestamp: new Date(createdAt).toISOString(),
      });
      return true;
    } catch {
      return false;
    } finally {
      setSaving(false);
    }
  }
  */

  return (
    <PortalLayout title="Project Planner">
      <div className={styles.stack}>
        {/* Real-time per-site updates, media, and map */}
        <SiteUpdatesCard />
        <SiteProgressCard />
        <SiteMediaCard />
        <SiteMapCard />
      </div>
      {/* Legacy CSV audit issues, silent gaps, schedule table, and PlannerNotesCard commented out */}
    </PortalLayout>
  );
};

export default PlannerPage;
