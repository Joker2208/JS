// Import React hooks, Firebase read helpers, UI layout/loader/notes card, and SCSS styles
import { useEffect, useState } from "react";
import { get, ref } from "firebase/database";
import { db } from "../firebase";
import PortalLayout from "../components/PortalLayout";
import LoadingCones from "../components/LoadingCones";
import PlannerNotesCard from "../components/PlannerNotesCard";
import styles from "../styles/portal.module.scss";

// Client Viewer portal: reads only Manager-approved, PII-redacted reports/published and supports Print/PDF (D-016)
const ClientPage = () => {
  // Holds published report payload from reports/published (null if Manager has not issued yet)
  const [published, setPublished] = useState(null);
  // Tracks initial Firebase read
  const [loading, setLoading] = useState(true);
  // Holds any Firebase read error
  const [error, setError] = useState(null);

  // Fetch reports/published once on mount (Client does NOT read raw internal siteData)
  useEffect(() => {
    async function finalReport() {
      try {
        const address = ref(db, "reports/published");
        const snap = await get(address);
        // Save report if Manager already issued it, otherwise keep null for pending banner
        if (snap.exists()) {
          setPublished(snap.val());
        } else {
          setPublished(null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    finalReport();
  }, []);

  return (
    <PortalLayout title="Client">
      {/* Show loading animation while reading reports/published */}
      {loading && <LoadingCones />}
      {/* Show error message if fetch failed */}
      {error && <p>{error}</p>}

      {/* Waiting state shown before the Site Manager presses Approve & Issue */}
      {!loading && !error && !published && (
        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Pending Report Approval</h3>
          <p>The Site Manager has not approved and issued today&apos;s report yet.</p>
        </section>
      )}

      {/* Full approved report shown once published exists */}
      {!loading && !error && published && (
        <div className={styles.stack}>
          {/* Header card: report metadata, Manager summary note, and Print / Save PDF button */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Daily Site Report — Riverside Tower (Approved)</h3>
            <div className={styles.meta}>
              <span>Date: {published.reportDate}</span>
              <span>Approved by: {published.approvedBy}</span>
              {published.approvedAt && (
                <span>Issued: {new Date(published.approvedAt).toLocaleString()}</span>
              )}
            </div>
            {published.managerNote && <p>{published.managerNote}</p>}
            <div className={styles.formRow}>
              {/* Uses browser print dialog to export a clean PDF (navbar/buttons hidden via @media print) */}
              <button type="button" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </section>

          {/* Completed progress items and supporting source pills */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Progress Today</h3>
            <ul className={styles.itemList}>
              {(published.progress || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                  <div className={styles.meta}>
                    {(item.sources || []).map((src) => (
                      <span key={src} className={styles.sourcePill}>
                        {src}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Planned work items scheduled for tomorrow */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Planned Tomorrow</h3>
            <ul className={styles.itemList}>
              {(published.planned || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Gate-verified labour headcounts per trade */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Labour by Trade</h3>
            <ul className={styles.itemList}>
              {(published.labour || []).map((row) => (
                <li key={row.trade} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{row.trade}</span>
                    <span>{row.gateCount} workers on site (gate log)</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Reported work stoppages and causes */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Delays &amp; Causes</h3>
            <ul className={styles.itemList}>
              {(published.delays || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.cause}</strong>
                  <span className={styles.meta}>{item.text}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Materials delivered and shortfall statuses */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Materials &amp; Deliveries</h3>
            <ul className={styles.itemList}>
              {(published.materials || []).map((item, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <strong>{item.text}</strong>
                  <span className={styles.meta}>Status: {item.status}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* PII-redacted safety summaries showing who acknowledged each item */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Safety Observations</h3>
            <ul className={styles.itemList}>
              {(published.safety || []).map((item) => (
                <li key={item.id} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{item.severity}</span>
                    <span>Acknowledged by {item.acknowledgedBy}</span>
                  </div>
                  <strong>{item.text}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Schedule comparison (E3) showing planned activities and actual status */}
          <section className={styles.card}>
            <h3 className={styles.sectionTitle}>Schedule Status (E3)</h3>
            <ul className={styles.itemList}>
              {(published.scheduleComparison || []).map((row, idx) => (
                <li key={idx} className={styles.itemRow}>
                  <div className={styles.meta}>
                    <span className={styles.sourcePill}>{row.activity_id}</span>
                    <span className={styles.sourcePill}>{row.trade}</span>
                    <span>{row.actualStatus}</span>
                  </div>
                  <strong>{row.planned_activity}</strong>
                </li>
              ))}
            </ul>
          </section>

          {/* Planner notes approved by both Supervisor & Manager (approval badges hidden from Client) */}
          <PlannerNotesCard
            notes={published.plannerNotes || []}
            showApprovalStatus={false}
          />
        </div>
      )}
    </PortalLayout>
  );
};

export default ClientPage;
