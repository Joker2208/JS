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
          {/* Top 2-column audit summary: Data Quality Issues alongside Silent Trade Gaps */}
          <div className={styles.twoCol}>
            {/* Card 1: Duplicate messages (M005) and quarantined photos (P102, P103) */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Data Quality Issues</h3>
                <span className={styles.badgeWarning}>{report.issues.length} quarantined</span>
              </div>
              <ul className={styles.itemList}>
                {report.issues.map((item) => (
                  <li key={item.id} className={styles.itemRow}>
                    <div className={styles.rowTop}>
                      <span className={styles.itemTitle}>{item.reason}</span>
                      <span className={styles.sourcePill}>{item.id}</span>
                    </div>
                    <div className={styles.meta}>
                      <span className={styles.badgeWarning}>{item.type}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Card 2: Scheduled trades with workers at gate but zero messages/photos (Plumbing A120) */}
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.sectionTitle}>Silent Trade Gaps</h3>
                <span className={styles.badgeDanger}>{report.silentGaps.length} silent</span>
              </div>
              <ul className={styles.itemList}>
                {report.silentGaps.map((gap) => (
                  <li key={gap.trade} className={styles.itemRow}>
                    <div className={styles.rowTop}>
                      <span className={styles.itemTitle}>{gap.planned_activity}</span>
                      <span className={styles.badgeDanger}>{gap.gate_count} at gate · 0 updates</span>
                    </div>
                    <div className={styles.meta}>
                      <span className={styles.sourcePill}>{gap.trade}</span>
                      <span className={styles.sourcePill}>{gap.activity_id}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Card 3: Extension E3 schedule comparison rendered as a clean structured table */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.sectionTitle}>Schedule vs Actual</h3>
              <p className={styles.cardHint}>Planned activities cross-checked against extracted site evidence</p>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Trade</th>
                    <th>Planned Activity</th>
                    <th>Actual Status</th>
                    <th>Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {report.scheduleComparison.map((row, idx) => (
                    <tr key={idx}>
                      <td className={styles.monoCell}>{row.activity_id}</td>
                      <td>{row.trade}</td>
                      <td>{row.planned_activity}</td>
                      <td>
                        <span
                          className={
                            row.actualStatus === "Completed"
                              ? styles.badgeSuccess
                              : row.actualStatus === "Delayed" || row.actualStatus.includes("No update")
                              ? styles.badgeDanger
                              : styles.badgeWarning
                          }
                        >
                          {row.actualStatus}
                        </span>
                      </td>
                      <td>
                        <div className={styles.meta}>
                          {row.evidence.length > 0 ? (
                            row.evidence.map((src) => (
                              <span key={src} className={styles.sourcePill}>
                                {src}
                              </span>
                            ))
                          ) : (
                            <span>—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Card 4: Create Planner Notes that flow to Supervisor -> Manager -> Client */}
          <PlannerNotesCard
            notes={notes}
            onAddNote={handleAddNote}
            saving={saving}
          />

          {/* Card 5: Interactive Rule Engine vs Fake AI comparison benchmark (T7) */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.sectionTitle}>Rule Engine vs Fake AI Comparison</h3>
                <p className={styles.cardHint}>Benchmarks deterministic extraction against simulated LLM mistakes</p>
              </div>
              <div className={styles.formRow}>
                <button
                  type="button"
                  onClick={() => handleRunComparison()}
                  disabled={comparing}
                >
                  {comparing ? "Running..." : "Run AI Comparison"}
                </button>
              </div>
            </div>

            {/* Only render scoreboard and check details after user clicks Run AI Comparison */}
            {evalResult && llmResult && (
              <div className={styles.stack}>
                {/* Side-by-side accuracy score cards */}
                <div className={styles.scoreGrid}>
                  <div className={styles.scoreBox}>
                    <span>Rule Engine Accuracy</span>
                    <span className={styles.badgeSuccess}>
                      {evalResult.ruleScore}/{evalResult.totalChecks} ({evalResult.rulePercent}%)
                    </span>
                  </div>
                  <div className={styles.scoreBox}>
                    <span>Fake AI Prototype</span>
                    <span className={styles.badgeDanger}>
                      {evalResult.llmScore}/{evalResult.totalChecks} ({evalResult.llmPercent}%)
                    </span>
                  </div>
                </div>

                {/* List specific errors made by Fake AI (blind count, invented unit, skipped Hinglish, etc.) */}
                <div>
                  <h4 className={styles.subHeading}>AI Mistakes Caught</h4>
                  <ul className={styles.itemList}>
                    {llmResult.aiMistakes.map((err, idx) => (
                      <li key={idx} className={styles.itemRow}>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Per-check Pass/Fail comparison table */}
                <div>
                  <h4 className={styles.subHeading}>Check-by-Check Evaluation</h4>
                  <div className={styles.tableWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Evaluation Check</th>
                          <th>Rule Engine</th>
                          <th>Fake AI</th>
                          <th>Why It Matters</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evalResult.checks.map((c, idx) => (
                          <tr key={idx}>
                            <td><strong>{c.label}</strong></td>
                            <td>
                              <span className={c.rulePassed ? styles.badgeSuccess : styles.badgeDanger}>
                                {c.rulePassed ? "Pass" : "Fail"}
                              </span>
                            </td>
                            <td>
                              <span className={c.llmPassed ? styles.badgeSuccess : styles.badgeDanger}>
                                {c.llmPassed ? "Pass" : "Fail"}
                              </span>
                            </td>
                            <td>{c.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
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