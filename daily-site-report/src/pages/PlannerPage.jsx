// Import React hooks, Firebase live listener/push helpers, UI components, contexts, and pipeline tools
import { useContext, useState, useEffect } from "react";
import { ref, push, onValue } from "firebase/database";
import { db } from "../firebase";
import PortalLayout from "../components/PortalLayout";
import LoadingCones from "../components/LoadingCones";
import PlannerNotesCard from "../components/PlannerNotesCard";
import { DataContext } from "../context/DataContext";
import { AuthContext } from "../context/AuthContext";
import { extractByRules } from "../utils/ruleExtractor";
import styles from "../styles/portal.module.scss";
import { extractByMockLlm } from "../utils/mockLlmExtractor";
import { evaluateExtraction } from "../utils/evaluateExtraction";

// Project Planner portal: shows data audit issues, silent gaps, schedule vs actual (E3), planner notes, and AI benchmark
const PlannerPage = () => {
  // Read shared siteData and user identity
  const { data, loading, error } = useContext(DataContext);
  const { user } = useContext(AuthContext);

  // State for Rule Engine vs Mock-LLM benchmark comparison
  const [llmResult, setLlmResult] = useState(null);
  const [evalResult, setEvalResult] = useState(null);
  const [comparing, setComparing] = useState(false);

  // Live-synced list of Planner Notes and save spinner state
  const [notes, setNotes] = useState([]);
  const [saving, setSaving] = useState(false);

  // Build deterministic report whenever siteData is ready
  let report = null;
  if (data) {
    report = extractByRules(data);
  }

  // Subscribe to reports/plannerNotes in real time so approval status updates live without manual refresh
  useEffect(() => {
    const notesRef = ref(db, "reports/plannerNotes");
    const unsubscribe = onValue(notesRef, (snapshot) => {
      const value = snapshot.val();
      // If no notes exist in DB, clear list
      if (!value) {
        setNotes([]);
        return;
      }
      // Convert Firebase object map into array with IDs and sort newest-first
      const list = Object.entries(value).map(([id, note]) => ({ id, ...note }));
      list.sort((a, b) => b.createdAt - a.createdAt);
      setNotes(list);
    });
    // Detach Firebase listener when PlannerPage unmounts
    return () => unsubscribe();
  }, []);

  // Saves a new planner note (starting unapproved for both Supervisor & Manager) and logs it to auditLog
  async function handleAddNote(text) {
    setSaving(true);
    try {
      const createdAt = Date.now();
      // Write new note with both approval gates initially set to false (D-019)
      await push(ref(db, "reports/plannerNotes"), {
        text,
        author: user.email,
        createdAt,
        supervisorApproved: false,
        supervisorBy: null,
        managerApproved: false,
        managerBy: null,
      });
      // Record note creation in immutable auditLog
      await push(ref(db, "auditLog"), {
        action: "planner_note_added",
        actor: user.email,
        role: "planner",
        note: text,
        timestamp: new Date(createdAt).toISOString(),
      });
      return true;
    } catch {
      // Return false so PlannerNotesCard preserves input text on failure
      return false;
    } finally {
      setSaving(false);
    }
  }

  // Runs simulated Mock-LLM extraction and compares its accuracy against the Rule Engine (D-018)
  async function handleRunComparison() {
    setComparing(true);
    try {
      // Wait for simulated LLM pass (~450ms) and score both pipelines across 9 checks
      const extract = await extractByMockLlm(data);
      const evaluate = evaluateExtraction(report, extract);
      setLlmResult(extract);
      setEvalResult(evaluate);
    } catch {
      // Keep previous comparison state if error occurs
    } finally {
      setComparing(false);
    }
  }

  return (
    <PortalLayout title="Project Planner">
      {/* Show loading animation while DataContext fetches siteData */}
      {loading && <LoadingCones />}
      {/* Show error message if Firebase read failed */}
      {error && <p>{error}</p>}
      {/* Render all Planner sections once report is ready */}
      {!loading && !error && report && (
        <div className={styles.stack}>
          {/* Card 1: Duplicate messages (M005) and quarantined photos (P102, P103) */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Data Quality Issues</h3>
            <ul className={styles.itemList}>
              {report.issues.map((item) => (
                <li key={item.id} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{item.id}</span>
                    <span>{item.type}</span>
                  </div>
                  <strong>{item.reason}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Card 2: Scheduled trades with workers at gate but zero messages/photos (Plumbing A120) */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Silent Trade Gaps</h3>
            <ul className={styles.itemList}>
              {report.silentGaps.map((gap) => (
                <li key={gap.trade} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{gap.trade}</span>
                    <span>At gate {gap.gate_count}</span>
                  </div>
                  <strong>{gap.planned_activity}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Card 3: Extension E3 schedule comparison showing Planned vs Actual status + evidence IDs */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Schedule vs Actual</h3>
            <ul className={styles.itemList}>
              {report.scheduleComparison.map((row, idx) => (
                <li className={styles.itemRow} key={idx}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>
                      {row.activity_id}-{row.actualStatus}
                    </span>
                    <span className={styles.sourcePill}>{row.trade}</span>
                    {row.evidence.map((src) => (
                      <span key={src} className={styles.sourcePill}>
                        {src}
                      </span>
                    ))}
                  </div>
                  <strong>{row.planned_activity}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Card 4: Create Planner Notes that flow to Supervisor -> Manager -> Client */}
          <PlannerNotesCard
            notes={notes}
            onAddNote={handleAddNote}
            saving={saving}
          />

          {/* Card 5: Interactive Rule Engine vs Fake AI comparison benchmark (T7) */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Rule Engine vs Fake AI Comparison</h3>
            <div className={styles.formRow}>
              <button
                type="button"
                onClick={() => handleRunComparison()}
                disabled={comparing}
              >
                {comparing ? "Running..." : "Run AI Comparison"}
              </button>
            </div>

            {/* Only render scoreboard and check details after user clicks Run AI Comparison */}
            {evalResult && llmResult && (
              <div className={styles.stack}>
                {/* Overall percentage scoreboard */}
                <p>
                  <strong>
                    Rule Engine: {evalResult.ruleScore}/{evalResult.totalChecks} (
                    {evalResult.rulePercent}%)
                  </strong>
                  {" | "}
                  <strong>
                    Fake AI: {evalResult.llmScore}/{evalResult.totalChecks} (
                    {evalResult.llmPercent}%)
                  </strong>
                </p>

                {/* List specific errors made by Fake AI (blind count, invented unit, skipped Hinglish, etc.) */}
                <div>
                  <h4>AI Mistakes Caught</h4>
                  <ul className={styles.itemList}>
                    {llmResult.aiMistakes.map((err, idx) => (
                      <li key={idx} className={styles.itemRow}>
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Per-check Pass/Fail table comparing Rule Engine against Fake AI */}
                <div>
                  <h4>Check-by-Check Evaluation</h4>
                  <ul className={styles.itemList}>
                    {evalResult.checks.map((c, idx) => (
                      <li key={idx} className={styles.itemRow}>
                        <strong>{c.label}</strong>
                        <div className={styles.meta}>
                          <span className={styles.sourcePill}>
                            Rule Engine: {c.rulePassed ? "Pass" : "Fail"}
                          </span>
                          <span className={styles.sourcePill}>
                            Fake AI: {c.llmPassed ? "Pass" : "Fail"}
                          </span>
                        </div>
                        <span>{c.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </PortalLayout>
  );
};

export default PlannerPage;