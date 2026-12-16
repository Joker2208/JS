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
  const { data, loading, error } = useContext(DataContext);
  const { user } = useContext(AuthContext);

  const [llmResult, setLlmResult] = useState(null);
  const [evalResult, setEvalResult] = useState(null);
  const [comparing, setComparing] = useState(false);

  // Planner Notes state
  const [notes, setNotes] = useState([]);
  const [saving, setSaving] = useState(false);

  let report = null;
  if (data) {
    report = extractByRules(data);
  }

  // Listen to planner notes live from Firebase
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

  // Saves a new planner note (starting unapproved for both Supervisor & Manager) and logs it to auditLog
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

  // Runs simulated Mock-LLM extraction and compares its accuracy against the Rule Engine (D-018)
  async function handleRunComparison() {
    setComparing(true);
    try {
      const extract = await extractByMockLlm(data);
      const evaluate = evaluateExtraction(report, extract);
      setLlmResult(extract);
      setEvalResult(evaluate);
    } catch {
      //
    } finally {
      setComparing(false);
    }
  }

  return (
    <PortalLayout title="Project Planner">
      {loading && <LoadingCones />}
      {error && <p>{error}</p>}
      {!loading && !error && report && (
        <div className={styles.stack}>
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

          <PlannerNotesCard
            notes={notes}
            onAddNote={handleAddNote}
            saving={saving}
          />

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

            {evalResult && llmResult && (
              <div className={styles.stack}>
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